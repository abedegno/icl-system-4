import { SharedProgram } from './shared-program.js?v=cb39ebbc9a14';
import { residentTerminal } from './shared-run.js?v=a200b5c305dc';
import { mk2Files, hanoiCommands } from './skimp-guest.js?v=2afefa53cadf';
import { sourceLimit } from './director.js?v=0a36c88af52d';
import { Terminal, banner, interpreterCommands, systemSources, buildCommands, systemFile, } from './terminal.js?v=6745777f9703';
import { filename, hashes } from './edinburgh.js?v=22ac7239dc79';
import { images } from './imp-images.js?v=c0b670b686fb';
const el = (id) => document.getElementById(id);
const button = (id) => el(id);
const line = el('line'), editor = el('editor'), paper = el('paper');
const params = new URLSearchParams(location.search);
const choice = params.get('imp');
const resident475 = params.get('loader') === '475' && !choice;
const hanoi = document.createElement('button');
const loader475 = resident475 || (params.get('loader') === 'private' && !choice);
const sints = choice === '8.5' || choice === '8e' ? choice : '8d';
const systemCommands = sints === '8.5' ? [] : buildCommands(sints);
const key = 'system4.terminal.guest1.v1' + (resident475 ? '.resident475' : loader475 ? '.loader475' : sints === '8d' ? '' : '.' + sints);
let saved, canSave = true, busy = false;
try {
    saved = localStorage.getItem(key) ?? undefined;
}
catch {
    canSave = false;
}
// Bootstrap only a fresh experimental account. Leave saved volumes and
// the conflict check against localStorage untouched.
let initial = saved;
if (loader475 && initial === undefined) {
    const response = await fetch('load475.json', { cache: 'no-cache' });
    if (!response.ok) {
        paper.textContent = 'Could not load the experimental #BCI volume.';
        throw Error(paper.textContent);
    }
    initial = await response.text();
}
let term;
let rescued = location.hash === '#rescue';
if (resident475) {
    const response = await fetch('shared475.json', { cache: 'no-cache' });
    if (!response.ok)
        throw Error('Missing shared BASEFILE');
    const { bci } = await response.json();
    // Retain the catalogue and options, always boot the matching public code.
    const files = JSON.parse(initial).filter(([name]) => name !== '#BCI');
    term = residentTerminal(new SharedProgram(16), bci, 'GUEST1', files);
    rescued = false;
    const notes = document.querySelector('.right section');
    for (const child of notes.children)
        child.hidden = true;
    const intro = document.createElement('p');
    intro.textContent = 'Enter IMPI, then WRITE(6*7,1). Return with %ENDOFPROGRAM. For compiled IMP try E(GREET), IMP(GREET,GOBJ) and RR(SAY). OPTION(STACK=4) takes effect on your next login.';
    const legacy = document.createElement('a');
    legacy.href = 'terminal.html?loader=private';
    legacy.textContent = 'Open the earlier private loader and its saved catalogue';
    const sources = document.createElement('p');
    sources.textContent = 'Load SKIMP Mk II, then build and run HANOI. The guest compiles seven IMP files. LIST OUT shows the listing. RUN HDVO repeats the example. After a new login, enter INSERTFILE(AIO) first.';
    const standard = document.createElement('a');
    standard.href = 'terminal.html';
    standard.textContent = 'Open the standard terminal for other interpreter versions';
    const mk = button('load-mk2'), pop = button('load-pop2');
    const logo = button('load-logo');
    const guide = document.createElement('p');
    guide.textContent = 'Load LOGO sources, enter PARM(NOLIST), then IMP AI2LOG72,LOGOBJ. Start with .AI2LOGO and finish with .END.';
    mk.hidden = pop.hidden = logo.hidden = false;
    hanoi.textContent = 'Build and run HANOI';
    hanoi.id = 'resident-hanoi';
    hanoi.onclick = () => void submit(hanoiCommands);
    notes.append(intro, sources, mk, hanoi, pop, guide, logo, standard, document.createElement('br'), legacy);
}
else
    try {
        term = new Terminal(initial, rescued, undefined, 'GUEST1', sints);
    }
    catch {
        try {
            term = new Terminal(saved, true, undefined, 'GUEST1', sints);
            rescued = true;
        }
        catch {
            canSave = false;
            term = new Terminal(undefined, false, undefined, 'GUEST1', sints);
        }
    }
