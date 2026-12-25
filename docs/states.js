import { Machine } from './machine.js?v=fc316383a1d6';
const gpr = [0, 0x60, 0x40, 0x20, 0];
const control = [0, 0x20, 0x24, 0x28, 0x0c];
export const flags = { power: 1, machine: 2, clock: 1 << 18, svc: 1 << 20, privileged: 1 << 21 };
export class StateMachine extends Machine {
    scratch = new Int32Array(128);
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
        this.state = 3;
        this.regs = this.bank(3);
        this.testPending = this.restricted = false;
        this.scratch[0x23] = 0;
    }
    request(bits) {
        this.scratch[0x23] |= bits;
    }
    save(address, length) {
        this.scratch[control[this.state] + 2] =
            (length << 29) | (this.cc << 28) | (this.mask << 24) | (address & 0xffffff);
    }
    enter(to, from) {
        const at = control[to];
        this.loadProgramCounter(this.scratch[at + 2]);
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
    step() {
        this.interruptWeight = undefined;
        const p = this.pc, op = this.memory[p], imm = this.memory[p + 1];
        const length = op >= 0xc0 ? 6 : op >= 0x40 ? 4 : 2;
        if (p < 0 || p % 2 || p + length > this.memory.length)
            throw Error('Invalid instruction address');
        const test = this.testPending;
        this.testPending = false;
        if (this.restricted && [0x80, 0x82, 0x9c].includes(op)) {
            this.pc += length;
            this.steps++;
            this.request(flags.privileged);
        }
        else if (op === 0x80) {
            if (imm || this.memory[p + 2] || this.memory[p + 3])
                throw Error('Unsupported IDL operands');
            this.steps++;
        }
        else if (op === 0x82) {
            if (imm & 0xe0 || (!(imm & 1) && imm & 8))
                throw Error('Unsupported PC control bits');
            const db = (this.memory[p + 2] << 8) | this.memory[p + 3], b = db >>> 12;
            const resume = (db & 4095) + (b ? this.regs[b] : 0);
            const id = imm & 1 ? (this.scratch[control[this.state] + 1] >>> 29) & 3 : (imm >>> 1) & 3;
            const target = (4 - id);
            this.save(resume, 4);
            this.steps++;
            this.testPending = !!(imm & 16);
            if (test)
                this.request(0x80000000);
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
            this.request(0x80000000);
        this.scan(this.state, length);
    }
}
