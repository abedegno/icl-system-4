import { Basefiles } from './basefiles.js?v=248eb41d16b1';
import { Terminal, interpreterCommands } from './terminal.js?v=3a16eaf9bbd4';
let site = new Basefiles();
let manager = new Terminal(undefined, false, undefined, 'MANAGR', '8d', site);
let guest = new Terminal(undefined, false, undefined, 'GUEST1', '8d', site);
const paper = document.getElementById('paper');
const status = document.getElementById('status');
const button = document.getElementById('step');
function print(text) {
    paper.textContent += text + '\n';
    paper.scrollTop = paper.scrollHeight;
}
function showConnections() {
    const readers = manager.director.baseRequest(246);
    const lines = [`Readers · BASEFILE ${readers.standard} · NEWBASE ${readers.trial} · private ${readers.private}`];
    for (const account of [manager, guest]) {
        const job = account.director.process;
        const address = site.connection(job);
        const file = address ? "RDU X'" + address.toString(16) + "'" : 'private file';
        lines.push(account.user + (job.record ? ' · process ' + job.id + ' · ' + file : ' · logged off'));
    }
    const frames = new Set(site.codePages(manager.director.process).map(([, frame]) => frame));
    const common = site.codePages(guest.director.process).filter(([, frame]) => frames.has(frame));
    lines.push(common.length + ' resident code pages shared between these processes');
    lines.push('Installation jobs on this machine · ' + site.installations);
    const { reads, writes, evictions } = site.rdu;
    lines.push(`RDU · ${reads} page reads · ${writes} writes · ${evictions} evictions`);
    document.getElementById('metrics').textContent = lines.join('\n');
}
async function send(t, ...commands) {
    for (const command of commands) {
        print(t.user + ' > ' + command);
        print(await t.line(command));
    }
}
async function login(t) {
    await t.line(t.user);
    const reply = await t.line('DEMO');
    if (t.phase !== 'command')
        throw Error(reply);
    print(t.user + ' · ' + reply.split('\n')[0]);
    const entry = site.entries.get(t.director.process);
    if (!entry)
        throw Error('Missing entry trace');
    const reports = new Uint8Array(64);
    site.transfer(t.director.process, entry.gla + 4096, reports);
    const r = new DataView(reports.buffer);
    print(`Entry X'${entry.pc.toString(16)}' · R0 X'${entry.gla.toString(16)}'`);
    print(`Report ${r.getUint16(2)} · reason ${r.getUint32(12)} · GLA X'${r.getUint32(16).toString(16)}' · free segment ${r.getUint32(20)}`);
    print(`Report ${r.getUint16(34)} · console ${r.getUint32(44)}`);
}
async function probe(expected) {
    try {
        await send(guest, 'CAT');
    }
    catch (err) {
        if (expected || !(err instanceof Error) || !err.message.includes('Unknown command'))
            throw err;
        print('Unknown command · standard interpreter');
        return;
    }
    if (!expected)
        throw Error('CAT recognised too early');
}
const steps = [
    ['Build both interpreters', async () => {
            await login(manager);
            await login(guest);
            showConnections();
            print(manager.importInterpreterSources());
            const source = manager.director.read('BCIS').slice(1);
            manager.director.saveSource('TRIAL', source.replace('word="DIR"', 'word="CAT"'));
            await send(manager, ...interpreterCommands.slice(0, -1), 'IMP TRIAL,TESTOBJ');
            site.stage(manager, 'TESTOBJ');
            print('Staged TESTOBJ as MANAGR.NEWBASE');
        }],
    ['Select the trial', async () => {
            await send(guest, '#NEWBASE', '#LISTSFI');
            await probe(false);
        }],
    ['Log in again and test CAT', async () => {
            await send(guest, 'LOGOFF');
            await login(guest);
            await probe(true);
            await send(guest, '#BASE', '#LISTSFI');
            await probe(true);
        }],
    ['Check the standard interpreter', async () => {
            await send(guest, 'LOGOFF');
            await login(guest);
            await probe(false);
            await send(guest, 'LOGOFF');
        }],
    ['Start MANAGR privately', async () => {
            await send(manager, '#SETBASE(BCIO)', '#LISTSFI', 'LOGOFF');
            await login(manager);
            await send(manager, 'DIR');
        }],
    ['Replace MANAGR.BASEFILE', async () => {
            site.publish(manager);
            print('MANAGR.BASEFILE replaced');
            await send(manager, 'DIR');
            await login(guest);
            await send(guest, '#LISTSFI');
            await probe(true);
        }],
    ['Remount the RDU on a fresh machine', async () => {
            await send(guest, 'LOGOFF');
            await send(manager, 'LOGOFF');
            const pack = site.pack();
            site = new Basefiles(4, pack);
            manager = new Terminal(undefined, false, undefined, 'MANAGR', '8d', site);
            guest = new Terminal(undefined, false, undefined, 'GUEST1', '8d', site);
            print('Cold remount · four shared frames · empty page cache');
            await login(manager);
            await login(guest);
            await probe(true);
        }],
];
let index = 0;
button.onclick = async () => {
    button.disabled = true;
    status.textContent = 'Running';
    try {
        await steps[index][1]();
        showConnections();
        index++;
        status.textContent = index + ' / ' + steps.length;
        button.textContent = steps[index]?.[0] ?? 'Trial complete';
        button.disabled = index === steps.length;
    }
    catch (e) {
        print(String(e));
        status.textContent = 'Stopped';
    }
};
