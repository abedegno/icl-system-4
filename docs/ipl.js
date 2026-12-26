import { check } from './store.js?v=eae08d4bb914';
import { hex } from './machine.js?v=72ccbd984772';
import { assemble } from './usercode.js?v=f4890f68e759';
// PS 4.10.70 §§6.2, 6.4, 7.2. Input is the ordered data fields after
// index on cylinder 0, head 0. No host file access or physical track parsing.
export const caw = 72, csw = 88;
export const loadProgram = ' LA 1,40\n LA 2,2\n AR 1,2\n BALR 3,0\n ST 1,4(3)';
export function sampleDisc() {
    const first = new Uint8Array(24);
    const v = new DataView(first.buffer);
    v.setUint32(0, 0x2400);
    // Word 1 is a zero ISR. Two Read Data commands follow, only the first chained.
    v.setUint32(8, 0xa5002400);
    v.setUint32(12, 0x40000008);
    v.setUint32(16, 0xa5002408);
    v.setUint32(20, 8);
    const code = assemble(loadProgram).bytes;
    return [first, code.slice(0, 8), code.slice(8)];
}
export function decodeCommand(store, at) {
    if (at < 0 || at % 8 || at + 8 > store.byteLength)
        throw Error('Invalid channel command address');
    const word = store.getUint32(at);
    const control = store.getUint32(at + 4);
    if (control & 0xbfff0000)
        throw Error('Only the chain-command flag is supported');
    return {
        command: word >>> 24,
        target: word & 0xffffff,
        chain: !!(control & 0x40000000),
        count: control & 0xffff || 65536,
    };
}
export function* initialLoad(cpu, records, selector) {
    if (!Number.isInteger(selector) || selector < 0 || selector > 0xfff)
        throw Error('Expected three hexadecimal load switches');
    const store = new DataView(cpu.memory.buffer);
    cpu.resetForLoad();
    yield { title: 'System reset', detail: 'Processor state 3. The channel and processor are idle.' };
    cpu.store.putWord(caw, 0);
    cpu.store.putWord(0, 0x05000000);
    cpu.store.putWord(4, 0x40000018);
    yield {
        title: 'Load device ' + hex(selector, 3),
        detail: 'Channel ' +
            hex(selector >>> 8, 1) +
            ', device ' +
            hex(selector & 255) +
            '. The channel address word points to 000000.',
    };
    yield* readChain(cpu, records, selector, 0, 0, true);
    const pc = store.getUint32(0), isr = store.getUint32(4);
    if (isr !== 0)
        throw Error('This experiment requires a zero interrupt status word');
    cpu.loadProgramCounter(pc);
    yield {
        title: 'Enter program',
        detail: 'The first two words supply PC and interrupt status. The processor will fetch at ' +
            hex(cpu.pc, 6) +
            '.',
    };
    return cpu.pc;
}
// SDV latches the CAW. On CC1 only the low word of the CSW changes.
export function startChain(cpu) {
    const word = cpu.store.controlWord(caw);
    const at = (word ?? 0) & 0xffffff;
    let error = 0;
    if (word === undefined)
        error = check.control;
    else if (at % 8 || at + 8 > cpu.memory.length)
        error = check.program;
    else if (cpu.store.controlWord(at) === undefined || cpu.store.controlWord(at + 4) === undefined)
        error = check.control;
    if (error) {
        cpu.store.putWord(csw + 4, error << 16);
        return;
    }
    return { at, key: word >>> 28 };
}
// Each chain starts with Read IPL to position at index, followed by Read Data.
export function* readChain(cpu, records, selector, at, key = 0, ipl = false, badInput = []) {
    const store = new DataView(cpu.memory.buffer);
    for (let i = 0;; i++) {
        if (at < 0 || at % 8 || at + 8 > cpu.memory.length) {
            cpu.store.status(selector, at, check.program, 0);
            throw Error('Invalid channel command address');
        }
        if (cpu.store.controlWord(at) === undefined || cpu.store.controlWord(at + 4) === undefined) {
            cpu.store.status(selector, at, check.control, 0);
            throw Error('Channel control check');
        }
        const { command, target, count, chain } = decodeCommand(store, at);
        if (command !== (i === 0 ? 0x05 : 0xa5))
            throw Error('Unsupported disc command ' + hex(command) + ' at ' + hex(at, 6));
        const data = records[i];
        if (!data)
            throw Error('Missing data record ' + (i + 1));
        if (data.length !== count)
            throw Error('Record ' + (i + 1) + ' requires ' + count + ' bytes, received ' + data.length);
        // Fetch both command words before the first read overwrites itself.
        const result = cpu.store.transfer({
            selector,
            address: target,
            data,
            direction: 'in',
            key,
            ipl: ipl && i === 0,
            badInput: badInput[i],
        });
        if (result.error) {
            cpu.store.status(selector, at + 8, result.error, count - result.count);
            if (result.error & check.program)
                throw Error('Channel transfer exceeds available store');
            if (result.error & check.protection)
                throw Error('Channel protection check');
            throw Error('Channel data check');
        }
        yield {
            title: i === 0 ? 'Read IPL · 05' : 'Read data · A5',
            detail: 'CCW ' +
                hex(at, 6) +
                ' read ' +
                count +
                ' bytes into ' +
                hex(target, 6) +
                '–' +
                hex(target + count - 1, 6) +
                '. ' +
                (chain ? 'Chain to ' + hex(at + 8, 6) + '.' : 'End of chain.'),
        };
        at += 8;
        if (!chain)
            break;
    }
    cpu.store.status(selector, at, 0, 0);
    yield {
        title: 'Channel complete',
        detail: 'The channel status word at 000058 reports device end and channel termination.',
    };
}
