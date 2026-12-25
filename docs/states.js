import { Paging, PageTurn, AddressError } from './paging.js?v=371ec9cc4c0f';
import { Machine } from './machine.js?v=fcd43077ca7d';
const gpr = [0, 0x60, 0x40, 0x20, 0];
const control = [0, 0x20, 0x24, 0x28, 0x0c];
export const flags = {
    power: 1,
    machine: 2,
    channel2: 16,
    clock: 1 << 18,
    svc: 1 << 20,
    privileged: 1 << 21,
    address: 1 << 23,
    fixedOverflow: 1 << 30,
    programTest: 1 << 31,
};
export class StateMachine extends Machine {
    scratch = new Int32Array(128);
    paging = new Paging(this.memory, this.scratch);
    opcode = 0;
    pageFault;
    paged = false;
    state = 3;
    regs = this.bank(3);
    interruptWeight;
    testPending = false;
    restricted = false;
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
    }
    // Optional physical countdown register. One tick per completed P1 instruction.
    timer;
    core = new DataView(this.memory.buffer);
    charge() {
        if (this.state !== 1 || this.timer === undefined)
            return;
        const left = this.core.getUint32(this.timer);
        if (left)
            this.core.setUint32(this.timer, left - 1);
        if (left === 1)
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
        if (slot >= 0x78 || (slot < 0x60 && (slot & 0x10)))
            return 0;
        if (slot >= 112) {
            const index = (slot - 112) >> 1;
            const shift = slot & 1 ? 0n : 32n;
            if (value !== undefined)
                this.fp[index] = (this.fp[index] & ~(0xffffffffn << shift)) | (BigInt(value >>> 0) << shift);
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
                this.mapped.read(at);
                this.mapped.read(at + 4 * count - 1);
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
        this.paging.relocation = this.scratch[at + 1] & 0xfff000;
        this.loadProgramCounter(counter ?? this.scratch[at + 2], this.paged || this.paging.relocation ? 0x1000000 : this.memory.length);
        this.scratch[at + 1] = (this.scratch[at + 1] & ~0x60000000) | ((4 - from) << 29);
        this.restricted = !!(this.scratch[at + 1] & 0x400);
        this.state = to;
        this.regs = this.bank(to);
    }
    // IFR bit 31 (the low bit) has highest priority. Consume only one flag.
    scan(from, length) {
        const ready = this.scratch[0x23] & this.scratch[control[from]];
        if (!ready)
            return false;
        const bit = ready & -ready;
        if (length)
            this.save(this.pc, length);
        this.scratch[0x23] &= ~bit;
        this.enter(bit === 1 || bit === 2 ? 4 : 3, from);
        this.interruptWeight = 4 * (31 - Math.clz32(bit));
        this.regs[15] = this.interruptWeight;
        return true;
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
        if (!this.paged && !this.paging.relocation) {
            try {
                return this.execute();
            }
            catch (error) {
                if (!(error instanceof AddressError))
                    throw error;
                return this.addressError(error);
            }
        }
        const regs = this.regs.slice(), fp = this.fp.slice(), cc = this.cc, mask = this.mask, pc = this.pc, test = this.testPending;
        this.mapped = this.paging;
        try {
            this.execute();
            this.paging.finish(true);
        }
        catch (error) {
            this.paging.finish(false);
            if (!(error instanceof PageTurn || error instanceof AddressError))
                throw error;
            this.regs.set(regs);
            this.fp.set(fp);
            this.cc = cc;
            this.mask = mask;
            this.pc = pc;
            this.testPending = test;
            if (error instanceof AddressError) {
                return this.addressError(error);
            }
            this.pageFault = error;
            this.save(pc, 0);
            this.scratch[5] = error.address & 0xfff000;
            this.enter(3, this.state, this.scratch[4]);
        }
        finally {
            this.mapped = undefined;
        }
    }
    execute() {
        const m = this.mapped?.instructions ?? this.memory;
        const p = this.pc, op = m[p], imm = m[p + 1];
        this.opcode = op;
        const length = op >= 0xc0 ? 6 : op >= 0x40 ? 4 : 2;
        this.instructionLength = length;
        if (p < 0 || p % 2 || p + length > (this.mapped?.length ?? this.memory.length))
            throw Error('Invalid instruction address');
        const test = this.testPending;
        this.testPending = false;
        if (this.restricted && [0x80, 0x82, 0x9c, 0xd0, 0xd8].includes(op)) {
            this.pc += length;
            this.steps++;
            this.request(flags.privileged);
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
