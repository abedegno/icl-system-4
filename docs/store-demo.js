import { StateMachine, flags } from './states.js?v=ed8c75392e80';
import { channelFlag } from './store.js?v=36a061b5a4d9';
import { assemble } from './usercode.js?v=3aef9db61412';
import { hex } from './machine.js?v=a44940bd140a';
// Synthetic test fixture. The PC instructions below really perform the
// switches. The harness supplies initial registers and faulty media.
export const diagnosticSource = ` SSK 4,5
 PC 6,6
 PC 6,1
 ORG 32
 ST 1,2048
 L 2,2560
 LR 7,7
 ORG 64
 PC 64,1`;
const code = assemble(diagnosticSource);
const text = diagnosticSource.split('\n').filter((line) => !line.includes('ORG'));
export const diagnosticLines = code.instructions.map((at, i) => [at, text[i]]);
export function diagnosticMachine() {
    return new StateMachine({ bytes: code.bytes, codeEnd: 42 }, 65536);
}
export function* diagnostics(cpu) {
    const s = cpu.store;
    cpu.regs.set([
        flags.machine | flags.address | channelFlag(1) | channelFlag(3),
        0x02000400,
        32,
        0,
        0x30,
        2048,
    ]);
    cpu.bank(1)[1] = 42;
    cpu.scratch[14] = 64;
    s.putWord(2048, 17);
    s.injectParity(2561);
    yield {
        title: 'Store diagnostics',
        detail: 'P3 will protect block 000800. Watch the word containing 17 (hex 11).',
    };
    cpu.step();
    yield {
        title: 'SSK · Set key ' + (s.storageKey(2048) >>> 4),
        detail: 'The next 512 bytes require a matching write key or key zero.',
    };
    cpu.step();
    yield {
        title: 'P3 → P1',
        detail: 'P1 starts with protection key ' + cpu.paging.key + ' and 42 in R1.',
        transition: true,
    };
    cpu.step();
    yield {
        title: 'P1 → P3 · Weight ' + cpu.interruptWeight,
        detail: 'ST failed the key comparison. The word still holds ' + s.view.getUint32(2048) + '.',
        transition: true,
    };
    cpu.step();
    yield {
        title: 'P3 → P1',
        detail: 'Resume at L. The operator has injected a parity error at 000A01.',
        transition: true,
    };
    cpu.step();
    yield {
        title: 'P1 → P4 · Weight ' + cpu.interruptWeight,
        detail: 'Machine check. P4 status ' + hex(cpu.scratch[13], 8) + ' identifies main-store parity.',
        transition: true,
    };
    cpu.step();
    yield {
        title: 'P4 → P1',
        detail: 'Two devices now request the same half of store. Channel 3 has the higher service priority.',
        transition: true,
    };
    for (const channel of [1, 3]) {
        const selector = (channel << 8) | (0x20 + channel);
        s.route(selector, { accessway: channel === 3 ? 0 : 1, rank: 0, trunk: 0, device: 0 });
        s.issue({
            selector,
            address: channel === 3 ? 3072 : 3080,
            direction: 'in',
            data: Uint8Array.of(channel),
        });
    }
    s.grant();
    yield {
        title: 'Channel 3 wins the first cycle',
        detail: 'Byte 000C00 now holds ' + cpu.memory[3072] + '. Channel 1 waits.',
    };
    s.grant();
    yield {
        title: 'Channel 1 completes',
        detail: 'Both devices have finished. Interrupt selection now uses channel numbers.',
    };
    for (const channel of [1, 3]) {
        cpu.step();
        yield {
            title: 'Channel ' + channel + ' · Weight ' + cpu.interruptWeight,
            detail: 'P3 receives device ' + hex(cpu.memory[88]) + ' in the status word at 000058.',
            transition: true,
        };
    }
    cpu.step();
    yield {
        title: 'P3 → P1 · Checks complete',
        detail: 'Channel 3 transferred first. Channel 1 interrupted first.',
        transition: true,
    };
}
