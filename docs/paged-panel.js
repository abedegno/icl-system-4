import { ImpJob, archived } from './paged-imp.js?v=7b7f4d7a621a';
import { images } from './imp-images.js?v=c0b670b686fb';
import { hex } from './machine.js?v=2dbe9982abd0';
import { ListingError } from './imp-debug.js?v=3b386a03a23d';
const el = (id) => document.getElementById(id);
const source = el('source'), input = el('input'), example = el('example');
const examples = {
    ...images.examples,
    ...archived,
    echo: '%begin\n    %integer ch\n    readsymbol(ch)\n    printsymbol(ch)\n    newline\n%endofprogram',
};
let job, run;
function reset() {
    run?.return();
    run = job = undefined;
    for (const id of ['error', 'listing', 'size', 'pages', 'calls', 'terminal', 'stats', 'events'])
        el(id).replaceChildren();
    el('state').textContent = 'Ready';
    for (const id of ['next', 'step'])
        el(id).disabled = false;
}
function choose() {
    reset();
    source.value = examples[example.value];
    input.value =
        example.value === 'checksum' ? 'EXAMP002290QZ9' : example.value === 'echo' ? 'A' : '';
}
function trace(title, detail) {
    const item = document.createElement('li'), heading = document.createElement('strong');
    heading.textContent = title;
    item.append(heading, document.createElement('br'), detail);
    const log = el('events');
    log.prepend(item);
    if (log.childElementCount > 120)
        log.lastElementChild.remove();
    log.scrollTop = 0;
}
function advance(mode) {
    try {
        if (mode === 'compile')
            reset();
        if (!job) {
            job = new ImpJob(source.value, input.value);
            run = job.run();
            el('size').textContent = job.object.sizes[0] + ' code bytes';
            el('listing').textContent = job.object.log;
            trace('IMP 9/18', job.object.count + ' statements compiled. Starting the disc loader.');
        }
        const cpu = job.cpu;
        while (!cpu.done) {
            const result = run.next();
            if (result.done)
                throw Error('Unexpected end of job');
            const event = result.value;
            const key = event.transition || cpu.done || cpu.pageFault;
            if (key || mode === 'step')
                trace(event.title, event.detail);
            if (mode === 'step' || (mode === 'next' && key))
                break;
        }
        el('state').textContent =
            (cpu.done
                ? 'Job complete'
                : 'P' +
                    cpu.state +
                    ' · ' +
                    (cpu.state === 1 ? (job.inDirector ? 'Director' : 'User') : 'Supervisor') +
                    ' · PC ' +
                    hex(cpu.pc, 6)) +
                ' · ' +
                cpu.steps.toLocaleString('en-GB') +
                ' instructions';
        el('calls').textContent = job.services + ' service calls';
        el('terminal').textContent = job.output;
        el('stats').textContent =
            job.faults + ' page faults · ' + job.resident.length + ' pages resident';
        el('pages').textContent =
            'Virtual    Physical\n' +
                job.resident
                    .map(({ page, frame }) => hex(page << 12, 6) + '  →  ' + hex(frame << 12, 6))
                    .join('\n');
        if (!cpu.done)
            return;
    }
    catch (e) {
        el('state').textContent = 'Job stopped';
        el('error').textContent = e instanceof Error ? e.message : String(e);
        if (e instanceof ListingError)
            el('listing').textContent = e.log;
    }
    for (const id of ['next', 'step'])
        el(id).disabled = true;
}
example.onchange = choose;
source.oninput = input.oninput = reset;
el('reset').onclick = reset;
for (const id of ['step', 'next', 'compile'])
    el(id).onclick = () => advance(id);
choose();
