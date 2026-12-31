import { ParityError } from './store.js?v=eae08d4bb914';
import { Paging, PageTurn, AddressError } from './paging.js?v=551191824a37';
import { Machine } from './machine.js?v=36d85d63f47f';
const gpr = [0, 0x60, 0x40, 0x20, 0];
const control = [0, 0x20, 0x24, 0x28, 0x0c];
export const flags = {
    power: 1,
    machine: 2,
    channel2: 16,
    clock: 1 << 18,
    svc: 1 << 20,
    privileged: 1 << 21,
    illegal: 1 << 22,
    address: 1 << 23,
    exponentOverflow: 1 << 25,
    divide: 1 << 26,
    fixedOverflow: 1 << 30,
    programTest: 1 << 31,
};
export class StateMachine extends Machine {
    scratch = new Int32Array(128);
    paging = new Paging(this.memory, this.scratch, this.store);
    opcode = 0;
    operandByte = 0;
    pageFault;
    paged = false;
    state = 3;
    regs = this.bank(3);
    interruptWeight;
    testPending = false;
    restricted = false;
    grouped = false;
    parityCauses = 0;
    badScratch = new Set();
    injectScratchParity(word) {
        if (!Number.isInteger(word) || word < 0 || word >= 120 || (word < 96 && word & 16))
            throw RangeError('Scratchpad word');
        this.badScratch.add(word);
    }
    checkScratch(word) {
        if (this.badScratch.has(word))
            throw new ParityError('scratch', word);
    }
    // Only instrument register accesses while a fault is injected.
    checkedBank(array, base, words) {
        return new Proxy(array, {
            get: (target, k) => {
                if (typeof k === 'string' && /^\d+$/.test(k))
                    for (let i = 0; i < words; i++)
                        this.checkScratch(base + Number(k) * words + i);
                return Reflect.get(target, k, target);
            },
            set: (target, k, value) => {
                if (typeof k === 'string')
                    for (let i = 0; i < words; i++)
                        this.badScratch.delete(base + Number(k) * words + i);
                return Reflect.set(target, k, value);
            },
        });
    }
    bank(state) {
        return this.scratch.subarray(gpr[state], gpr[state] + 16);
    }
    resetForLoad() {
        super.resetForLoad();
        this.interruptWeight = undefined;
        this.paging.flush();
        this.paged = false;
        this.paging.relocation = 0;
        this.paging.translating = false;
        this.pageFault = undefined;
        this.state = 3;
        this.regs = this.bank(3);
        this.testPending = this.restricted = false;
        this.scratch[0x23] = 0;
        this.parityCauses = this.paging.key = 0;
        this.grouped = false;
    }
    // Optional physical countdown register. Defaults to one tick per completed P1 instruction.
    timer;
    // A timed machine can supply fractional-tick carry between instructions.
    timerTicks;
    core = new DataView(this.memory.buffer);
    charge() {
        if (this.state !== 1 || this.timer === undefined)
            return;
        const left = this.core.getUint32(this.timer);
        if (!left)
            return;
        const ticks = this.timerTicks?.(this.opcode, this.operandByte) ?? 1;
        this.core.setUint32(this.timer, Math.max(0, left - ticks));
        if (ticks >= left)
            this.request(flags.clock);
    }
    // Enter the supervisor at boot or after a loader stop or fatal process error.
    monitor(address) {
        this.testPending = false;
        this.pageFault = undefined;
        this.interruptWeight = undefined;
        this.paging.flush();
        this.enter(3, this.state, address);
    }
    // PS 4.10.70 §4.4.5 and D.2.5–6, with the paging facility fitted.
    scratchWord(slot, value) {
        if (slot >= 128) {
            if (value === undefined)
                return this.paging.storeCell();
            this.paging.loadCell(value);
            return 0;
        }
        // Unassigned words 10–1F, 30–3F, 50–5F and 78–7F (hex).
        if (slot >= 0x78 || (slot < 0x60 && slot & 0x10))
            return 0;
        if (value === undefined)
            this.checkScratch(slot);
        else
            this.badScratch.delete(slot);
        if (slot >= 112) {
            const index = (slot - 112) >> 1;
            const shift = slot & 1 ? 0n : 32n;
            if (value !== undefined)
                this.fp[index] =
                    (this.fp[index] & ~(0xffffffffn << shift)) | (BigInt(value >>> 0) << shift);
            return Number((this.fp[index] >> shift) & 0xffffffffn);
        }
        if (value !== undefined)
            this.scratch[slot] = value;
        return this.scratch[slot];
    }
    transferScratch(load, count) {
        const view = this.mapped ?? this.core;
        const ins = this.mapped?.instructions ?? this.memory;
        const address = (p) => {
            const db = (ins[p] << 8) | ins[p + 1], b = db >>> 12;
            return ((db & 4095) + (b ? this.regs[b] : 0)) & 0xffffff;
        };
        const first = address(this.pc + 2) & 255, at = address(this.pc + 4);
        if (at % 4 || at + 4 * count > (this.mapped?.length ?? this.memory.length))
            throw new AddressError('Invalid scratchpad transfer');
        if (load) {
            // Fetch all words before changing any base, translation or control register.
            const words = new Int32Array(count);
            for (let i = 0; i < count; i++)
                words[i] = view.getInt32(at + 4 * i);
            for (let i = 0; i < count; i++)
                this.scratchWord((first + i) & 255, words[i]);
        }
        else {
            // Resolve both possible destination pages before rotating any cells.
            if (this.mapped) {
                this.mapped.prepareWrite(at);
                this.mapped.prepareWrite(at + 4 * count - 1);
            }
            for (let i = 0; i < count; i++)
                view.setInt32(at + 4 * i, this.scratchWord((first + i) & 255));
            if (first + count > 128)
                this.paging.flush();
        }
    }
    request(bits) {
        this.scratch[0x23] |= bits;
    }
    // A device can signal at an instruction boundary, including before
    // a retry. Preserve the interrupted counter without advancing the clock.
    channelInterrupt() {
        if (this.state !== 1 || !(this.scratch[0x20] & flags.channel2))
            throw Error('Channel interrupt masked');
        this.request(flags.channel2);
        if (this.testPending)
            return;
        this.save(this.pc, 0);
        this.scan(1, 0);
    }
    save(address, length) {
        this.scratch[control[this.state] + 2] =
            (length << 29) | (this.cc << 28) | (this.mask << 24) | (address & 0xffffff);
    }
    enter(to, from, counter) {
        const at = control[to];
        this.paged = to <= 2 && !!(this.scratch[at + 1] & 0x200);
        this.paging.translating = this.paged;
        this.paging.key = (this.scratch[at + 1] >>> 24) & 15;
        this.grouped = !!(this.scratch[at + 1] & 0x100);
        this.paging.relocation = this.scratch[at + 1] & 0xfff000;
        this.loadProgramCounter(counter ?? this.scratch[at + 2], this.paged || this.paging.relocation ? 0x1000000 : this.memory.length);
        this.scratch[at + 1] = (this.scratch[at + 1] & ~0x60000000) | ((4 - from) << 29);
        this.restricted = !!(this.scratch[at + 1] & 0x400);
        this.state = to;
        this.regs = this.bank(to);
    }
    // IFR bit 31 (the low bit) has highest priority. Consume only one flag.
    scan(from, length) {
        if (this.store.flags)
            this.request(this.store.flags);
        const ready = this.scratch[0x23] & this.scratch[control[from]];
        if (!ready)
            return false;
        const bit = ready & -ready;
        if (length)
            this.save(this.pc, length);
        this.scratch[0x23] &= ~bit;
        if (bit === flags.machine) {
            this.scratch[13] = (this.scratch[13] & ~0x90000000) | this.parityCauses;
            this.parityCauses = 0;
        }
        if (bit & this.store.flags) {
            this.store.acknowledge(29 - Math.clz32(bit));
            this.request(this.store.flags);
        }
        this.enter(bit === 1 || bit === 2 ? 4 : 3, from);
        this.interruptWeight = 4 * (31 - Math.clz32(bit));
        this.regs[15] = this.interruptWeight;
        return true;
    }
    // 4/75 CPU §5.4.13. Terminate before storing the out-of-range result.
    exponentOverflow() {
        this.request(flags.exponentOverflow);
    }
    divideError(reason) {
        if (this.scratch[control[this.state]] & flags.divide)
            this.request(flags.divide);
        else
            super.divideError(reason);
    }
    fixedOverflow() {
        // SPM bit 4 controls whether the flag can be raised at all.
        if (this.mask & 8)
            this.request(flags.fixedOverflow);
    }
    instructionLength = 0;
    // §2.4.4: an operand address error terminates the instruction. A page
    // turn instead retries it. A failed opcode fetch has no reliable ILC.
    addressError(error) {
        this.pc += this.instructionLength;
        this.steps++;
        this.request(flags.address);
        if (this.testPending)
            this.request(flags.programTest);
        this.testPending = false;
        this.charge();
        if (!this.instructionLength)
            this.save(this.pc, 0);
        // No next instruction is known if even the opcode could not be fetched.
        if (!this.scan(this.state, this.instructionLength) && !this.instructionLength)
            throw error;
    }
    step() {
        if (this.done)
            return;
        this.interruptWeight = undefined;
        this.pageFault = undefined;
        this.instructionLength = 0;
        const regs = this.regs.slice(), fp = this.fp.slice(), cc = this.cc, mask = this.mask, pc = this.pc, test = this.testPending;
        const bank = this.regs, floating = this.fp, translated = this.paged;
        const checked = this.badScratch.size ? this.checkedBank(bank, gpr[this.state], 1) : undefined;
        if (checked) {
            this.regs = checked;
            this.fp = this.checkedBank(floating, 0x70, 2);
        }
        this.mapped = this.paging;
        try {
            this.execute();
            this.paging.finish(true, translated);
        }
        catch (error) {
            this.paging.finish(false);
            if (!(error instanceof PageTurn ||
                error instanceof AddressError ||
                error instanceof ParityError))
                throw error;
            this.regs = bank;
            this.regs.set(regs);
            floating.set(fp);
            this.cc = cc;
            this.mask = mask;
            this.pc = pc;
            this.testPending = test;
            if (error instanceof ParityError) {
                const cause = error.source === 'main' ? 0x80000000 : 0x10000000;
                // EMAP C3 p.42 tests P4 ISR after each probe with checks masked.
                if (this.state === 4)
                    this.scratch[13] |= cause;
                this.parityCauses |= cause;
                this.request(flags.machine);
                this.pc += this.instructionLength;
                this.steps++;
                this.testPending = false;
                if (!this.instructionLength)
                    this.save(pc, 0);
                if (!this.scan(this.state, this.instructionLength) && !this.instructionLength)
                    throw error;
                return;
            }
            if (error instanceof AddressError) {
                return this.addressError(error);
            }
            this.pageFault = error;
            this.save(pc, 0);
            this.scratch[5] = error.address & 0xfff000;
            this.enter(3, this.state, this.scratch[4]);
        }
        finally {
            this.fp = floating;
            if (this.regs === checked)
                this.regs = bank;
            this.mapped = undefined;
        }
    }
    execute() {
        const m = this.mapped?.instructions ?? this.memory;
        const p = this.pc, op = m[p], imm = m[p + 1];
        this.opcode = op;
        this.operandByte = imm;
        const length = op >= 0xc0 ? 6 : op >= 0x40 ? 4 : 2;
        this.instructionLength = length;
        if (p < 0 || p % 2 || p + length > (this.mapped?.length ?? this.memory.length))
            throw Error('Invalid instruction address');
        const test = this.testPending;
        this.testPending = false;
        // SINTS deliberately emits a zero halfword after a failed external
        // call. Other unimplemented instructions still report emulator errors.
        if (op === 0 && imm === 0 && this.restricted && (this.scratch[control[this.state]] & flags.illegal)) {
            this.pc += length;
            this.steps++;
            this.request(flags.illegal);
        }
        else if (this.restricted && [0x08, 0x09, 0x80, 0x82, 0x9c, 0x9d, 0xd0, 0xd8].includes(op)) {
            this.pc += length;
            this.steps++;
            this.request(flags.privileged);
        }
        else if (op === 8 || op === 9) {
            const r = imm >>> 4, address = this.regs[imm & 15];
            if (op === 8)
                this.store.storageKey(address, this.grouped, this.regs[r]);
            else
                this.regs[r] = (this.regs[r] & ~255) | this.store.storageKey(address, this.grouped);
            this.steps++;
            this.pc += 2;
        }
        else if (op === 0xd0 || op === 0xd8) {
            this.transferScratch(op === 0xd8, imm + 1);
            this.steps++;
            this.pc += 6;
        }
        else if (op === 0x80) {
            if (imm || m[p + 2] || m[p + 3])
                throw Error('Unsupported IDL operands');
            this.steps++;
        }
        else if (op === 0x82) {
            if (imm & 0xe0 || (!(imm & 1) && imm & 8))
                throw Error('Unsupported PC control bits');
            const db = (m[p + 2] << 8) | m[p + 3], b = db >>> 12;
            const resume = (db & 4095) + (b ? this.regs[b] : 0);
            const id = imm & 1 ? (this.scratch[control[this.state] + 1] >>> 29) & 3 : (imm >>> 1) & 3;
            const target = (4 - id);
            this.save(resume, 4);
            this.steps++;
            this.charge();
            this.testPending = !!(imm & 16);
            if (test)
                this.request(flags.programTest);
            // Pending interrupts can pre-empt the intended state before it runs.
            if (this.testPending || !this.scan(target, 0))
                this.enter(target, this.state);
            return;
        }
        else if (op === 0x0a) {
            const i = control[this.state] + 1;
            this.scratch[i] = (this.scratch[i] & ~255) | imm;
            this.request(flags.svc);
            this.pc += 2;
            this.steps++;
        }
        else
            super.step();
        if (test)
            this.request(flags.programTest);
        this.charge();
        this.scan(this.state, length);
    }
}
