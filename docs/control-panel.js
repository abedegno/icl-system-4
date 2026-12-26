import { Trial, compileTrial, sample } from './control-trial.js?v=c63f69dcd0a8';
import { dep } from './control4.js?v=c42d465c75b5';
const el = (id) => document.getElementById(id);
const kind = el('kind');
let code, t, trace = 0, events = 0, dynamic = false;
function display(state) {
    const c = t.control;
    el('state').textContent = state;
    el('meter').textContent =
        c.probes.toLocaleString('en-GB') +
            ' probes · ' +
            (c.dumps.get(291)?.length ?? 0).toLocaleString('en-GB') +
            ' dump bytes';
    el('registers').replaceChildren();
    for (const [name, value] of Object.entries({
        'D3 case': c.d.getUint8(dep.cause),
        'System medium': c.d.getUint32(dep.medium).toString(16).toUpperCase(),
        'Priority lists': c.d.getUint32(dep.priorityLength),
        'Fault time (UTC)': c.d.getUint32(dep.failedAt)
            ? new Date(1000 * c.d.getUint32(dep.failedAt)).toISOString().slice(11, 19)
            : '—',
        'Failed modules': Array.from({ length: 4 }, (_, i) => (c.d.getUint8(dep.modules + i) ? i + 1 : 0))
            .filter(Boolean)
            .join(', ') || '—',
        Decision: c.action,
    })) {
        const dt = document.createElement('dt'), dd = document.createElement('dd');
        dt.textContent = name;
        dd.textContent = String(value);
        el('registers').append(dt, dd);
    }
    const list = el('sequence');
    for (const event of [...c.trace.slice(trace), ...t.events.slice(events)]) {
        const row = document.createElement('li');
        row.textContent = event;
        list.append(row);
    }
    trace = c.trace.length;
    events = t.events.length;
    list.scrollTop = list.scrollHeight;
}
function stage(active) {
    for (const id of ['play', 'fault', 'reload', 'reset'])
        el(id).disabled = active !== id && id !== 'reset';
    kind.disabled = active === 'reload' || active === 'end';
}
function reset() {
    t = new Trial(code);
    trace = events = 0;
    el('reload').textContent = '3 · Reload';
    el('sequence').replaceChildren();
    el('error').textContent = '';
    el('paper').textContent = 'System loaded · ready for GUEST1';
    display('Ready');
    stage('play');
}
function fail(e) {
    el('error').textContent = String(e);
    el('state').textContent = 'Stopped';
}
function button(id, fn) {
    el(id).onclick = () => {
        try {
            fn();
        }
        catch (e) {
            fail(e);
            stage('end');
        }
    };
}
button('reset', reset);
button('play', () => {
    const result = t.run();
    el('paper').textContent = 'GUEST1   SQUARES\nOUTPUT   ' + result + '\nResult saved on disc';
    display('Job complete');
    stage('fault');
});
button('fault', () => {
    const c = t.control, choice = kind.value;
    dynamic = choice === 'dynamic';
    const stop = dynamic
        ? c.protect(7)
        : c.interrupt(choice === 'first' ? 'core' : choice, choice === 'first' ? 2048 : 0x5000, Math.floor(Date.now() / 1000));
    el('paper').textContent +=
        '\n' +
            (c.paper.at(-1) ??
                (dynamic
                    ? 'Dynamic reload complete'
                    : stop === 'IOFAIL'
                        ? 'Dump stopped on bad core'
                        : 'Power off · no message'));
    el('reload').textContent = dynamic ? '3 · Read disc' : '3 · Reload';
    display(stop);
    stage('reload');
});
button('reload', () => {
    const value = t.reload(!dynamic);
    el('paper').textContent += '\nRecovered from disc · ' + value;
    display('Restart complete');
    stage('end');
});
el('source').textContent = sample;
Promise.all(['prioritys', 'residencys', 'jobs'].map(async (name) => {
    const r = await fetch(name + '.txt', { cache: 'no-store' });
    if (!r.ok)
        throw Error('Missing ' + name);
    return r.text();
}))
    .then(([a, b, c]) => {
    code = compileTrial(a, b, c);
    reset();
})
    .catch(fail);