function print(s) {
    paper.textContent = ((paper.textContent || '') + s + '\n').slice(-100000);
    paper.scrollTop = paper.scrollHeight;
}
// Painting the sidebar must never start guest work or advance a child job.
let directory = [];
function refresh(image) {
    const files = JSON.parse(image);
    directory = files
        .filter(([name]) => !name.startsWith('#'))
        .map(([name, raw]) => name.padEnd(10) + (raw[0] === 'S' ? 'SOURCE' : 'OBJECT'));
}
refresh(saved && canSave ? saved : term.snapshot());
function store() {
    const image = term.snapshot();
    refresh(image);
    if (!canSave)
        return;
    try {
        if ((localStorage.getItem(key) ?? undefined) !== saved)
            throw Error('Volume changed');
        localStorage.setItem(key, image);
        saved = image;
    }
    catch {
        canSave = false;
    }
}
let interruptDraft;
let runningObject = false;
function render() {
    const interrupting = interruptDraft !== undefined;
    const editing = term.phase === 'edit', connected = editing || term.phase === 'data' || term.phase === 'ecce' || term.phase === 'pop2' || term.phase === 'logo' || term.phase === 'impi' || term.phase === 'command';
    el('prompt').textContent = interrupting ? 'INT:' : term.prompt;
    el('session').textContent = busy
        ? 'Busy'
        : editing
            ? 'Editing ' + term.editor
            : connected
                ? 'GUEST1 · Connected'
                : 'Login';
    line.type = term.phase === 'password' ? 'password' : 'text';
    line.hidden = editing;
    editor.hidden = !editing;
    button('enter').textContent = editing ? 'Save source' : 'Enter';
    button('interrupt').hidden = (!runningObject && !term.canInterrupt) || interrupting;
    button('enter').disabled = line.disabled = busy && !interrupting;
    editor.disabled = busy;
    button('abort').hidden = !editing && !term.active;
    button('abort').textContent = editing ? 'Cancel edit' : 'Stop job';
    button('demo').hidden = term.phase !== 'name';
    button('demo').disabled = busy;
    for (const b of document.querySelectorAll('#shortcuts button'))
        b.disabled = busy || term.phase !== 'command';
    button('archive').disabled =
        busy || term.phase !== 'command' || directory.some((row) => row.startsWith('IMP918S '));
    const ready = !busy && term.phase === 'command';
    const names = directory.map((row) => row.slice(0, 8).trim());
    button('load-mk2').disabled = !ready || names.some(n => n in mk2Files && n !== 'HANOI' && !n.startsWith('TEST'));
    if (resident475) {
        const targets = hanoiCommands.filter(c => c.startsWith('IMP ')).map(c => c.split(',')[1]);
        const conflict = [...targets, 'OUT', 'SKIMPPSL'].find(n => names.includes(n));
        hanoi.disabled = !ready || !!conflict || !['HDVS', 'HANOI', 'AIS918', 'HDATA', 'SKIMPPS', 'SKIMPAS', 'SKIMPBS', 'SKIMPCS', 'SKIMPDS', 'SKIMPES'].every(n => names.includes(n));
        hanoi.title = conflict ? conflict + ' already exists. Use individual commands for an existing build.' : '';
    }
    button('load-skimp').disabled = !ready || names.some(n => ['SKIMPS', 'SKIMPPS', 'SKIMPAIS'].includes(n));
    button('load-pop2').disabled = !ready || names.some(n => n === 'POP2V11S' || n === 'POPSET11');
    button('load-logo').disabled = !ready || names.some(n => ['OLDLOGOS', 'OLDNAMES', 'AI2LOG72', 'LOGNAM72'].includes(n));
    const pairs = interpreterCommands.slice(0, -1).map((cmd) => cmd.slice(4).split(','));
    button('bci-source').disabled =
        !ready || pairs.some(([source, object]) => names.includes(source) || names.includes(object));
    button('bci-compile').disabled = button('bci-build').disabled = !ready || pairs.some(([source]) => !names.includes(source));
    button('bci-restore').disabled = !ready || !term.customInterpreter;
    el('bci-state').textContent = term.customInterpreter
        ? (loader475 ? 'Private #BCI active' : 'Guest-built #BCI active')
        : 'Packaged #BCI active';
    button('sys-source').disabled = sints === '8.5' ||
        !ready ||
        systemSources.some((name) => name !== 'IMP918S' && names.includes(name)) ||
        systemCommands.slice(pairs.length).some((cmd) => names.includes(cmd.split(',')[1]));
    button('sys-build').disabled = sints === '8.5' ||
        !ready ||
        pairs.some(([source]) => !names.includes(source)) ||
        systemSources.some((name) => !names.includes(name));
    el('sys-state').textContent = term.guestVolume
        ? 'Guest-built volume active'
        : 'Packaged volume active';
    el('ipl-trace').hidden = !term.system.systemReads.length;
    el('ipl-reads').textContent = term.system.systemReads.join('\n');
    button('bci-restore').textContent = term.guestVolume
        ? 'Restore packaged system'
        : 'Restore packaged BCI';
    el('owner').textContent = connected ? 'GUEST1' : '';
    el('directory').textContent = connected
        ? directory.join('\n') || 'No files'
        : 'Log in to view files.';
    const tty = term.director.process;
    el('resident').textContent =
        'Terminal #' +
            tty.id +
            ' · ' +
            (tty.status === 'input'
                ? 'waiting for input'
                : tty.status === 'child'
                    ? 'waiting for child'
                    : tty.status) +
            ' · ' +
            tty.calls.toLocaleString('en-GB') +
            ' file calls · ' +
            tty.faults.toLocaleString('en-GB') +
            ' faults';
    el('storage').textContent = canSave
        ? 'Local storage · 80 segments'
        : 'Session only. Browser storage unavailable, full or changed in another tab.';
    if (connected && term.last) {
        const j = term.last;
        el('metrics').textContent =
            'Job #' +
                j.id +
                ' · ' +
                (j.resident ? 'Resident command' : j.name) +
                ' · ' +
                j.status +
                ' · ' +
                j.instructions.toLocaleString('en-GB') +
                ' instructions · ' +
                j.faults +
                ' faults · ' +
                j.waits +
                ' page waits';
    }
    else
        el('metrics').textContent = connected ? 'Type HELP to list commands.' : '';
}
async function send(command) {
    const phase = term.phase;
    if (phase !== 'edit' || command === '.END' || command === '.CANCEL')
        print(term.prompt + ' ' + (phase === 'password' ? '' : command));
    const revision = term.revision;
    runningObject = resident475 && phase === 'command' && /^(IMP|RUN|RR?)(?:\s|\()/i.test(command.trim());
    if (runningObject)
        render();
    const task = term.line(command);
    if (term.active)
        render();
    const timer = term.active ? setInterval(render, 500) : undefined;
    let response;
    try {
        response = await task;
    }
    finally {
        runningObject = false;
        clearInterval(timer);
        if (term.revision !== revision)
            store();
    }
    if (response)
        print(response);
    if (phase === 'command' && term.phase === 'edit')
        editor.value = term.draft;
}
async function submit(commands) {
    if (busy)
        return;
    busy = true;
    line.value = '';
    try {
        render();
        for (const command of commands)
            await send(command);
    }
    catch (e) {
        print('? ' + (e instanceof Error ? e.message : String(e)));
        if (term.phase === 'edit')
            await term.line('.CANCEL');
    }
    finally {
        busy = false;
        if (!term.canInterrupt)
            interruptDraft = undefined;
        render();
        (term.phase === 'edit' ? editor : line).focus();
    }
}
function beginInterrupt() {
    if (runningObject && term.system instanceof SharedProgram) {
        if (term.system.interrupt(term.director.process))
            button('interrupt').hidden = true;
        return;
    }
    if (!term.canInterrupt || interruptDraft !== undefined)
        return;
    interruptDraft = line.value;
    line.value = '';
    render();
    line.focus();
}
async function endInterrupt(identifier) {
    const draft = interruptDraft;
    interruptDraft = undefined;
    line.value = draft;
    const running = busy;
    busy = true;
    print('INT:' + identifier);
    try {
        const reply = term.interrupt(identifier);
        render();
        const output = await reply;
        if (output)
            print(output);
    }
    catch (e) {
        print('? ' + (e instanceof Error ? e.message : String(e)));
    }
    finally {
        if (!running)
            busy = false;
        render();
        if (!busy)
            line.focus();
    }
}
document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || (!runningObject && !term.canInterrupt) || e.repeat)
        return;
    e.preventDefault();
    if (interruptDraft !== undefined)
        void endInterrupt('');
    else
        beginInterrupt();
});
button('interrupt').onclick = beginInterrupt;
function enter() {
    if (interruptDraft !== undefined) {
        void endInterrupt(line.value.trim());
        return;
    }
    if (term.phase === 'edit') {
        const source = editor.value.trimEnd();
        if (source.length >= sourceLimit || /[^\t\n -~]/.test(source)) {
            print('Use up to 458,746 ASCII characters before the final newline.');
            return;
        }
        const rows = source.split('\n');
        if (rows.some((r) => /^\.(end|cancel)$/i.test(r.trim()))) {
            print('Save source adds .END automatically. Remove .END and .CANCEL lines.');
            return;
        }
        void submit([...rows, '.END']);
    }
    else
        void submit([line.value]);
}
line.onkeydown = (e) => {
    if (e.key === 'Enter')
        enter();
};
editor.onkeydown = (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        enter();
    }
};
button('enter').onclick = enter;
button('abort').onclick = () => {
    if (term.active)
        term.stop();
    else
        void submit(['.CANCEL']);
};
for (const b of document.querySelectorAll('#shortcuts button'))
    b.onclick = () => void submit([b.textContent]);
