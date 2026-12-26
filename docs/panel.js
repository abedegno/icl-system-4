import { Machine, input, output, table, program, decode, hex } from './machine.js?v=8ce014816720';
const el = (id) => document.getElementById(id);
const button = (id) => el(id);
const prefix = el('prefix');
const rate = el('rate');
let machine = new Machine(prefix.value);
let timer;
let useHex = false;
let valid = true;
let changed = [];
const names = [
    '',
    'Index',
    'Count',
    'Byte',
    'Sum',
    'Total',
    'Divisor',
    'Check',
    'High',
    'Low',
    'Letter',
    '',
    '',
    '',
    '',
    '',
];
const rows = program.map((instruction, i) => {
    const row = document.createElement('div');
    row.className = 'row';
    const label = i === 1 ? 'LOOP ' : '     ';
    row.innerHTML =
        '<span>' +
            hex(instruction.address, 4) +
            '</span><span>' +
            instruction.bytes.map((x) => hex(x)).join('') +
            '</span><b>' +
            label +
            instruction.asm +
            '</b>';
    row.style.whiteSpace = 'pre';
    el('code').append(row);
    return row;
});
const cells = new Map();
for (const [id, base, size] of [
    ['data', input, 14],
    ['alphabet', table, 23],
    ['letters', output, 2],
]) {
    for (let i = 0; i < size; i++) {
        const cell = document.createElement('div');
        cell.className = 'cell';
        cell.title = 'Address ' + hex(base + i, 4);
        cells.set(base + i, cell);
        el(id).append(cell);
    }
}
const regs = names.map((name, i) => {
    const reg = document.createElement('div');
    reg.className = 'reg';
    reg.innerHTML = 'R' + i + '<small>' + name + '</small><b></b>';
    el('registers').append(reg);
    return reg;
});
function render() {
    const m = machine;
    const index = program.findIndex((row) => row.address === m.pc);
    const active = valid ? index : -1;
    rows.forEach((row, i) => row.classList.toggle('active', i === active));
    const row = rows[active], code = el('code');
    if (row) {
        const box = code.getBoundingClientRect(), line = row.getBoundingClientRect();
        if (line.top < box.top || line.bottom > box.bottom)
            code.scrollTop += line.top - box.top - box.height / 3;
    }
    el('note').textContent = !valid
        ? 'Waiting for input.'
        : m.done
            ? 'Complete. ' +
                m.regs[5] +
                ' + ' +
                m.regs[7] +
                ' = ' +
                (m.regs[5] + m.regs[7]) / 523 +
                ' × 523.'
            : program[index].note;
    el('result').textContent = m.letters;
    el('state').textContent = !valid
        ? 'Edit input'
        : m.done
            ? 'Complete'
            : timer !== undefined
                ? 'Running'
                : m.steps
                    ? 'Paused'
                    : 'Ready';
    el('pc').textContent = 'PC ' + hex(m.pc, 4);
    el('cc').textContent = 'CC ' + m.cc;
    el('stepno').textContent = 'Steps ' + m.steps;
    button('play').textContent = timer === undefined ? 'Run' : 'Pause';
    for (const id of ['play', 'finish', 'step'])
        button(id).disabled = !valid || m.done;
    button('back').disabled = !m.steps;
    regs.forEach((reg, i) => {
        reg.classList.toggle('active', changed.includes(i));
        reg.querySelector('b').textContent = useHex ? hex(m.regs[i], 8) : String(m.regs[i]);
    });
    for (const [addr, cell] of cells) {
        const byte = m.memory[addr];
        cell.innerHTML = decode(byte) + '<small>' + hex(byte) + '</small>';
        cell.classList.toggle('active', valid &&
            ((addr >= input &&
                addr < input + 14 &&
                index >= 1 &&
                index <= 5 &&
                addr === input + m.regs[1] - (index === 5 ? 1 : 0)) ||
                (index >= 19 && addr === table + m.regs[index <= 20 ? 8 : 9]) ||
                (addr >= output && byte !== 0)));
    }
}
function stop() {
    window.clearInterval(timer);
    timer = undefined;
}
function reset() {
    stop();
    const raw = prefix.value.trim();
    valid = /^[a-z0-9]{14}$/i.test(raw);
    machine = new Machine(valid ? raw.toUpperCase() : '00000000000000');
    if (!valid)
        machine.memory.fill(0, input, input + 14);
    el('error').textContent = valid ? '' : 'Enter 14 letters (A–Z) or digits (0–9).';
    changed = [];
    render();
}
function advance() {
    const old = machine.regs.slice();
    machine.step();
    changed = names.map((_, i) => i).filter((i) => old[i] !== machine.regs[i]);
    if (machine.done)
        stop();
}
function start() {
    timer = window.setInterval(() => {
        advance();
        render();
    }, 1000 / Number(rate.value));
}
prefix.oninput = reset;
button('reset').onclick = reset;
button('step').onclick = () => {
    stop();
    advance();
    render();
};
button('back').onclick = () => {
    stop();
    const target = machine.steps - 1;
    machine = new Machine(prefix.value.trim().toUpperCase());
    changed = [];
    while (machine.steps < target)
        advance();
    render();
};
button('finish').onclick = () => {
    stop();
    while (!machine.done)
        advance();
    render();
};
button('play').onclick = () => {
    if (timer === undefined)
        start();
    else
        stop();
    render();
};
rate.onchange = () => {
    if (timer !== undefined) {
        stop();
        start();
    }
};
button('format').onclick = () => {
    useHex = !useHex;
    button('format').textContent = useHex ? 'Show decimal' : 'Show hex';
    render();
};
window.addEventListener('pagehide', () => {
    prefix.value = prefix.defaultValue;
    reset();
});
reset();
