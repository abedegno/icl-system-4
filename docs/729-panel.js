import { System729 } from './emas729.js?v=fbfd3e81e3dd';
const get = (id) => document.getElementById(id);
const line = get('line');
const enter = get('enter');
const paper = get('paper');
let machine, disc;
function error(e) {
    get('state').textContent = 'Stopped';
    paper.textContent += '\n' + String(e);
    enter.disabled = line.disabled = true;
}
function send(...input) {
    try {
        const lines = machine.run(...input);
        paper.textContent += lines.map((l) => l + '\n').join('');
        paper.scrollTop = paper.scrollHeight;
        line.type = lines.at(-1) === 'PASSWORD:' ? 'password' : 'text';
        get('state').textContent = 'Waiting for input';
        get('metrics').textContent =
            machine.cpu.steps.toLocaleString('en-GB') +
                ' instructions · ' +
                machine.transfers.length +
                ' page transfers';
        get('printer').textContent = machine.printer.join('\n') || 'Idle';
        const v = new DataView(machine.cpu.memory.buffer);
        get('services').textContent = [
            '26 Slow device',
            '33 Replaceable disc',
            '38 Disc file',
            '50 CPU dispatch',
            '57 Supervisor call',
            '59 Page turn',
            '97 Process startup',
            '106 User console',
        ]
            .map((label) => label.padEnd(21) + String(v.getUint32(40960 + 4 * parseInt(label))).padStart(5))
            .join('\n');
        line.focus();
    }
    catch (e) {
        error(e);
    }
}
function load() {
    try {
        machine = new System729(disc);
        paper.textContent = 'LOAD 120 · Press Enter to connect\n';
        enter.disabled = line.disabled = false;
        line.value = '';
        send();
    }
    catch (e) {
        error(e);
    }
}
document.querySelector('form').onsubmit = (e) => {
    e.preventDefault();
    const value = line.value;
    line.value = '';
    if (!/^[ -~]*$/.test(value)) {
        paper.textContent += 'Use printable ASCII\n';
        return;
    }
    if (line.type !== 'password')
        paper.textContent += value + '\n';
    send(value);
};
get('load').onclick = load;
get('demo').onclick = () => {
    load();
    for (const value of [
        '',
        'GUEST1',
        'EMAS',
        'WRITE',
        'HELLO EDINBURGH',
        'READ',
        'SHARED',
        'DENIED',
        'JOB',
        'STOP',
    ]) {
        if (line.disabled)
            break;
        if (line.type !== 'password')
            paper.textContent += value + '\n';
        send(value);
    }
};
fetch('emas729.rdu', { cache: 'no-cache' })
    .then(async (response) => {
    if (!response.ok)
        throw Error('Disc unavailable');
    disc = new Uint8Array(await response.arrayBuffer());
    for (const id of ['load', 'demo'])
        get(id).removeAttribute('disabled');
    get('state').textContent = 'Ready';
    paper.textContent = 'Select LOAD or Run example.';
})
    .catch(error);
