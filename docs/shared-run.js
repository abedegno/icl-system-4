import { Terminal } from './terminal.js?v=60ddec00ff02';
import { Director } from './director.js?v=831bb1ca7318';
import { volume } from './terminal-volume.js?v=34976341b178';
import { compilerBase, programBase, SharedProgram } from './shared-program.js?v=b229308774e3';
import { timePage, frameMap } from './core.js?v=f6196021a563';
export const counter = `%BEGIN
%OWNINTEGER N=48
%INTEGER I
N=N+1
PRINTSYMBOL(N)
%CYCLE I=1,1,20000
%REPEAT
N=N+1
PRINTSYMBOL(N)
%ENDOFPROGRAM`;
// Run the same terminal command twice without waiting for the first reply.
// Only the input line and operation byte cross the console interface.
function enqueue(site, job, line = 'R(COUNTO)') {
    site.transfer(job, volume.symbols.LINE, new TextEncoder().encode(line + '\0'), true);
    site.transfer(job, volume.symbols.OP, Uint8Array.of(2), true);
    site.resumeTerminal(job);
}
function result(site, job) {
    const read = (at, n) => {
        const bytes = new Uint8Array(n);
        site.transfer(job, at, bytes);
        return bytes;
    };
    const response = new DataView(read(volume.symbols.RESPONSE, 12).buffer);
    if (response.getUint32(0) || response.getUint32(8) > 4096)
        throw Error('Terminal command failed');
    return {
        output: new TextDecoder().decode(read(response.getUint32(4), response.getUint32(8))),
        services: Array.from(read(volume.symbols.TRACE, 6)).filter(n => n !== 0),
        faults: job.faults,
    };
}
export async function prepareReaders(bci, source = counter, frames = 8) {
    const site = new SharedProgram(frames);
    const manager = residentTerminal(site, bci, 'MANAGR');
    await manager.line('MANAGR');
    await manager.line('DEMO');
    await manager.line('NEW COUNT');
    for (const line of source.split('\n'))
        await manager.line(line);
    await manager.line('.END');
    const listing = await manager.line('IMP COUNT,COUNTO');
    site.publish(manager.director.process, 'COUNTO');
    return { site, users: logins(site, bci), listing };
}
export function residentTerminal(site, bci, user, files = []) {
    if (!site.extent) {
        new Director(site);
        site.mount('#IMP918');
    }
    if (typeof bci !== 'string')
        site.mountPrivate(bci);
    return new Terminal(JSON.stringify(typeof bci !== 'string' ? files : [...files, ['#BCI', 'B' + bci]]), false, site, user, '8.5');
}
export function logins(site, bci) {
    return ['GUEST1', 'GUEST2'].map(name => new Director(site, [], bci, undefined, '8d', [name, 'MANAGR.BASEFILE', '', 'SS#LIB', 'SS#LIB', '', 'MANAGR.BASELIB', '']));
}
export async function runReaders(machine, update) {
    const { site, users } = machine;
    for (const user of users)
        enqueue(site, user.process);
    const trial = await measure(site, users.map(u => u.process), programBase, 'COUNTO', update);
    const rows = users.map(({ process: job }, i) => {
        if (job.status !== 'input')
            throw Error(job.error || 'Reader stopped');
        return { ...trial.rows[i], ...result(site, job) };
    });
    return { ...trial, rows };
}
async function measure(site, jobs, base, file, update) {
    const view = new DataView(site.cpu.memory.buffer);
    // Sample the active process's PTE after an instruction retires.
    // Reading the page table does not fault in a page or touch its age.
    function frame(at) {
        const pte = view.getUint32(timePage(at >>> 12));
        return pte >>> 31 ? (pte & 4095) << 12 : 0;
    }
    let peak = 0, turns = 0, previous = 0;
    const stats = jobs.map(job => {
        const row = { id: job.id, code: 0, globals: 0, stack: 0, physical: 0, steps: 0, overlap: 0, pages: new Map() };
        job.trace = pc => {
            if (pc < base + 16 || pc >= base + (file === '#IMP918' ? 131072 : 262144))
                return;
            if (!row.pages.has(pc >>> 12))
                row.pages.set(pc >>> 12, frame(pc));
            row.steps++;
            if (pc === base + 16) {
                row.code = frame(pc);
                row.globals = site.cpu.regs[13];
                row.stack = site.cpu.regs[11];
            }
            if (site.readersOf(file) === 2) {
                row.overlap++;
                if (previous !== job.id)
                    turns++;
                previous = job.id;
            }
        };
        return row;
    });
    const start = site.slices;
    let last = -1;
    while (site.runSlice()) {
        const readers = site.readersOf(file);
        peak = Math.max(peak, readers);
        // Sample both private frame records at one P2 scheduling boundary.
        if (readers === 2 && !stats[0].physical && stats.every(s => s.overlap)) {
            const frames = site.frames;
            const slots = stats.map(s => frames.findIndex(f => f?.job.id === s.id && f.page === s.globals >>> 12));
            if (slots.every(i => i >= 0))
                stats.forEach((s, i) => s.physical = view.getUint32(frameMap + 32 * slots[i] + 8));
        }
        if (update && (last !== readers || site.slices % 100 === 0)) {
            last = readers;
            await update(last, site.slices - start);
        }
    }
    for (const job of jobs)
        job.trace = undefined;
    return { rows: stats, peak, turns, remaining: site.readers, reads: site.store.reads, writes: site.store.writes };
}
export const examples = [
    { name: 'SUM', source: `%BEGIN
%INTEGER I,N
N=0
%CYCLE I=1,1,10
N=N+I
%REPEAT
WRITE(N,1)
%ENDOFPROGRAM` },
    { name: 'LETTERS', source: `%BEGIN
%INTEGER C
%CYCLE C=65,1,70
PRINTSYMBOL(C)
%REPEAT
%ENDOFPROGRAM` },
];
export function compilerMachine(bci) {
    const site = new SharedProgram(16);
    new Director(site); // Manager boots the installed system volume.
    site.mount('#IMP918');
    return { site, users: logins(site, bci) };
}
export async function compilePair(machine, sources = examples, update) {
    const { site, users } = machine;
    if (sources.length !== 2)
        throw Error('Expected two compilation requests');
    for (const [i, d] of users.entries()) {
        const { name, source } = sources[i];
        d.saveSource(name, source + '\n');
    }
    for (const [i, d] of users.entries()) {
        const { name } = sources[i];
        enqueue(site, d.process, 'IMP(' + name + ',' + name + 'O)');
    }
    const jobs = users.map(d => d.process);
    const trial = await measure(site, jobs, compilerBase, '#IMP918', update);
    const rows = users.map((d, i) => {
        const name = sources[i].name;
        if (d.process.status !== 'input')
            throw Error(d.process.error || 'No compiler reply');
        const report = d.compilerReport();
        return { ...trial.rows[i], ...report, name };
    });
    for (const [i, job] of jobs.entries())
        enqueue(site, job, 'RUN(' + rows[i].name + 'O)');
    while (site.runSlice()) { }
    const results = jobs.map((job, i) => {
        if (job.status !== 'input')
            throw Error(job.error || 'Program stopped');
        return { ...rows[i], output: result(site, job).output };
    });
    return { ...trial, rows: results };
}
