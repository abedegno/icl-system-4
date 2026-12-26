import { Recovery, buildRecovery, newVolume } from './recovery.js?v=d336324fcbdf';
const el = (id) => document.getElementById(id);
const button = (id) => el(id);
const play = button('play'), cut = button('cut'), finish = button('finish');
const key = 'emas-disc-1';
let sources = [];
let machine;
let image = newVolume();
let stage = 0;
const text = (id, value) => {
    el(id).textContent = String(value);
};
function event(label, message) {
    const item = document.createElement('li');
    const title = document.createElement('strong');
    title.textContent = label;
    item.append(title, ' · ' + message);
    el('events').prepend(item);
}
function display() {
    const d = new DataView(image.buffer);
    const r = machine;
    text('outstanding', d.getInt32(8));
    text('disctotal', d.getInt32(12288));
    text('updates', d.getInt32(8208));
    text('coretotal', r ? r.word(12300) : '—');
    text('resent', r ? r.word(40) : '—');
    text('duplicates', r ? r.word(44) : '—');
    text('confirmed', r ? r.word(48) : '—');
    text('terminal', d.getInt32(12)
        ? '01 → ' + d.getInt32(4096) + '     02 → ' + d.getInt32(4100)
        : 'Waiting for replies');
    text('stats', r
        ? r.system.jobs
            .map((j) => j.name + ' ' + j.userInstructions.toLocaleString('en-GB'))
            .join(' · ') + ' P1 instructions'
        : '');
}
const steps = ['Compile and start', 'Deliver', 'Save receiver', 'Confirm and reply', 'Complete'];
function controls() {
    const complete = stage === 4;
    play.disabled = complete || !sources.length;
    cut.disabled = finish.disabled = !machine || complete;
    text('play', !machine && new DataView(image.buffer).getInt32(8) ? 'Restart from disc' : steps[stage]);
    display();
}
function failed(e) {
    text('error', e instanceof Error ? e.message : String(e));
    play.disabled = cut.disabled = finish.disabled = true;
    text('state', 'Stopped');
}
function step() {
    if (!machine) {
        const code = buildRecovery(sources[0], sources[1], sources[2]);
        machine = new Recovery(code, image);
        event('IMP 9/18', 'Compiled MAIN and Director. Started resident P2 MAIN and two paged processes.');
    }
    const r = machine;
    stage = r.advance();
    // Refreshes during a replay must never resurrect an older checkpoint.
    if (stage === 4)
        sessionStorage.removeItem(key);
    else
        sessionStorage.setItem(key, btoa(String.fromCharCode(...image)));
    const count = r.word(40);
    const repeats = r.word(44);
    const labels = ['', count ? 'RESTART1' : 'PARAM2', 'SWITCH1', 'FROMACTIVE', 'CONFIRM'];
    const messages = [
        '',
        count
            ? count + ' unconfirmed requests recovered from the sender’s master record.'
            : 'Two requests saved and queued in order.',
        repeats
            ? repeats + ' repeats recognised. The receiver retrieved the previous replies.'
            : 'The receiver has applied both additions in core.',
        'The receiver’s file and request serials are on disc. The sender still awaits confirmation.',
        r.word(48) +
            ' confirmations from service 93 and ' +
            r.word(52) +
            ' replies. Both files are on disc.',
    ];
    text('state', ['', '1 / 4 · Queued', '2 / 4 · Delivered', '3 / 4 · Saved', '4 / 4 · Confirmed'][stage]);
    text('hint', messages[stage]);
    event(labels[stage], messages[stage]);
    controls();
}
function advance(all) {
    play.disabled = cut.disabled = finish.disabled = true;
    if (!machine)
        text('state', 'Compiling both IMP programs');
    button('reset').disabled = true;
    setTimeout(() => {
        try {
            do
                step();
            while (all && stage < 4);
        }
        catch (e) {
            failed(e);
        }
        finally {
            button('reset').disabled = false;
        }
    }, 20);
}
play.onclick = () => advance(false);
finish.onclick = () => advance(true);
cut.onclick = () => location.reload();
button('reset').onclick = () => {
    try {
        sessionStorage.removeItem(key);
        location.reload();
    }
    catch (e) {
        failed(e);
    }
};
async function init() {
    const saved = sessionStorage.getItem(key);
    if (saved) {
        image = Uint8Array.from(atob(saved), (c) => c.charCodeAt(0));
        if (image.length !== 16384)
            throw Error('Unexpected disc size');
        event('Power cut', 'All core and CPU state lost. Loaded the 16 KiB disc image.');
        text('hint', 'Restart on a new processor. Director will inspect the saved request list.');
    }
    sources = await Promise.all(['mains', 'directors', 'prioritys'].map(async (name) => {
        const response = await fetch(name + '.txt', { cache: 'no-store' });
        if (!response.ok)
            throw Error('Cannot read ' + name);
        return response.text();
    }));
    text('state', saved ? 'Power off · Disc retained' : 'Ready · New disc');
    controls();
}
init().catch(failed);
