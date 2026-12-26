import { diagnosticLines, diagnosticMachine, diagnostics, diagnosticSource } from './store-demo.js?v=8d1bf128d34a';
import { Machine, hex } from './machine.js?v=a44940bd140a';
import { initialLoad, loadProgram, sampleDisc } from './ipl.js?v=52b40eba7e08';
import { coldBoot, instructions, stop, systemDisc, source } from './reloader.js?v=65567bcf2040';
import { StateMachine, flags } from './states.js?v=6862b2f07378';
import { locations, processDisc, startProcess, processSourceText, processProgram, } from './process.js?v=f434127f9fac';
const el = (id) => document.getElementById(id);
const disc = el('disc');
const step = el('step'), finish = el('finish');
const nextState = el('next-state');
let system = false, diagnostic = false;
if (location.hash === '#store')
    disc.value = 'store';
const lines = loadProgram.split('\n');
function* experiment(cpu) {
    if (cpu instanceof StateMachine) {
        if (diagnostic)
            return yield* diagnostics(cpu);
        const records = processDisc();
        if (disc.value === 'volume')
            records[4][0] ^= 1;
        if (disc.value === 'invalid')
            records[4][7] = 0;
        for (const event of startProcess(cpu, records)) {
            if (disc.value === 'clock' && cpu.pc === locations.call)
                cpu.request(flags.clock);
            yield event;
        }
        return;
    }
    if (system) {
        const records = systemDisc();
        if (disc.value === 'incomplete')
            records.pop();
        yield* coldBoot(cpu, records, disc.value === 'other' ? 0x121 : 0x120);
        return;
    }
    const records = sampleDisc();
    if (disc.value === 'short')
        records[0] = records[0].slice(0, 23);
    if (disc.value === 'missing')
        records.pop();
    yield* initialLoad(cpu, records, 0x120);
    while (!cpu.done) {
        const pc = cpu.pc, source = lines[cpu.steps];
        if (!source)
            throw Error('Unexpected test program path');
        cpu.step();
        yield {
            title: hex(pc, 6) + ' · ' + source,
            detail: cpu.done
                ? 'The store at 002410 now contains ' +
                    new DataView(cpu.memory.buffer).getUint32(0x2410) +
                    '.'
                : 'Next instruction at ' + hex(cpu.pc, 6) + '.',
        };
    }
}
let cpu, run;
function advance() {
    let transition = false;
    try {
        const event = run.next().value;
        const item = document.createElement('li'), heading = document.createElement('strong');
        transition = !!event.transition;
        if (transition)
            item.className = 'transition';
        heading.textContent = event.title;
        item.append(heading, document.createElement('br'), event.detail);
        el('events').append(item);
        el('events').scrollTop = el('events').scrollHeight;
        el('state').textContent =
            cpu.done && !diagnostic
                ? cpu instanceof StateMachine
                    ? 'Process 1 complete · Result ' +
                        new DataView(cpu.memory.buffer).getUint32(locations.result)
                    : system
                        ? 'INITIAL complete · Deposit updated'
                        : 'Test complete'
                : event.title;
        step.textContent = event.title === 'System reset' ? 'Load' : 'Step';
        step.disabled = finish.disabled = cpu.done;
    }
    catch (e) {
        step.disabled = finish.disabled = true;
        el('state').textContent = 'Load halted';
        el('error').textContent = String(e);
    }
    nextState.disabled = step.disabled;
    const extended = cpu instanceof StateMachine;
    if (cpu instanceof StateMachine) {
        const v = new DataView(cpu.memory.buffer);
        el('processor').textContent = [
            'P' + cpu.state + ' · ' + cpu.steps + ' instructions',
            'P1 R1 ' + cpu.bank(1)[1],
            'IFR ' + hex(cpu.scratch[0x23] >>> 0, 8),
            'P3 R15 ' + cpu.bank(3)[15],
            diagnostic ? 'P4 R15 ' + cpu.bank(4)[15] : 'Ticks ' + v.getUint32(locations.ticks),
        ].join('  |  ');
    }
    const addresses = diagnostic
        ? [0, 32, 40, 64, 88, 2048, 2560, 3072, 3080]
        : extended
            ? [
                72,
                88,
                0x2000,
                0x2008,
                0x2010,
                0x2440,
                0x2460,
                locations.length,
                locations.pid,
                locations.current,
                0x3000,
                0x3200,
                0x3208,
                locations.result,
            ]
            : system
                ? [
                    0, 8, 72, 88, 0x2000, 0x2008, 0x2400, 0x2440, 0x2448, 0x2450, 0x2458, 0x2800, 0x2810,
                    0x2830,
                ]
                : [0, 8, 16, 72, 88, 0x2400, 0x2408, 0x2410];
    el('core').textContent = addresses
        .map((at) => hex(at, 6) + '   ' + Array.from(cpu.memory.slice(at, at + 8), (n) => hex(n)).join(' '))
        .join('\n');
    el('values').textContent =
        'R1 = ' + cpu.regs[1] + '   R2 = ' + cpu.regs[2] + '   PC = ' + hex(cpu.pc, 6);
    const rows = diagnostic
        ? diagnosticLines
        : [...(extended ? processProgram.instructions : instructions)];
    const index = rows.findIndex(([at]) => at === cpu.pc);
    const first = Math.max(0, index - 4);
    el('code').textContent =
        extended || system
            ? (extended ? rows.slice(first, first + 11) : rows)
                .map(([at, text]) => (cpu.pc === at ? '→ ' : '  ') + hex(at, 6) + ' ' + text)
                .join('\n')
            : lines
                .map((line, i) => (cpu.pc >= 0x2400 && i === cpu.steps ? '→ ' : '  ') + line)
                .join('\n');
    return transition;
}
function reset() {
    run?.return();
    diagnostic = disc.value === 'store';
    el('intro').hidden = !diagnostic;
    el('boot-intro').hidden = diagnostic;
    el('boot-notes').hidden = diagnostic;
    el('sequence').textContent = diagnostic ? 'Diagnostic sequence' : 'Load sequence';
    system = ['system', 'incomplete', 'other'].includes(disc.value);
    const extended = diagnostic || ['process', 'clock', 'volume', 'invalid'].includes(disc.value);
    nextState.hidden = el('processor').hidden = !extended;
    el('program').textContent = diagnostic
        ? 'Store diagnostic'
        : extended
            ? 'Supervisor and process'
            : system
                ? 'RELOADER and supervisor'
                : 'Test program';
    el('source').textContent = diagnostic
        ? diagnosticSource
        : extended
            ? processSourceText
            : system
                ? source
                : loadProgram;
    cpu = diagnostic
        ? diagnosticMachine()
        : extended
            ? new StateMachine({ bytes: new Uint8Array(), codeEnd: processProgram.stop }, 65536)
            : new Machine({ bytes: new Uint8Array(), codeEnd: system ? stop : 0x2410 }, 65536);
    run = experiment(cpu);
    el('events').replaceChildren();
    el('error').textContent = '';
    advance();
}
disc.onchange = reset;
el('reset').onclick = reset;
step.onclick = () => {
    advance();
};
nextState.onclick = () => {
    while (!step.disabled && !advance()) { }
};
finish.onclick = () => {
    while (!step.disabled)
        advance();
};
reset();