button('load-mk2').onclick = async () => {
    if (busy)
        return;
    busy = true;
    render();
    try {
        const files = {};
        await Promise.all(Object.keys(mk2Files).map(async (key) => {
            const response = await fetch('skimp/' + mk2Files[key]);
            if (!response.ok)
                throw Error('Missing ' + key);
            files[key] = new Uint8Array(await response.arrayBuffer());
        }));
        print(await term.importMk2(files));
        if (resident475)
            print('Choose Build and run HANOI or enter the commands individually. AIS918 adapts the 1979 interpreter for IMP 9/18. SKIMPPS is reconstructed.');
        store();
    }
    catch (e) {
        print('? ' + (e instanceof Error ? e.message : String(e)));
    }
    finally {
        busy = false;
        render();
        line.focus();
    }
};
button('load-skimp').onclick = async () => {
    if (busy)
        return;
    busy = true;
    render();
    try {
        const read = async (name) => {
            const response = await fetch('skimp/' + name);
            if (!response.ok)
                throw Error('Missing ' + name);
            return new Uint8Array(await response.arrayBuffer());
        };
        const [skimps, skimpps, skimpais, example] = await Promise.all(['skimps.txt', 'skimpps.txt', 'skimpais.txt', 'sum.in'].map(read));
        print(await term.importSkimp({ skimps, skimpps, skimpais }, new TextDecoder().decode(example)));
        store();
    }
    catch (e) {
        print('? ' + (e instanceof Error ? e.message : String(e)));
    }
    finally {
        busy = false;
        render();
        line.focus();
    }
};
async function loadEdinburgh(pop) {
    if (busy)
        return;
    busy = true;
    render();
    try {
        const read = async (key) => {
            const response = await fetch(filename(key));
            if (!response.ok)
                throw Error('Missing ' + key);
            const data = await response.arrayBuffer();
            const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', data));
            if (Array.from(hash, x => x.toString(16).padStart(2, '0')).join('') !== hashes[key])
                throw Error('Checksum mismatch for ' + key);
            return new TextDecoder().decode(data);
        };
        if (pop) {
            const response = await fetch('ecmi05/popset11-reconstructed.txt');
            if (!response.ok)
                throw Error('Missing reconstructed POPSET11');
            print(term.importPop2({ POP2V11S: await read('pop2v11s'), POPSET11: await response.text() }));
            print(resident475 ? 'POPSET11 is reconstructed. Enter IMP POP2V11S,POP2OBJ then POP2. Try rev([1 2 3]) => and finish with .END.' :
                'POPSET11 is an experimental reconstruction. Enter IMP POP2V11S,POP2OBJ once, then POP2.');
        }
        else
            print(term.importLogo({
                OLDLOGOS: await read('oldlogos'), OLDNAMES: await read('oldnames'),
                AI2LOG72: await read('ai2log72'), LOGNAM72: await read('lognam72'),
            }));
        store();
    }
    catch (e) {
        print('? ' + (e instanceof Error ? e.message : String(e)));
    }
    finally {
        busy = false;
        render();
        line.focus();
    }
}
button('load-logo').onclick = () => loadEdinburgh(false);
button('load-pop2').onclick = () => loadEdinburgh(true);
button('archive').onclick = async () => {
    if (busy)
        return;
    busy = true;
    render();
    try {
        const response = await fetch('./imp918s.txt');
        if (!response.ok)
            throw Error('Source request failed (HTTP ' + response.status + ')');
        print(await term.importCompilerSource(new Uint8Array(await response.arrayBuffer())));
        store();
    }
    catch (e) {
        print('? ' + (e instanceof Error ? e.message : String(e)));
    }
    finally {
        busy = false;
        render();
        line.focus();
    }
};
function maintenance(action) {
    if (busy)
        return;
    try {
        print(action());
        store();
    }
    catch (e) {
        print('? ' + (e instanceof Error ? e.message : String(e)));
    }
    finally {
        render();
        line.focus();
    }
}
async function systemWork(load) {
    if (sints === '8.5')
        return;
    if (busy)
        return;
    busy = true;
    render();
    try {
        if (load) {
            const files = await Promise.all(systemSources.map(async (name) => {
                const r = await fetch('./' + systemFile(name, sints));
                if (!r.ok)
                    throw Error('Cannot load ' + name);
                return [name, await r.text()];
            }));
            print(await term.importSystemSources(Object.fromEntries(files)));
        }
        else {
            for (const command of systemCommands)
                await send(command);
            print(': ASSEMBLE DIRS');
            print(': ASSEMBLE SUPERS');
            print(': ASSEMBLE BOOTS');
            print(': ASSEMBLE INTPERMS');
            print(': ASSEMBLE PERMRTS');
            print(': ASSEMBLE POPRTS');
            print(': ASSEMBLE MINPERMS');
            print(': INSTALL BCIO,STAGE');
            print(': SYSGEN()');
            const boot = term.bootSystem();
            render();
            print(await boot);
        }
        store();
    }
    catch (e) {
        print('? ' + (e instanceof Error ? e.message : String(e)));
    }
    finally {
        busy = false;
        render();
        line.focus();
    }
}
button('sys-source').onclick = () => void systemWork(true);
button('sys-build').onclick = () => void systemWork(false);
button('bci-source').onclick = () => maintenance(() => term.importInterpreterSources());
button('bci-compile').onclick = () => void submit(interpreterCommands.slice(0, -1));
button('bci-build').onclick = () => void submit(interpreterCommands);
button('bci-restore').onclick = () => maintenance(() => {
    term.restoreInterpreter();
    return 'Packaged system restored';
});
button('demo').onclick = () => {
    const names = directory.map((s) => s.slice(0, 8).trim());
    if (loader475 && term.customInterpreter && names.includes('GREET') && names.includes('TEST')) {
        let n = 1;
        if (resident475) {
            void submit(['GUEST1', 'DEMO', 'IMP GREET,GOBJ' + n, 'IMP TEST,TOBJ' + n, 'RR(SAY)', 'R(TOBJ' + n + ')']);
            return;
        }
        while (['GOBJ', 'TOBJ', 'LIB'].some(prefix => names.includes(prefix + n)))
            n++;
        void submit(['GUEST1', 'DEMO', 'IMP GREET,GOBJ' + n, 'IMP TEST,TOBJ' + n,
            'USERLIB(LIB' + n + ')', 'INSERTFILE(GOBJ' + n + ')', 'RR(SAY)', 'R(TOBJ' + n + ')']);
        return;
    }
    let i = 1;
    while (names.includes('DEMO' + i) || names.includes('OBJ' + i))
        i++;
    void submit([
        'GUEST1',
        'DEMO',
        'NEW DEMO' + i,
        ...images.examples.squares.trimEnd().split('\n'),
        '.END',
        'IMP DEMO' + i + ',OBJ' + i,
        'RUN OBJ' + i,
    ]);
};
if (loader475) {
    document.title = 'System 4/75 · Loader experiment';
    print('EMAS-A loader experiment · separate catalogue');
    if (term.customInterpreter)
        print('R(object) runs a main program. RR(entry) searches USERLIB. Try Run example session.');
}
print(banner);
if (rescued)
    print('Recovery boot with packaged #BCI. The next save will keep this interpreter.');
render();
line.focus();
