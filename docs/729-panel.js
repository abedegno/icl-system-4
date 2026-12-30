import { System729 } from './emas729.js?v=75d3151b2fa7';
const get = (id) => document.getElementById(id);
const line = get('line');
const enter = get('enter');
const mount = get('mount');
const paper = get('paper');
const port = get('port');
const selected = () => (port.value === '2' ? 2 : 1);
const logs = ['', '', ''];
const passwords = [false, false, false];
function display() {
    paper.textContent = logs[selected()];
    line.type = passwords[selected()] ? 'password' : 'text';
    paper.scrollTop = paper.scrollHeight;
}
port.onchange = () => {
    line.value = '';
    display();
    line.focus();
};
let machine, disc;
function error(e) {
    get('state').textContent = 'Stopped';
    paper.textContent += '\n' + String(e);
    mount.disabled = enter.disabled = line.disabled = true;
}
function send(...input) {
    try {
        finish(machine.console(selected(), ...input));
    }
    catch (e) {
        error(e);
    }
}
async function submit(value, both = false) {
    const buttons = [...document.querySelectorAll('button, select, input')];
    const status = buttons.map((b) => b.disabled);
    buttons.forEach((b) => (b.disabled = true));
    const port = selected();
    try {
        const second = machine.second.length;
        const it = both
            ? machine.advance(1, { port: 1, line: value }, { port: 2, line: value })
            : machine.advance(port, { port, line: value });
        let last = performance.now();
        for (;;) {
            const r = it.next();
            if (r.done) {
                buttons.forEach((b, i) => (b.disabled = status[i]));
                if (both)
                    collect(2, machine.second.slice(second));
                finish(r.value);
                return;
            }
            if (performance.now() - last > 70) {
                get('state').textContent =
                    value.startsWith('GENERATE') && port === 1
                        ? 'Building disc · ' + (machine.output.at(-1) || '')
                        : 'Running';
                get('metrics').textContent =
                    r.value.toLocaleString('en-GB') +
                        ' instructions · ' +
                        machine.drumTraffic.length +
                        ' drum transfers';
                await new Promise((resolve) => setTimeout(resolve, 0));
                last = performance.now();
            }
        }
    }
    catch (e) {
        buttons.forEach((b, i) => (b.disabled = status[i]));
        error(e);
    }
}
function finish(lines) {
    try {
        mount.disabled = new DataView(machine.spare.buffer).getUint32(0) !== 0x2400;
        collect(selected(), lines);
        display();
        get('state').textContent = 'Waiting for input';
        get('metrics').textContent =
            machine.cpu.steps.toLocaleString('en-GB') +
                ' instructions · ' +
                machine.transfers.length +
                ' disc · ' +
                machine.drumTraffic.length +
                ' drum transfers';
        get('printer').textContent = machine.printer.join('\n') || 'Idle';
        const v = new DataView(machine.cpu.memory.buffer);
        get('resident').textContent = [1, 2]
            .map((n) => 'User ' +
            n +
            ' · category ' +
            (v.getUint32(122880 + 64 * n) || '—') +
            ' · ' +
            v.getUint32(122916 + 64 * n) +
            ' dispatches')
            .join('  /  ');
        get('services').textContent = [
            '26 Slow device',
            '29 Drum',
            '33 Replaceable disc',
            '55 Core give',
            '63 Core take',
            '73 Active give',
            '77 Active take',
            '38 Disc file',
            '50 CPU dispatch',
            '57 Supervisor call',
            '59 Page turn',
            '97 Process startup',
            '106 Console device',
            '203 Set input request',
            '204 Couple input',
            '205 Couple output',
            '206 Get input',
            '208 Put output',
            '209 Decouple input',
            '210 Decouple output',
            '211 Logout',
            '216 PON',
            '217 POFF',
        ]
            .map((label) => label.padEnd(21) + String(v.getUint32(40960 + 4 * parseInt(label))).padStart(5))
            .join('\n');
        get('services').textContent += '\nChannel 1 interrupts ' + v.getUint32(2592);
        line.focus();
    }
    catch (e) {
        error(e);
    }
}
function collect(n, lines) {
    if (!lines.length)
        return;
    logs[n] += lines.join('\n') + '\n';
    passwords[n] = lines.at(-1) === 'PASSWORD:';
}
function load(crash = false) {
    try {
        if (crash) {
            const old = machine;
            machine = old.crash();
            get('dump').textContent =
                'Tape closed · ' + old.tape.length + ' records · 768 KiB + registers and keys · fresh IPL';
        }
        else {
            machine = new System729(disc);
            get('dump').textContent = '';
        }
        port.value = '1';
        passwords.fill(false);
        get('crash').removeAttribute('disabled');
        logs.fill('LOAD 120 · Press Enter to connect\n');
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
        logs[selected()] += value + '\n';
    void submit(value);
};
mount.onclick = () => {
    disc = machine.spare;
    load();
    if (!line.disabled)
        get('dump').textContent = 'Generated disc mounted · fresh IPL';
};
get('load').onclick = () => load();
get('crash').onclick = () => load(true);
get('pair').onclick = () => {
    load();
    if (line.disabled)
        return;
    try {
        for (const n of [1, 2]) {
            collect(n, machine.console(n, '', 'GUEST' + n, 'EMAS'));
            logs[n] += 'WORK\n';
        }
        const second = machine.second.length;
        collect(1, machine.exchange(1, { port: 1, line: 'WORK' }, { port: 2, line: 'WORK' }));
        collect(2, machine.second.slice(second));
        send();
    }
    catch (e) {
        error(e);
    }
};
get('parallel').onclick = async () => {
    load();
    if (line.disabled)
        return;
    try {
        for (const n of [1, 2]) {
            collect(n, machine.console(n, '', 'GUEST' + n, 'EMAS'));
            const source = [
                'EDIT(TEST)', '%BEGIN', '%INTEGER X', '%CYCLE X=1,1,20000', '%REPEAT',
                'PRINTSTRING("USER' + n + '")', 'NEWLINE', '%ENDOFPROGRAM', '.END',
            ];
            for (const text of source) {
                logs[n] += text + '\n';
                collect(n, machine.console(n, text));
            }
        }
        for (const text of ['IMP(TEST,TESTOBJ)', 'RUN(TESTOBJ)']) {
            for (const n of [1, 2])
                logs[n] += text + '\n';
            display();
            await submit(text, true);
            if (line.disabled)
                return;
        }
    }
    catch (e) {
        error(e);
    }
};
get('imp').onclick = async () => {
    load();
    for (const value of [
        '',
        'GUEST1',
        'EMAS',
        'EDIT(TEST)',
        '%BEGIN',
        'PRINTSTRING("HELLO EDINBURGH")',
        'NEWLINE',
        '%ENDOFPROGRAM',
        '.END',
        'IMP(TEST,TESTOBJ)',
        'RUN(TESTOBJ)',
    ]) {
        if (line.disabled)
            break;
        if (line.type !== 'password')
            logs[selected()] += value + '\n';
        await submit(value);
    }
};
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
            logs[selected()] += value + '\n';
        send(value);
    }
};
fetch('emas729.rdu', { cache: 'no-cache' })
    .then(async (response) => {
    if (!response.ok)
        throw Error('Disc unavailable');
    disc = new Uint8Array(await response.arrayBuffer());
    for (const id of ['load', 'demo', 'pair', 'parallel', 'imp'])
        get(id).removeAttribute('disabled');
    get('state').textContent = 'Ready';
    paper.textContent = 'Select LOAD or Run example.';
})
    .catch(error);
