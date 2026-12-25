import { Machine, hex } from './machine.js?v=4d595ef23e6a';
import { initialLoad, loadProgram, sampleDisc } from './ipl.js?v=fa36d6e1ca95';
const el = (id) => document.getElementById(id);
const disc = el('disc');
const step = el('step'), finish = el('finish');
const lines = loadProgram.split('\n');
function* experiment(cpu) {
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
    try {
        const event = run.next().value;
        const item = document.createElement('li'), heading = document.createElement('strong');
        heading.textContent = event.title;
        item.append(heading, document.createElement('br'), event.detail);
        el('events').append(item);
        el('state').textContent = cpu.done ? 'Test complete' : event.title;
        step.textContent = event.title === 'System reset' ? 'Load' : 'Step';
        step.disabled = finish.disabled = cpu.done;
    }
    catch (e) {
        step.disabled = finish.disabled = true;
        el('state').textContent = 'Load halted';
        el('error').textContent = String(e);
    }
    el('core').textContent = [0, 8, 16, 72, 88, 0x2400, 0x2408, 0x2410]
        .map((at) => hex(at, 6) + '   ' + Array.from(cpu.memory.slice(at, at + 8), (n) => hex(n)).join(' '))
        .join('\n');
    el('values').textContent =
        'R1 = ' + cpu.regs[1] + '   R2 = ' + cpu.regs[2] + '   PC = ' + hex(cpu.pc, 6);
    el('code').textContent = lines
        .map((line, i) => (cpu.pc >= 0x2400 && i === cpu.steps ? '→ ' : '  ') + line)
        .join('\n');
}
function reset() {
    cpu = new Machine({ bytes: new Uint8Array(), codeEnd: 0x2410 }, 65536);
    run = experiment(cpu);
    el('events').replaceChildren();
    el('error').textContent = '';
    advance();
}
disc.onchange = reset;
el('reset').onclick = reset;
step.onclick = advance;
finish.onclick = () => {
    while (!step.disabled)
        advance();
};
reset();
