import { filename, hashes, required, runEdinburgh } from './edinburgh.js?v=f5b0da3f9229';
const el = (id) => document.getElementById(id);
const line = el('line');
const paper = el('paper');
const state = el('session');
let session;
let example = '';
function renderDisplay() {
    const d = session.display;
    el('display').hidden = !d.active;
    if (!d.active)
        return;
    const ctx = el('vectors').getContext('2d');
    ctx.fillStyle = '#041614';
    ctx.fillRect(0, 0, 1024, 1024);
    ctx.lineWidth = 2;
    ctx.shadowColor = '#63fb9e';
    ctx.shadowBlur = 6;
    for (const lines of [d.lines, d.turtle]) {
        ctx.strokeStyle = lines === d.lines ? '#85ffa4' : '#e0ffbe';
        ctx.beginPath();
        for (const [x, y, x2, y2] of lines) {
            ctx.moveTo(x, 1023 - y);
            ctx.lineTo(x2, 1023 - y2);
        }
        ctx.stroke();
    }
    el('beam').textContent = d.lines.length + ' vectors · beam (' + d.x + ', ' + d.y + ')';
}
function input(enabled) {
    line.disabled = !enabled;
    for (const id of ['enter', 'demo'])
        el(id).disabled = !enabled;
    if (enabled)
        line.focus();
}
function failure(error) {
    state.textContent = 'Stopped';
    input(false);
    paper.append('\n' + String(error));
    paper.scrollTop = paper.scrollHeight;
}
function send(command) {
    try {
        if (command !== undefined)
            paper.append(el('prompt').textContent + ' ' + command + '\n');
        const result = session.run(command === undefined ? '' : command + '\n');
        paper.append(result.output);
        renderDisplay();
        const waiting = result.status === 'input';
        state.textContent = waiting ? 'Ready' : result.status;
        el('prompt').textContent = waiting ? result.prompt : '';
        el('metrics').textContent = session.statements.toLocaleString('en-GB') +
            ' IMP statements · ' + result.steps.toLocaleString('en-GB') + ' instructions executed';
        input(waiting);
        paper.scrollTop = paper.scrollHeight;
    }
    catch (error) {
        failure(error);
    }
}
async function load(mode, draw = false, reconstructed = false) {
    input(false);
    for (const button of document.querySelectorAll('button'))
        button.disabled = true;
    el('display').hidden = true;
    line.value = '';
    paper.textContent = '';
    el('metrics').textContent = '';
    el('title').textContent = { logo: 'LOGO 2.7', logo72: 'LOGO 7.2', pop2: 'POP2 V1.1', probe: 'POP2 · TEST BUILD' }[mode];
    if (reconstructed)
        el('title').textContent += ' · reconstructed dictionary';
    state.textContent = 'Loading';
    try {
        const files = {};
        for (const key of required(mode)) {
            const response = await fetch(filename(key));
            if (!response.ok)
                throw Error('Missing ' + filename(key));
            const bytes = await response.arrayBuffer();
            const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
            if (Array.from(digest, b => b.toString(16).padStart(2, '0')).join('') !== hashes[key])
                throw Error('Checksum mismatch for ' + filename(key));
            files[key] = new Uint8Array(bytes);
        }
        let popset;
        example = '';
        if (reconstructed) {
            const response = await fetch('ecmi05/popset11-reconstructed.txt');
            if (!response.ok)
                throw Error('Missing reconstructed POPSET11');
            popset = new Uint8Array(await response.arrayBuffer());
        }
        if (reconstructed || mode === 'logo' || mode === 'logo72') {
            const response = await fetch(reconstructed ? 'ecmi05/factorial.in' : 'ecmi05/ai2logo.in');
            if (!response.ok)
                throw Error('Missing example');
            example = await response.text();
        }
        let drawing = '';
        if (draw) {
            const deck = await fetch('ecmi05/rosette.in');
            if (!deck.ok)
                throw Error('Missing GT42 example');
            drawing = await deck.text();
        }
        state.textContent = 'Compiling';
        await new Promise(resolve => setTimeout(resolve, 30));
        session = runEdinburgh(mode, files, popset);
        send();
        if (draw) {
            for (const command of drawing.trimEnd().split('\n')) {
                if (line.disabled)
                    break;
                send(command);
            }
        }
    }
    catch (error) {
        failure(error);
    }
    finally {
        for (const id of ['reset', 'logo72', 'pop2', 'reconstructed', 'probe', 'draw'])
            el(id).disabled = false;
    }
}
el('command').onsubmit = event => {
    event.preventDefault();
    if (line.disabled)
        return;
    const command = line.value;
    line.value = '';
    send(command);
};
el('demo').onclick = () => {
    for (const command of example.trimEnd().split('\n')) {
        if (line.disabled)
            break;
        send(command);
    }
};
el('draw').onclick = () => load('logo72', true);
el('logo72').onclick = () => load('logo72');
el('reset').onclick = () => load('logo');
el('reconstructed').onclick = () => load('pop2', false, true);
el('pop2').onclick = () => load('pop2');
el('probe').onclick = () => load('probe');
void load('logo');
