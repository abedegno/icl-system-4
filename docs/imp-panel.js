import { imp, examples } from './imp-browser.js?v=53588098f7dd';
import { compile918, run918, rebuild918 } from './imp-self.js?v=200a492802f8';
import { origin, frame as mainFrame, base } from './imp-object.js?v=68231beb1e59';
import { programStart } from './imp.js?v=754610efaa12';
import { hex } from './machine.js?v=b0ab208799a2';
import { mnemonic } from './usercode.js?v=44d23503ffbd';
const el = (id) => document.getElementById(id);
const button = (id) => el(id);
const text = (id, s) => (el(id).textContent = s);
const input = el('prefix');
const source = el('source');
const example = el('example');
const engine = el('engine');
let rebuilt;
const selfHosted = () => engine.value !== 'subset';
const startAddress = () => (selfHosted() ? origin : programStart);
function compileNative(source) {
    const built = compile918(source, engine.value === 'rebuilt' ? rebuilt : undefined);
    // These are the main-frame offsets in the unedited OPT examples.
    const names = source === examples.checksum
        ? ['I', 'CH', 'RUNNING', 'TOTAL', 'REM', 'VALUE', 'HIGH', 'LOW']
        : source === examples.squares
            ? ['I', 'TOTAL']
            : [];
    return { ...built, slots: new Map(names.map((n, i) => [n, 76 + i * 4])) };
}
let program;
let run;
let current;
let timer;
let useHex = false;
let history = [];
const gla = imp.addressOf('USERGLA');
const labels = new Map(['P19', 'RTI1', 'LINKUP', 'P14', 'PC0', 'P30', 'NPT1', 'P4', 'W0', 'BETA', 'P6'].map((name) => [
    imp.addressOf(name),
    name,
]));
const nativeLabels = new Map([
    [base + 76, 'RTI1'],
    [base + 1850, 'IOCP'],
    [base + 1900, 'Read'],
    [base + 1512, 'Print'],
    [base + 24, 'Stop'],
    [base + 16, 'WRITE'],
    [base + 120, 'Text'],
]);
const label = (pc) => (selfHosted() ? nativeLabels.get(pc) : labels.get(pc));
function stop() {
    window.clearInterval(timer);
    timer = undefined;
}
function field(name, value) {
    const row = document.createElement('div');
    row.className = 'reg';
    const b = document.createElement('b');
    b.textContent = value;
    row.append(name, b);
    return row;
}
function trace() {
    if (!current || current.done)
        return;
    const { pc, memory } = current.value.cpu;
    const op = memory[pc];
    const size = op < 64 ? 2 : op < 192 ? 4 : 6;
    const row = document.createElement('div');
    row.className = 'row';
    const parts = [
        hex(pc, 4),
        [...memory.slice(pc, pc + size)].map((n) => hex(n)).join(''),
        mnemonic(op) + ' ' + (label(pc) ?? ''),
    ];
    for (const [i, s] of parts.entries()) {
        const cell = document.createElement(i === 2 ? 'b' : 'span');
        cell.textContent = s;
        row.append(cell);
    }
    return row;
}
function render() {
    const frame = current?.value, cpu = frame?.cpu;
    const done = !!current?.done;
    const live = !!frame && !done;
    const running = timer !== undefined;
    text('state', !cpu
        ? program
            ? 'Check input'
            : 'Compile source'
        : done
            ? 'Complete'
            : running
                ? 'Running'
                : cpu.steps
                    ? 'Paused'
                    : 'Ready');
    text('stepno', 'Steps ' + (cpu?.steps ?? 0));
    text('pc', 'PC ' + (cpu ? hex(cpu.pc, 4) : '—'));
    text('cc', 'CC ' + (cpu?.cc ?? '—'));
    text('reads', 'Reads ' + (frame?.reads ?? 0));
    text('result', frame?.output || '··');
    el('result').classList.toggle('wide', (frame?.output.length ?? 0) > 2);
    button('play').textContent = running ? 'Pause' : 'Run';
    for (const id of ['play', 'step', 'finish'])
        button(id).disabled = !live;
    button('back').disabled = !cpu?.steps;
    button('reset').disabled = !program;
    const next = trace();
    next?.classList.add('active');
    el('trace').replaceChildren(...history, ...(next ? [next] : []));
    const start = startAddress(), runtime = selfHosted() ? 'Runtime' : 'MINPERM';
    text('phase', !cpu ? '' : done ? 'Stopped' : cpu.pc < start ? runtime : 'Compiled IMP');
    let note = 'Compile the source and enter a valid input to begin.';
    if (cpu && program && frame) {
        const stmt = 'sections' in program
            ? undefined
            : program.statements
                .slice()
                .reverse()
                .find((s) => s.offset <= cpu.pc - start);
        note = done
            ? 'Complete. ' + frame.calls + ' output calls, ' + frame.divisions + ' divisions.'
            : cpu.pc < start
                ? runtime +
                    ' · ' +
                    (label(cpu.pc) ?? 'runtime instruction') +
                    ' · ' +
                    mnemonic(cpu.memory[cpu.pc])
                : (stmt?.text ??
                    (selfHosted() ? 'IMP 9/18 · code +' + hex(cpu.pc - start, 4) : 'Program entry'));
        const v = new DataView(cpu.memory.buffer);
        const variables = [...program.slots].map(([name, addr]) => field(name, String(v.getInt32((selfHosted() ? mainFrame : gla) + addr))));
        el('variables').replaceChildren(...(variables.length ? variables : ['No variable map for this source.']));
        el('registers').replaceChildren(...Array.from(cpu.regs, (n, i) => field('R' + i, useHex ? hex(n, 8) : String(n))));
    }
    else {
        el('variables').replaceChildren();
        el('registers').replaceChildren();
    }
    text('note', note);
}
function fail(e) {
    stop();
    current = undefined;
    run = undefined;
    history = [];
    text('error', e instanceof Error ? e.message : String(e));
    render();
}
function reset() {
    stop();
    history = [];
    current = undefined;
    run = undefined;
    text('error', '');
    if (program) {
        const stream = input.value.trim().toUpperCase();
        if (example.value === 'checksum' && !/^[A-Z0-9]{14}$/.test(stream))
            return fail(Error('Enter 14 letters (A–Z) or digits (0–9).'));
        run =
            'sections' in program
                ? run918(program, stream)
                : imp.run(program.bytes, stream, program.slots);
        current = run.next();
    }
    render();
}
function compile() {
    program = undefined;
    try {
        if (selfHosted()) {
            const built = compileNative(source.value);
            program = built;
            text('buildinfo', (engine.value === 'rebuilt' ? 'Rebuilt IMP 9/18 · ' : 'IMP 9/18 · ') +
                built.count +
                ' statements · ' +
                built.bytes.length +
                ' bytes · ' +
                built.steps.toLocaleString('en-GB') +
                ' compiler steps');
            reset();
            return;
        }
        const built = imp.compile(source.value);
        if (built.bytes.length > 1080)
            throw Error('Program exceeds 1,080 bytes');
        program = built;
        text('buildinfo', built.bytes.length +
            ' bytes · ' +
            built.steps.toLocaleString('en-GB') +
            ' compiler steps · ' +
            built.grammarSteps +
            ' grammar steps');
        reset();
    }
    catch (e) {
        text('buildinfo', 'Compilation failed');
        fail(e);
    }
}
function advance() {
    if (!run || !current || current.done)
        return;
    history.push(trace());
    if (history.length > 5)
        history.shift();
    current = run.next();
    if (current.done)
        stop();
}
function move(count) {
    try {
        for (let i = 0; i < count && current && !current.done; i++) {
            if (i < count - 6)
                current = run.next();
            else
                advance();
        }
        render();
    }
    catch (e) {
        fail(e);
    }
}
function finish() {
    stop();
    try {
        while (current && !current.done)
            advance();
        render();
    }
    catch (e) {
        fail(e);
    }
}
function load() {
    source.value = examples[example.value];
    input.parentElement.hidden = example.value !== 'checksum';
    compile();
}
input.oninput = reset;
source.oninput = () => {
    program = undefined;
    text('buildinfo', 'Edited · compile to update the program');
    reset();
};
engine.onchange = compile;
example.onchange = load;
button('restore').onclick = load;
button('compile').onclick = () => {
    compile();
    if (current)
        finish();
};
button('build').onclick = compile;
button('reset').onclick = reset;
button('step').onclick = () => {
    stop();
    move(1);
};
button('back').onclick = () => {
    const n = current.value.cpu.steps - 1;
    reset();
    move(n);
};
button('play').onclick = () => {
    if (timer !== undefined)
        stop();
    else
        timer = window.setInterval(() => move(1), 40);
    render();
};
button('finish').onclick = finish;
button('format').onclick = () => {
    useHex = !useHex;
    text('format', useHex ? 'Show decimal' : 'Show hex');
    render();
};
window.addEventListener('pagehide', () => {
    input.value = input.defaultValue;
    load();
});
load();
const rebuildButton = button('rebuild');
const progress = el('rebuild-progress');
let pending;
rebuildButton.onclick = async () => {
    if (pending) {
        pending.abort();
        return;
    }
    pending = new AbortController();
    const { signal } = pending;
    const report = (message) => text('rebuild-status', message);
    rebuildButton.textContent = 'Cancel rebuild';
    progress.hidden = false;
    progress.value = 0;
    report('Loading and checking the archived source…');
    try {
        const response = await fetch('imp918s.txt', { signal });
        if (!response.ok)
            throw Error('Source request failed (HTTP ' + response.status + ')');
        const bytes = new Uint8Array(await response.arrayBuffer());
        const next = await rebuild918(bytes, async (steps) => {
            signal.throwIfAborted();
            progress.value = steps;
            report('Compiling IMP 9/18 · ' + steps.toLocaleString('en-GB') + ' instructions');
            await new Promise((resolve) => window.setTimeout(resolve, 0));
        });
        signal.throwIfAborted();
        if (!rebuilt)
            engine.add(new Option('IMP 9/18 · rebuilt here', 'rebuilt'), 1);
        rebuilt = next;
        engine.value = 'rebuilt';
        compile();
        report('Verified ' +
            next.count.toLocaleString('en-GB') +
            ' statements in ' +
            next.steps.toLocaleString('en-GB') +
            ' instructions. All five sections (' +
            next.sizes[5].toLocaleString('en-GB') +
            ' bytes) and ' +
            next.links.length +
            ' link records match. The editor now uses your build.');
    }
    catch (e) {
        report(signal.aborted
            ? 'Rebuild cancelled. The selected compiler is unchanged.'
            : 'Rebuild failed. ' + (e instanceof Error ? e.message : String(e)));
    }
    finally {
        pending = undefined;
        progress.hidden = true;
        rebuildButton.textContent = 'Compile IMP with itself';
    }
};
window.addEventListener('pagehide', () => pending?.abort());
