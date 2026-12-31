import { installResolution } from './imp-resolution.js?v=8a79b8aaf31c';
import { analyserOffset } from './terminal-layout.js?v=a6c58adbf3ef';
import { activityBase } from './core.js?v=f6196021a563';
import { TimeShare } from './timeshare.js?v=a4960a066e0b';
import { impiRuntime, impiDirector, impiStack, impiSelector, legacyImpiStack } from './impi-runtime.js?v=ed77e7d5a6dd';
// The outer IMP compiler and code generated at the prompt use different PERMs.
import { base } from './imp-object.js?v=32f008e76478';
import { compileArchive, compile918, start } from './imp-self.js?v=9516940c5f54';
import { assemble, emasOperations } from './usercode.js?v=3d4d7360d753';
import { extentTable, fileWindow as work } from './storage.js?v=9d563c640ef7';
import { loader as bootstrap, residentImage, stageProgram } from './linkage.js?v=237b94b58c10';
import { impiExternal, impiLoad, impiEntry as loadAt, impiFile as file } from './impi-load.js?v=83c78f620017';
const perm = 0x180000, listing = 6000000;
const modules = ['sints', 'intsyss', 'intexts', 'neweds', 'pdiags', 'vagrens', 'utilits'];
function check(ok, why) {
    if (!ok)
        throw Error('IMP8: ' + why);
}
export function buildImp8(files, asss, minperm, march) {
    function source(name) {
        const bytes = files.get(name);
        check(bytes, 'missing source ' + name);
        return bytes;
    }
    const image = march?.image ?? assemble(new TextDecoder('ascii', { fatal: true }).decode(source('intperms')), emasOperations(asss));
    const eightE = files.has('sints8e');
    const objects = march?.objects ?? (eightE ? [...modules, 'impi8e'] : modules).map((name) => {
        // ECSLIB DEPTFILE, IMP-INTERPRETER, records PARM=OPT,NO TRACE.
        // Map those options to IMPS 9/18 without assuming the 8d build used them.
        const result = eightE && name === 'sints'
            ? compileArchive(source('sints8e'), 0x810040)
            : compileArchive(source(name));
        check((result.main === '\x04S#GO') === (name === 'sints'), 'unexpected entry ' + name);
        return { name, object: result, statements: result.count, steps: result.steps };
    });
    if (!eightE && files.has('external')) {
        // Keep line numbers and diagnostics enabled for the guide's %CONTROL pair.
        const object = compileArchive(source('external'), 0x800038);
        objects.push({ name: 'external', object, statements: object.count, steps: object.steps });
    }
    // Reconstructed S#INT for nonnegative integral tokens. Follow the AW,
    // renormalise and subtract test at IMP918S lines 8512-8525. R12 points
    // to MINPERM. The caller supplies the argument at 64(11).
    const integral = assemble(` USING *,14
 LD 0,64(11)
 LTDR 2,0
 BL BAD
 AW 0,208(12)
 STD 0,0(11)
 AD 0,192(12)
 SDR 2,0
 BNE BAD
 L 1,4(11)
 LTR 1,1
 BL BAD
 LM 4,14,16(11)
 BR 15
BAD SVC 255
 DS 2C`);
    const { cpu } = start({ sections: Array.from({ length: 5 }, () => new Uint8Array()), links: [] }, 8388608);
    const runtime = {
        low: cpu.memory.slice(0, 4096),
        high: cpu.memory.slice(base, base + 4096),
        integer: integral.bytes,
        bad: integral.symbols.get('BAD'),
    };
    installResolution(runtime.high, asss, minperm);
    if (march) {
        // IMP918S SWITCH and CANAME. The checked fullword form uses a pair
        // of bounds and offsets relative to R10. MINPERMS leaves P7 empty.
        const sw = assemble(` USING 0,12
 ORG 28
 B GTSL
 ORG 1344
GTSL LR 3,1
 S 3,0(2)
 BL BAD
 C 1,4(2)
 BH BAD
 SLL 3,2
 L 3,8(3,2)
 LTR 3,3
 BC 2,0(3,10)
BAD SVC 255`);
        check(!runtime.high.slice(28, 32).some(Boolean) && sw.bytes.length <= 1400 &&
            !runtime.high.slice(1344, sw.bytes.length).some(Boolean), 'P7 overlaps bootstrap');
        runtime.high.set(sw.bytes.slice(28, 32), 28);
        runtime.high.set(sw.bytes.slice(1344), 1344);
    }
    const main = compile918(impiLoad(eightE, objects.length, !!march));
    let table;
    let staged;
    if (!eightE && objects.length === 8) {
        // Fit the guest program-file reader without expanding the two-segment
        // distribution file. Keep bootstrap copy/relocation records in the
        // unused tail of its sparse MINPERM prefix, before the integer service.
        const records = file + 4120, symbols = loadAt + ((bootstrap.bytes.length + 7) & ~7);
        const staging = symbols + 88;
        const body = main.sections[0].length + main.sections[3].length;
        const data = main.sections[1].length + main.sections[4].length;
        const code = staging + body + data, globals = code + body, limit = globals + data;
        check(records + 24 * (1 + main.sections.filter(s => s.length).length + main.links.length)
            <= file + 4368, 'loader table exceeds prefix');
        const memory = new Uint8Array(limit);
        stageProgram(memory, main, { entry: loadAt, records, symbols, staging, code, globals, limit });
        table = memory.slice(records, file + 4368);
        staged = memory.slice(loadAt);
    }
    else
        staged = residentImage(main, loadAt, file + 196608);
    check(staged, 'resident loader memory');
    // INIT gives the first destination of the guest bootstrap. Its blank
    // code and global storage already exists in the new process.
    const dest = new DataView(staged.buffer, staged.byteOffset).getUint32(bootstrap.symbols.get('INIT'));
    const loader = staged.slice(0, dest - loadAt);
    check(loader && loader.length <= file + 131072 - loadAt, 'resident loader size ' + loader?.length);
    return { image, objects, runtime, loader, table, eightE, march: !!march };
}
// Local distribution container. Retain the compiler's five section lengths
// and raw 24-byte LPUT records, including external data kinds 14 and 15.
export function packImpi({ image, objects, runtime, loader, table, eightE, march }) {
    const data = new Uint8Array(131072);
    const v = new DataView(data.buffer);
    let at = 16;
    function word(n) {
        v.setUint32(at, n);
        at += 4;
    }
    function append(bytes) {
        data.set(bytes, at);
        at += bytes.length;
    }
    const entry = objects
        .flatMap(({ object }) => object.links)
        .find((l) => l.kind === 11 && l.name === 'IMPI');
    check(entry, 'missing IMPI export');
    data[4] = entry.name.length;
    data.set(new TextEncoder().encode(entry.name), 5);
    // Version 2 stores non-zero spans of the two bootstrap pages. Keep
    // the original section and linkage records of each module intact.
    if (!eightE && objects.length === 8)
        data[analyserOffset + 11] = 3;
    data[analyserOffset + 12] = 2;
    // The loader carries a matching LPUT kind 16 limit. Older images
    // have a zero here and require their original low stack.
    data[analyserOffset + 15] = impiStack >>> 16;
    const pages = new Uint8Array(8192);
    pages.set(runtime.low);
    pages.set(runtime.high, 4096);
    for (let p = 0; p < pages.length;) {
        if (!pages[p]) {
            p++;
            continue;
        }
        const start = p++;
        let end = p;
        while (p < pages.length && p - end < 12)
            if (pages[p++])
                end = p;
        word((start << 16) | (end - start));
        append(pages.subarray(start, end));
    }
    word(0);
    check(at <= 4368, 'bootstrap spans exceed bootstrap area');
    if (table) {
        check(at <= 4368 - table.length, 'loader table overlaps bootstrap');
        data.set(table, 4368 - table.length);
    }
    at = 4368;
    word(runtime.integer.length);
    word(runtime.bad);
    append(runtime.integer);
    append(image.bytes.subarray(0, image.symbols.get('PEND')));
    for (const { object } of objects) {
        object.sections.forEach((s) => word(s.length));
        word(object.links.length);
        object.sections.forEach(append);
        append(object.linkRecords);
    }
    check(at <= analyserOffset - 36, 'object sections overlap exports');
    for (const [i, name] of ['VAGRANCY', 'FAULTS', 'PAGE', 'IMPIP'].entries()) {
        if (march && name === 'VAGRANCY')
            continue;
        check(objects.some(({ object }) => object.links.some((l) => l.kind === 11 && l.name === name)), 'missing export ' + name);
        const pos = analyserOffset - i * 12;
        data[pos] = name.length;
        data.set(new TextEncoder().encode(name), pos + 1);
    }
    v.setUint32(12, at);
    data[analyserOffset + 13] = march ? 53 : eightE ? 69 : 68;
    // Old 8d loaders have no module count and cannot accept a catalogue object.
    data[analyserOffset + 14] = objects.length;
    at = loadAt - file;
    append(loader);
    v.setUint32(0, at);
    return data.slice(0, at);
}
export function imp8Session(build, argument = '', system, parent) {
    return openImpi(packImpi(build), argument, system, parent);
}
// A terminal owns its disconnected trace across commands. A standalone
// TimeShare acts as a single user when there is no terminal parent.
const traces = new WeakMap();
export function initialiseActivity(mem, director = impiDirector.bytes) {
    // The resident Director has a protected page in each range. Reuse
    // its code and initialise only the per-activity data areas.
    mem.fill(0, 0, 0x10000);
    mem.fill(0, 0x11000);
    const page = mem.subarray(0x10000, 0x11000);
    for (const [first, end] of [
        ['SAVED', 'DROPSTK'], ['STKFILE', 'GETOBJ'], ['DIR', 'SERVICE218'],
        ['SIGTAIL', 'WEIGHT'], ['WEIGHT', 'INPORT'], ['INTLIST', 'SERVICE220'],
        ['OBJKEY', 'OBJACCESS'], ['DUMP', ''],
    ]) {
        const start = impiDirector.symbols.get(first);
        const limit = end ? impiDirector.symbols.get(end) : page.length;
        page.set(director.subarray(start, limit), start);
    }
}
// The packaged interpreter includes both MINPERM bootstrap pages.
export function bootstrapPages(data) {
    if (data[analyserOffset + 12] === 2) {
        const header = new DataView(data.buffer, data.byteOffset, data.length);
        const pages = new Uint8Array(8192);
        let end = 0;
        for (let p = 16;;) {
            check(p + 4 <= 4368, 'missing bootstrap terminator');
            const offset = header.getUint16(p), size = header.getUint16(p + 2);
            p += 4;
            if (!size && !offset)
                break;
            check(size && offset >= end && offset + size <= 8192 && p + size <= 4368, 'bad bootstrap span');
            pages.set(data.subarray(p, p + size), offset);
            end = offset + size;
            p += size;
        }
        return pages;
    }
    else {
        return data.subarray(16, 8208);
    }
}
export function openImpi(data, argument = '', system = new TimeShare(2048, 32, 64), parent, command = 'IMPI', source, outputName, external = false) {
    const guest = data === undefined;
    if (guest)
        check(system.residentCommands && parent && !external &&
            (command === 'IMPI' || command === 'IMPIP'), 'missing activity transfer');
    // Earlier 8e volumes point to retired Usercode service addresses.
    check(guest || data[analyserOffset + 13] !== 69 || data[analyserOffset + 14] === 8, 'Old 8e library. Use Restore packaged system before running IMPI.');
    const march = guest || data[analyserOffset + 13] === 53;
    if (march) {
        check(command !== 'VAGRANCY', 'VAGRANCY is absent from the March 1978 IMPIS archive');
        check(guest || data[analyserOffset + 14] === 5, 'unexpected March module count');
    }
    const utility = command === 'FAULTS' || command === 'PAGE' || command === 'IMPIP';
    if (utility) {
        argument = argument.toUpperCase();
        check((guest || data[analyserOffset + 12] === 2) &&
            (command === 'IMPIP' ? /^[A-Z0-9]{1,8}(,[1-9])?$/ : /^[A-Z0-9]{1,8}$/).test(argument) &&
            source !== undefined, 'expected a text file');
        if (typeof source !== 'string')
            check(parent &&
                source.owner === parent &&
                source.name === argument.split(',')[0] &&
                source.extents.length >= 1 &&
                source.extents.length <= 7, 'invalid catalogue input');
        else
            check(source.length < 7 * 65536 - 16 && !/[^\x00-\x7f]/.test(source), 'invalid stream input');
    }
    else if (command === 'IMPI')
        check(/^[ -~]?$/.test(argument), 'IMPI expects at most one character');
    else {
        argument = argument.toUpperCase();
        check(!argument || argument === '.TT' || /^[A-Z0-9]{1,8}$/.test(argument), 'Use one to eight letters or digits for a report name');
    }
    check(guest || data.length > loadAt - file &&
        (march || data[analyserOffset] === 8) &&
        data.length <= 131072 &&
        new DataView(data.buffer, data.byteOffset, data.byteLength).getUint32(0) === data.length, 'missing or invalid resident loader');
    const inLogin = parent && (command === 'IMPI' || command === 'IMPIP');
    if (inLogin)
        check(parent.status === 'input' && system.jobs[parent.id - 1] === parent, 'Login is busy');
    const mem = inLogin ? system.activitySpace(parent) : new Uint8Array(activityBase);
    if (inLogin) {
        initialiseActivity(mem, system.activityDirector);
    }
    const support = 0x60000, input = 0x68000;
    const address = (name) => support + impiRuntime.symbols.get(name);
    // The IPL stub requires the two MINPERM pages and the address of the
    // resident loader. The complete file, including all LPUT records, goes
    // into the process unchanged. P1 constructs its descriptors and sections.
    if (!guest) {
        mem.set(data, file);
        const pages = bootstrapPages(data);
        mem.set(pages.subarray(0, 4096));
        mem.set(pages.subarray(4096), base);
        mem.set(impiRuntime.bytes, support);
        mem.set(system.cpu.memory.subarray(0x3200, 0x3230), 0x3200);
    }
    const v = new DataView(mem.buffer, mem.byteOffset, mem.byteLength);
    if (external) {
        check(data && command === 'IMPI' && data[analyserOffset + 13] === 68 && data[analyserOffset + 14] === 8, 'Use a current 8d volume for external routines');
        check(data[analyserOffset + 11] === 3 && parent, 'Restore the current packaged system for on-demand loading');
        v.setUint32(impiExternal, 4096);
    }
    if (!guest)
        v.setUint32(0x3210, loadAt);
    const segment = guest ? impiStack >>> 16 : data[analyserOffset + 15];
    check(segment === 0 || segment === impiStack >>> 16, 'unknown stack layout');
    const stack = segment ? impiStack : legacyImpiStack;
    if (!guest)
        v.setUint32(address('INITIAL'), stack);
    mem[impiSelector] = ['IMPI', 'VAGRANCY', 'FAULTS', 'PAGE', 'IMPIP'].indexOf(command);
    if (outputName) {
        check(parent && /^[A-Z0-9]{1,8}$/.test(outputName), 'invalid output name');
        if (!guest)
            v.setUint32(address('WRMODE'), 1);
        // Supply a pre-defined numbered stream for interpreted programs.
        if (command !== 'VAGRANCY') {
            const stream = 421888 + 9 * 32;
            mem[stream] = outputName.length;
            mem.set(new TextEncoder().encode(outputName), stream + 1);
        }
    }
    if (!guest && (outputName || (command === 'VAGRANCY' && argument && argument !== '.TT')))
        v.setUint32(address('INITIAL') + 16, address('FINISH'));
    mem[stack + 64] = argument.length;
    mem.set(new TextEncoder().encode(argument), stack + 65);
    // New loaders copy the parameter after Director connects the stack.
    // The high copy is needed only by previously packaged loaders.
    mem.copyWithin(legacyImpiStack + 64, stack + 64, stack + 130);
    if (!guest)
        v.setUint32(40, 0x0afd0a02);
    const entry = 16, pg = perm + (march ? 1376 : 1544);
    const stats = {
        workPages: 0,
        fileRequests: [],
        generatedSteps: 0,
        permSteps: 0,
        vectors: new Set(),
    };
    function trace(pc) {
        if (pc >= work && pc < work + 184 * 4096)
            stats.generatedSteps++;
        if (pc >= perm + entry && pc < pg) {
            stats.permSteps++;
            const index = (pc - perm - entry) / 4;
            if (index < 34 && Number.isInteger(index))
                stats.vectors.add(index);
        }
    }
    const job = system.interactive(command, { program: mem, transferImage: guest, director: system.activityDirector ?? impiDirector.bytes, trace }, parent);
    const owner = parent ?? system;
    const saved = traces.get(owner);
    if (utility && source && typeof source !== 'string') {
        const extents = source.extents.slice();
        job.temporary.mountInput(job.terminal, source.name, extents.length, (offset) => system.cataloguePage(job, extents[offset >>> 16] + (offset & 65535)));
    }
    else if (utility && typeof source === 'string')
        job.temporary.importText(job.terminal, argument.split(',')[0], source);
    else if (saved)
        job.temporary.restore(job.terminal, saved);
    if (outputName) {
        const key = impiDirector.symbols.get('WRKEY');
        job.terminal[key] = outputName.length;
        job.terminal.set(new TextEncoder().encode(outputName), key + 1);
        job.temporary.output = (offset, write) => system.outputPage(job, offset, write);
    }
    let pending;
    function commit() {
        if (job.status === 'finished' && pending)
            traces.set(owner, pending);
        pending = undefined;
    }
    let readAt = listing;
    function post(text) {
        check(text.length <= 65536 && !/[^\x00-\x7f]/.test(text), 'input must fit one ASCII segment');
        const data = new TextEncoder().encode(text);
        const bounds = new Uint8Array(8);
        new DataView(bounds.buffer).setUint32(0, input);
        new DataView(bounds.buffer).setUint32(4, input + data.length);
        if (job.status === 'input') {
            system.transfer(job, input, data, true);
            system.transfer(job, address('NEXT'), bounds, true);
            system.resumeTerminal(job);
        }
        else {
            check(job.status === 'ready' && !job.slices, 'session state');
            mem.set(data, input);
            mem.set(bounds, address('NEXT'));
        }
    }
    function read(addr, n) {
        const bytes = new Uint8Array(n);
        system.transfer(job, addr, bytes);
        return bytes;
    }
    function receive() {
        check(job.status === 'input', job.error || 'unexpected interpreter exit');
        const done = (new DataView(system.cpu.memory.buffer).getUint32(job.record + 16) & 0xffffff) === 42;
        const end = new DataView(read(3400, 4).buffer).getUint32(0);
        check(end >= readAt && end <= listing + 1000000, 'output overflow');
        const output = new TextDecoder().decode(read(readAt, end - readAt));
        readAt = end;
        const field = (name) => impiDirector.symbols.get(name);
        stats.workPages = new DataView(job.terminal.buffer, job.terminal.byteOffset).getUint32(field('PAGES'));
        const requests = field('REQUESTS'), count = job.terminal[field('COUNT')];
        stats.fileRequests = Array.from(job.terminal.slice(requests, requests + count));
        if (done) {
            for (let slot = extentTable; slot < extentTable + 12 * 24; slot += 24) {
                const name = job.terminal.subarray(slot + 1, slot + 1 + job.terminal[slot]);
                check(new TextDecoder().decode(name) !== 'II#CODE', 'work file still allocated');
            }
        }
        let report;
        if (done && !parent && command === 'VAGRANCY') {
            const start = new DataView(read(address('REPORT'), 4).buffer).getUint32(0);
            if (start) {
                const header = new DataView(read(start, 16).buffer);
                const end = header.getUint32(0);
                check(end >= 16 &&
                    end <= 65536 &&
                    header.getUint32(4) === 16 &&
                    header.getUint32(8) === 65536 &&
                    header.getUint32(12) === 0, 'invalid report header');
                const name = read(address('REQUEST') + 4, 9);
                check(name[0] === argument.length &&
                    new TextDecoder().decode(name.slice(1, 1 + name[0])) === argument, 'unexpected report name');
                report = { name: argument, text: new TextDecoder().decode(read(start + 16, end - 16)) };
            }
        }
        let printer;
        if (done && command === 'PAGE') {
            const slot = new DataView(read(address('LPSLOT'), 4).buffer).getUint32(0);
            check(slot >= 421920 && slot <= 421888 + 99 * 32 && !(slot % 32), 'invalid printer slot');
            const cursor = new DataView(read(slot + 20, 4).buffer).getUint32(0);
            check(cursor >= 7000000 && cursor <= 8000000, 'invalid printer position');
            printer = new TextDecoder().decode(read(7000000, cursor - 7000000));
        }
        const raw = read(address('PROMPT'), 256);
        const prompt = done ? '' : new TextDecoder().decode(raw.subarray(1, 1 + raw[0]));
        if (done) {
            if (command === 'IMPI' || command === 'IMPIP')
                pending = system.retainFile(job, 'II#DATA');
            system.resumeTerminal(job);
        }
        return {
            output,
            prompt,
            done,
            ...(report ? { report } : {}),
            ...(printer !== undefined ? { printer } : {}),
        };
    }
    function drain() {
        while (job.status === 'ready')
            check(system.runSlice(), 'stalled');
    }
    function run(text = '') {
        post(text);
        drain();
        const reply = receive();
        if (reply.done) {
            drain();
            commit();
            check(job.status === 'finished', job.error || 'failed to exit');
        }
        return reply;
    }
    async function exchange(text, dispatch) {
        post(text);
        await dispatch(job);
        try {
            const reply = receive();
            if (reply.done) {
                await dispatch(job);
                commit();
            }
            return reply;
        }
        catch (error) {
            // Reject a malformed reply without leaving a parent waiting forever.
            if (job.status === 'input') {
                system.resumeTerminal(job);
                system.control(job, 'cancel');
                try {
                    await dispatch(job);
                }
                catch (stopped) {
                    if (!(stopped instanceof Error) || stopped.message !== 'Process stopped')
                        throw stopped;
                }
            }
            throw error;
        }
    }
    function sendToEnabled() {
        return command === 'IMPI' && !!outputName && (march || data[analyserOffset + 13] === 69);
    }
    // One console. The panel presents input only between scheduler slices.
    // Special keys are consumed by P3, longer identifiers by guest TESTINT.
    function interrupt(identifier) {
        check((command === 'IMPI' || command === 'IMPIP') && (job.status === 'input' || job.status === 'ready'), 'No active IMPI console');
        check(/^[ -~]{0,15}$/.test(identifier), 'Use up to 15 ASCII characters');
        const page = job.terminal;
        if (identifier.length <= 1) {
            if (!/^[QAH]$/.test(identifier))
                return false;
            const key = impiDirector.symbols.get('OPKEY');
            check(!page[key], 'Interrupt pending');
            page[key] = identifier.charCodeAt(0);
            return true;
        }
        const start = impiDirector.symbols.get('INTLIST');
        const text = new TextEncoder().encode(identifier);
        let free = 0;
        for (let at = start; at < start + 160; at += 20) {
            if (!page[at + 3])
                free ||= at;
            else if (page[at + 4] === text.length && text.every((b, i) => b === page[at + 5 + i]))
                return false;
        }
        if (free) {
            page[free + 3] = 1;
            page[free + 4] = text.length;
            page.set(text, free + 5);
        }
        return false;
    }
    return { run, exchange, stats, job, system, read, sendToEnabled, interrupt };
}
