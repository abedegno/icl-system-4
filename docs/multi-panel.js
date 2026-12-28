import { compileSystem, Exchange } from './multi.js?v=b0b73be09891';
const el = (id) => document.getElementById(id);
const button = (id) => el(id);
const key = 'emas.multi.1';
const rename = el('rename');
let exchange;
let object = 'OBJ', busy = false, online = false;
const panels = [1, 2].map((id) => {
    const template = el('tty');
    const root = template.content.firstElementChild.cloneNode(true);
    const input = root.querySelector('input');
    const label = root.querySelector('label');
    const paper = root.querySelector('pre');
    const mode = root.querySelector('.mode');
    root.querySelector('strong').textContent = 'GUEST' + id;
    label.htmlFor = input.id = 'line' + id;
    input.disabled = true;
    paper.id = 'paper' + id;
    paper.setAttribute('aria-label', 'Terminal ' + id);
    const print = (s) => {
        paper.textContent = (paper.textContent + s + '\n').slice(-60000);
        paper.scrollTop = paper.scrollHeight;
    };
    root.querySelector('form').onsubmit = (e) => {
        e.preventDefault();
        if (busy || !online)
            return;
        const line = input.value;
        input.value = '';
        void task(async () => {
            await send(id, line);
        }, id);
    };
    el('consoles').append(root);
    return { input, label, mode, paper, print, send: root.querySelector('button') };
});
function directory() {
    const page = exchange.system.pages.get(8192);
    const names = [];
    for (let i = 0; i < 1920; i += 24)
        if (page[i]) {
            names.push(new TextDecoder().decode(page.subarray(i + 1, i + 1 + page[i])));
        }
    return names.sort();
}
function meters() {
    const sys = exchange.system;
    el('meter').textContent = [
        sys.calls() + ' service calls',
        sys.calls(169) + ' CONNECT',
        sys.calls(170) + ' DISCONNECT',
        sys.jobs.reduce((n, j) => n + j.faults, 0) + ' page faults',
        'Run queue ' + (sys.runQueue.join(' → ') || 'empty'),
    ].join('  ·  ');
}
function refresh() {
    const names = directory();
    panels.forEach(({ label, mode, input, send }, i) => {
        const t = exchange.terminals[i];
        label.textContent = t.prompt;
        mode.textContent = t.active
            ? 'RUNNING'
            : t.phase === 'ecce' ? 'ECCE' : t.phase === 'impi'
                ? 'IMPI'
                : t.phase === 'command'
                    ? 'READY'
                    : t.phase === 'edit'
                        ? 'EDIT ' + t.editor
                        : 'LOGIN';
        input.type = t.phase === 'password' ? 'password' : 'text';
        input.disabled = send.disabled = busy || !online;
    });
    const ready = exchange.terminals.every((t) => t.phase === 'command');
    button('play').disabled =
        busy || !online || exchange.terminals.some((t) => t.phase === 'edit' || t.phase === 'ecce' || t.phase === 'impi');
    button('pair').disabled = busy || !ready || !names.includes(object);
    button('pair').textContent = 'Run ' + object + ' on both';
    button('power').disabled = busy || !online;
    button('before').disabled = button('after').disabled =
        busy || exchange.terminals[0].phase !== 'command';
    button('fresh').disabled = busy;
    rename.disabled = busy;
    el('files').textContent = 'Shared disc · ' + names.join('  ');
    meters();
}
function save(image = exchange.snapshot()) {
    sessionStorage.setItem(key, JSON.stringify(image));
}
async function send(id, line) {
    const panel = panels[id - 1], t = exchange.terminals[id - 1];
    panel.print(t.prompt + ' ' + (t.phase === 'password' ? '••••' : line));
    try {
        const result = await exchange.line(id, line);
        if (result)
            panel.print(result);
    }
    catch (error) {
        panel.print(error instanceof Error ? error.message : String(error));
        throw error;
    }
}
async function task(run, focus) {
    if (busy || !online)
        return;
    busy = true;
    el('error').textContent = '';
    el('status').textContent = 'Running';
    refresh();
    const timer = setInterval(meters, 180);
    try {
        await run();
        if (online)
            save();
        el('status').textContent = online ? 'At prompt' : 'Power off';
    }
    catch (e) {
        el('status').textContent = 'Stopped';
        el('error').textContent = e instanceof Error ? e.message : String(e);
    }
    finally {
        clearInterval(timer);
        busy = false;
        if (online)
            refresh();
        if (focus)
            panels[focus - 1].input.focus();
    }
}
button('play').onclick = () => task(async () => {
    for (const id of [1, 2]) {
        const t = exchange.terminals[id - 1];
        if (t.phase === 'name')
            await send(id, 'GUEST' + id);
        if (t.phase === 'password')
            await send(id, 'DEMO');
        if (t.phase !== 'command')
            throw Error('Check login on terminal ' + id);
    }
    const names = directory();
    let n = 0;
    while (names.includes('TEST' + (n || '')) ||
        names.includes('OBJ' + (n || '')) ||
        names.includes('PROOF' + (n || '')))
        n++;
    const suffix = n || '', file = 'TEST' + suffix;
    object = 'OBJ' + suffix;
    rename.value = 'RENAME ' + file + ',PROOF' + suffix;
    for (const line of [
        'NEW ' + file,
        '%begin',
        '%integer i,total',
        'total=0',
        '%cycle i=1,1,80000',
        'total=total+1',
        '%repeat',
        "%printtext 'Count ='",
        'write(total,1)',
        '%endofprogram',
        '.END',
        'IMP ' + file + ',' + object,
    ])
        await send(1, line);
    for (const line of ['FILES', 'LIST ' + file, 'RUN ' + object])
        await send(2, line);
});
button('pair').onclick = () => task(async () => {
    const results = await Promise.allSettled([send(1, 'RUN ' + object), send(2, 'RUN ' + object)]);
    for (const result of results)
        if (result.status === 'rejected')
            throw result.reason;
});
function power(image) {
    save(image);
    online = false;
    location.reload();
}
button('power').onclick = () => task(async () => power(exchange.snapshot()));
for (const id of ['before', 'after'])
    button(id).onclick = () => task(async () => {
        power(await exchange.interruptRename(1, rename.value.trim(), id === 'after'));
    });
button('fresh').onclick = () => {
    if (confirm('Discard both sessions and all files on this tab’s multi-access disc?')) {
        sessionStorage.removeItem(key);
        location.reload();
    }
};
async function boot() {
    const [main, files] = await Promise.all(['mains', 'fileswitch'].map(async (n) => {
        const response = await fetch(n + '.txt', { cache: 'no-store' });
        if (!response.ok)
            throw Error('Missing ' + n);
        return response.text();
    }));
    const saved = sessionStorage.getItem(key);
    exchange = new Exchange(compileSystem(main, files), saved ? JSON.parse(saved) : undefined);
    const outcome = await exchange.restart();
    for (const p of panels)
        p.print('EDINBURGH MULTI-ACCESS SYSTEM\n' +
            (saved ? 'DISCSTART · ' + outcome : 'MAIN resident · Director ready'));
    el('status').textContent = saved ? outcome : 'Two terminals attached';
    online = true;
    refresh();
    save();
}
boot().catch((e) => {
    el('status').textContent = 'Boot stopped';
    el('error').textContent = String(e);
});
