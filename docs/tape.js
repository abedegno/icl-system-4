// System 4 tape experiment. Only commands used by MAGIPLS and DUMPSRCE.
// Tape marks are null, position is the gap before the next record.
import { StateMachine } from './states.js?v=dd73ae842f3a';
import { startChain } from './ipl.js?v=92b5dc1451ca';
import { channelFlag } from './store.js?v=eae08d4bb914';
import { assemble } from './usercode.js?v=f4890f68e759';
export class Tape4 {
    cpu;
    records;
    selector;
    position = 0;
    unloaded = false;
    delay = 0;
    pending = false;
    polls = 0;
    interrupts = 0;
    log = [];
    constructor(cpu, records, selector = 0x210) {
        this.cpu = cpu;
        this.records = records;
        this.selector = selector;
    }
    chain(at, key, ipl = false) {
        const { store } = this.cpu;
        let record, offset = 0, command = 0;
        for (let i = 0; i < 1024; i++, at += 8) {
            if (at % 8 || at + 8 > this.cpu.memory.length)
                throw Error('Invalid tape CCW address');
            const word = store.controlWord(at), second = store.controlWord(at + 4);
            if (word === undefined || second === undefined)
                throw Error('Tape CCW parity');
            const flags = second >>> 24, target = word & 0xffffff, length = second & 65535 || 65536;
            if (!record)
                command = word >>> 24;
            const skip = !!(flags & 16), suppress = !!(flags & 32), more = !!(flags & 128);
            this.log.push({ at, command, target, flags, length, position: this.position });
            if (second & 0x0fff0000 || (more && command !== 5))
                throw Error('Unsupported tape CCW flags');
            let residual = 0;
            const move = (address, data, direction) => {
                const op = store.transfer({ address, data, direction, key, selector: this.selector, ipl });
                if (op.error)
                    throw Error('Tape transfer check ' + op.error);
            };
            if (command === 5 || command === 2) {
                if (!record) {
                    const block = command === 2 ? this.records[--this.position] : this.records[this.position++];
                    if (!block)
                        throw Error(block === null ? 'Unexpected tape mark' : 'End of tape');
                    record = block;
                    offset = 0;
                }
                const n = Math.min(length, record.length - offset);
                if (!skip) {
                    const reverse = command === 2;
                    const start = reverse ? record.length - offset - n : offset;
                    move(reverse ? target - n + 1 : target, record.subarray(start, start + n), 'in');
                }
                offset += n;
                residual = length - n;
                // PS 4.10.70 §6.2: an overlong block is not an incorrect length.
                if (residual && (more || !suppress)) {
                    store.status(this.selector, at + 8, 0x40, residual);
                    return false;
                }
                if (!more)
                    record = undefined;
            }
            else if (command === 3) {
                const data = new Uint8Array(length);
                move(target, data, 'out');
                this.records.length = this.position;
                this.records[this.position++] = data;
            }
            else if (command === 7) {
                if (length !== 1)
                    throw Error('Expected one tape control byte');
                const data = new Uint8Array(1);
                move(target, data, 'out');
                switch (data[0]) {
                    case 1:
                        while (this.position < this.records.length && this.records[this.position] !== null)
                            this.position++;
                        if (this.position >= this.records.length)
                            throw Error('Missing tape mark');
                        this.position++;
                        break;
                    case 8:
                        if (!this.records[this.position++])
                            throw Error('No tape block to skip');
                        break;
                    case 64:
                        this.position = 0;
                        break;
                    case 32:
                        this.unloaded = true;
                        break;
                    default:
                        throw Error('Unknown tape control');
                }
            }
            else if (command === 1 && length === 2)
                move(target, new Uint8Array(2), 'in');
            else
                throw Error('Unsupported tape command ' + command);
            if (!(flags & 0xc0)) {
                store.status(this.selector, at + 8, 0, residual);
                return true;
            }
        }
        throw Error('Tape chain limit');
    }
    load() {
        const { cpu, selector } = this;
        cpu.resetForLoad();
        this.position = 0;
        this.pending = this.unloaded = false;
        cpu.store.putWord(0, 0x05000000);
        cpu.store.putWord(4, 0x40000018);
        cpu.store.putWord(72, 0);
        if (!this.chain(0, 0, true))
            throw Error('Incorrect IPL record length');
        const pc = cpu.store.view.getUint32(0);
        if (cpu.store.view.getUint32(4) !== 0)
            throw Error('Expected zero IPL status');
        cpu.loadProgramCounter(pc);
        // Both listings recover the load switches with LH ...,2.
        cpu.store.view.setUint16(2, selector);
        cpu.regs[15] = 4 * ((selector >>> 8) + 2);
        cpu.startDevice = (device) => {
            if (device !== selector || this.unloaded)
                return 3;
            if (this.pending)
                return 2;
            const c = startChain(cpu);
            if (!c)
                return 1;
            this.chain(c.at, c.key);
            this.delay = 3;
            this.pending = !this.unloaded;
            return 0;
        };
        cpu.testDevice = (device) => {
            this.polls++;
            if (device !== selector || this.unloaded)
                return 3;
            if (!this.pending)
                return 0;
            this.pending = false;
            return 1;
        };
    }
    step() {
        const { cpu } = this;
        // Block timing abstraction. Allow a poll to collect status before signalling.
        if (this.pending && --this.delay === 0) {
            this.pending = false;
            this.interrupts++;
            cpu.request(channelFlag(this.selector >>> 8));
        }
        cpu.step();
    }
}
export function dumpRecords(a) {
    const at = (name) => a.symbols.get(name);
    return [
        a.bytes.slice(at('IPL'), at('IPL') + 24),
        a.bytes.slice(at('IPL') + 24, at('IPL') + 68),
        a.bytes.slice(at('PROGRAM'), at('LDATA')),
    ];
}
// Synthesised IPL envelope and test pages. MAGIPLS itself comes from ERCC07.
export function supervisorRecords(a, old, pages) {
    const header = new Uint8Array(24), v = new DataView(header.buffer);
    v.setUint32(0, a.origin + a.symbols.get('PROGRAM'));
    v.setUint32(8, 0x05000000 | a.origin);
    v.setUint32(12, a.bytes.length);
    const records = [header, a.bytes, null];
    if (old) {
        const chapter = new Uint8Array(26);
        chapter[1] = 26;
        records.push(chapter);
    }
    for (const page of [...Array.from({ length: 26 }, () => new Uint8Array(4096)), ...pages]) {
        if (page.length !== 4096)
            throw Error('Expected a full supervisor page');
        const block = new Uint8Array(old ? 4120 : 4096);
        block.set(page, block.length - 4096);
        records.push(block);
    }
    return records;
}
// SIMH standard format. EOF terminates the image. The first record is at IPL position.
export function tapeBytes(records) {
    const bytes = new Uint8Array(records.reduce((sum, b) => sum + (b ? 8 + b.length + (b.length & 1) : 4), 0));
    const view = new DataView(bytes.buffer);
    let at = 0;
    for (const b of records) {
        if (b === null) {
            at += 4;
            continue;
        }
        if (!b.length || b.length > 65536)
            throw Error('Invalid tape record size');
        view.setUint32(at, b.length, true);
        bytes.set(b, at + 4);
        at += 4 + b.length + (b.length & 1);
        view.setUint32(at, b.length, true);
        at += 4;
    }
    return bytes;
}
export function tapeRecords(bytes) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
    const records = [];
    for (let at = 0; at < bytes.length;) {
        const n = view.getUint32(at, true);
        at += 4;
        if (!n) {
            records.push(null);
            continue;
        }
        const end = at + n + (n & 1);
        if (n > 65536 || end + 4 > bytes.length || view.getUint32(end, true) !== n)
            throw Error('Invalid tape framing');
        records.push(bytes.slice(at, at + n));
        at = end + 4;
    }
    return records;
}
// Two artificial pages. P2 stores a marker and idles. No Edinburgh Supervisor code.
export function diagnosticPages() {
    const first = new Uint8Array(4096);
    const v = new DataView(first.buffer);
    [0x1800, 64, 0x1010, 0].forEach((w, i) => v.setUint32(4 * i, w));
    first.set(assemble(' LA 1,75\n ST 1,0(13)\n IDL 0,0').bytes, 64);
    return [first, new Uint8Array(4096).fill(0x72)];
}
export function runTape(records, kib, init) {
    const cpu = new StateMachine({ bytes: new Uint8Array(), codeEnd: -1 }, 1024 * kib);
    init?.(cpu);
    const tape = new Tape4(cpu, records);
    tape.load();
    let addressErrors = 0, completions = 0;
    const states = new Set();
    for (let i = 0; i < 600000; i++) {
        states.add(cpu.state);
        const pc = cpu.pc, state = cpu.state;
        tape.step();
        if (cpu.interruptWeight === 92)
            addressErrors++;
        if (cpu.interruptWeight === 16)
            completions++;
        if (cpu.state === state && cpu.pc === pc && cpu.memory[pc] === 0x80 && !tape.pending)
            return { cpu, tape, addressErrors, completions, states };
    }
    throw Error('Tape experiment instruction limit');
}
