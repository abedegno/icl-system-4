import { TimeShare } from './timeshare.js?v=99eefb1f4632';
import { images } from './imp-images.js?v=c0b670b686fb';
import { archived } from './paged-imp.js?v=32b4f80504b1';
const el = (id) => document.getElementById(id);
const button = (id) => el(id);
const config = el('config');
const example = el('example');
const source = el('source');
const input = el('input');
const examples = { ...images.examples, ...archived };
const trial = 'EXAMP002290QZ9';
const number = (n) => n.toLocaleString('en-GB');
let system;
let running = false;
let timer;
let last = 0;
function card(job) {
    const article = document.createElement('article');
    const title = document.createElement('strong'), stats = document.createElement('small'), output = document.createElement('pre');
    const hold = document.createElement('button'), cancel = document.createElement('button');
    cancel.textContent = 'Cancel';
    hold.onclick = () => {
        system.control(job, job.status === 'held' ? 'resume' : 'hold');
        render();
    };
    cancel.onclick = () => {
        system.control(job, 'cancel');
        render();
    };
    article.append(title, stats, output, hold, cancel);
    el('jobs').append(article);
    return () => {
        const active = job.status === 'ready' || job.status === 'held';
        title.textContent =
            '#' +
                job.id +
                ' · ' +
                job.name +
                ' · ' +
                (job.waiting
                    ? 'waiting for page'
                    : job.status === 'ready'
                        ? job.compiler
                            ? 'compiling'
                            : 'executing'
                        : job.status);
        stats.textContent =
            number(job.instructions) +
                ' instructions · ' +
                number(job.clock) +
                ' clock interrupts · ' +
                number(job.faults) +
                ' faults · ' +
                number(job.evictions) +
                ' evictions · ' +
                number(job.pruned) +
                ' pruned · ' +
                number(job.writebacks) +
                ' writebacks';
        output.textContent =
            job.error ||
                (job.rebuild && job.status === 'finished'
                    ? 'Verified ' +
                        number(job.result.count) +
                        ' statements · ' +
                        number(job.result.sizes[5]) +
                        ' bytes · ' +
                        job.result.links.length +
                        ' links'
                    : job.output);
        output.hidden = !output.textContent;
        hold.textContent = job.status === 'held' ? 'Resume' : 'Hold';
        hold.hidden = cancel.hidden = !active;
    };
}
const cards = [];
function render() {
    last = performance.now();
    const queue = system.runQueue;
    const io = system.storage;
    const ready = queue.length > 0 || !!io?.pending;
    if (!ready)
        running = false;
    button('play').textContent = running ? 'Pause' : 'Run queue';
    button('play').disabled = button('slice').disabled = !ready;
    el('state').textContent =
        (running ? 'Running' : ready ? 'Paused' : 'Idle') +
            ' · ' +
            number(system.slices) +
            ' slices · ' +
            system.capacity +
            ' frames · ' +
            number(system.quantum) +
            ' instructions maximum';
    el('runq').textContent =
        'P2 run queue · ' +
            (queue.map((id) => '#' + id).join(' → ') || 'empty') +
            (system.grant ? ' · Last grant ' + number(system.grant) + ' P1 instructions' : '');
    el('io').textContent = io
        ? 'Channel 2 · ' +
            io.pending +
            ' pending · ' +
            number(io.interrupts) +
            ' interrupts · ' +
            number(io.preemptions) +
            ' during P1 · ' +
            number(io.overlaps) +
            ' P1 instructions during another job’s read\n' +
            'Drum · ' +
            io.resident +
            '/' +
            io.capacity +
            ' pages · ' +
            number(io.hits) +
            ' hits · Disc · ' +
            number(io.discReads) +
            ' reads · ' +
            number(io.discWrites) +
            ' writes'
        : 'Synchronous page transfers';
    el('count').textContent = String(system.jobs.length);
    while (cards.length < system.jobs.length)
        cards.push(card(system.jobs[cards.length]));
    for (const refresh of cards)
        refresh();
    el('frames').replaceChildren(...system.frames.map((f) => {
        const cell = document.createElement('span');
        cell.textContent = f
            ? '#' + f.job.id + ' · ' + f.page.toString(16).toUpperCase() + (f.dirty ? ' •' : '')
            : '–';
        if (f) {
            cell.dataset.color = String(f.job.id % 3);
            cell.title =
                'Use over the last eight slices (newest on right) · ' +
                    f.history.toString(2).padStart(8, '0');
        }
        return cell;
    }));
    el('log').textContent = system.events.join('\n');
}
function tick() {
    const end = performance.now() + 20;
    while (running && performance.now() < end)
        if (!system.runSlice())
            running = false;
    if (!running || performance.now() - last > 150)
        render();
    if (running)
        timer = window.setTimeout(tick, 0);
}
function pause() {
    running = false;
    clearTimeout(timer);
}
function reset() {
    pause();
    const frames = Number(config.value);
    system = new TimeShare(frames === 5 ? 100 : frames === 24 ? 512 : 5000, frames, Number(el('device').value));
    cards.length = 0;
    el('jobs').replaceChildren();
    el('error').textContent = '';
    system.submit('Sum of squares', examples.squares, '', true);
    system.submit('Check letters', examples.checksum, trial, true);
    render();
}
function choose() {
    source.value = examples[example.value];
    input.value = example.value === 'checksum' ? trial : '';
}
example.onchange = choose;
example.value = 'hello';
choose();
button('restart').onclick = reset;
button('play').onclick = () => {
    if (running)
        pause();
    else {
        running = true;
        timer = window.setTimeout(tick, 0);
    }
    render();
};
button('slice').onclick = () => {
    pause();
    system.runSlice();
    render();
};
button('build').onclick = () => {
    el('error').textContent = '';
    try {
        const title = source.value === examples[example.value]
            ? example.selectedOptions[0].text
            : 'Custom IMP';
        system.submit(title, source.value, input.value, true);
        render();
    }
    catch (e) {
        el('error').textContent = String(e);
    }
};
button('self').onclick = async () => {
    const current = system;
    button('self').disabled = true;
    el('error').textContent = '';
    try {
        const response = await fetch('./imp918s.txt');
        if (!response.ok)
            throw Error('Cannot load IMP source (' + response.status + ')');
        const data = new Uint8Array(await response.arrayBuffer());
        if (current === system)
            await current.rebuild(data);
    }
    catch (e) {
        if (current === system)
            el('error').textContent = String(e);
    }
    finally {
        button('self').disabled = false;
        render();
    }
};
reset();
