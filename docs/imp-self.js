import { systemCode } from './system-code.js?v=02ad89ff9d87';
import { compilerExit, listingExit } from './compiler-port.js?v=f4119880595d';
import { debugInfo, listingCall, ListingError, snapshot, sourceLines, } from './imp-debug.js?v=4c762face33c';
import { Machine } from './machine.js?v=8dc590a8deca';
import { image } from './imp-self-image.js?v=b28553dd7417';
import { loadObject, unpack, origin, base, gla, frame, file, } from './imp-object.js?v=13a143d520dd';
import { assemble } from './usercode.js?v=838c9f9ba41c';
// The terminal gets its compiler and runtime from the guest volume.
// Decode the flat images only for the standalone tools and the offline build.
let flat;
function flatCompiler() {
    return (flat ??= { sections: image.object.sections.map(unpack), links: image.object.links });
}
export function compilerSeed() {
    return structuredClone({ ...image.object, ...flatCompiler() });
}
let low, perm;
const listing = 6000000;
export function start(object, size, services, stack = frame) {
    const cpu = new Machine({ bytes: (low ??= unpack(image.low)), codeEnd: 40 }, size);
    cpu.memory.set((perm ??= unpack(image.perm)), base);
    loadObject(cpu, image, object, services, stack);
    // Browser MINPERM restores R4–R13 on return from its string writer.
    cpu.memory.set(assemble(' STM 4,13,3272').bytes, base + 1792);
    const v = new DataView(cpu.memory.buffer);
    v.setUint16(base + 76, 0x07ff);
    cpu.pc = cpu.regs[10] = origin;
    cpu.regs[11] = stack;
    cpu.regs[12] = base;
    cpu.regs[13] = gla;
    v.setUint32(3400, listing);
    v.setUint32(3404, listing + 4096);
    return { cpu, v };
}
// IMP's listing device expects upper case source outside quoted constants.
export function sourceBytes(source) {
    if (source.length > 16000 || /[^\t\n\r -~]/.test(source))
        throw Error('Use up to 16,000 ASCII characters');
    const lines = source.replace(/\r\n?/g, '\n').trimEnd().split('\n');
    if (!lines.some((line) => /^\s*%endof(program|file)\s*$/i.test(line)))
        throw Error('Missing %ENDOFPROGRAM or %ENDOFFILE');
    return new TextEncoder().encode(lines
        .map((line) => line.replace(/'[^']*'|"[^"]*"|[a-z]+/g, (s) => (/^[a-z]/.test(s) ? s.toUpperCase() : s)))
        .join('\n') + '\n');
}
export function compile918(source, compilerImage = flatCompiler()) {
    const step = compileBytes(sourceBytes(source), compilerImage, 5000000, 131072).next();
    if (!step.done)
        throw Error('Unexpected compiler pause');
    return step.value;
}
// Local archival experiments with sources longer than the browser editor limit.
export function compileArchive(bytes, options = 0x81007c) {
    if (!bytes.length || bytes.length > file / 3)
        throw Error('Invalid archive size');
    const result = compileBytes(bytes, flatCompiler(), 80000000, 2000000, Infinity, false, options).next();
    if (!result.done)
        throw Error('Unexpected compiler pause');
    return result.value;
}
function* compileBytes(bytes, compiler, budget, listingSize, interval = Infinity, printMap = false, options = 0x81007c) {
    const { cpu, v } = prepareCompiler(bytes, compiler, listingSize, interval === Infinity ? options : printMap ? 0x81807e : 0x81007e);
    const lineAt = sourceLines(bytes);
    const debug = debugInfo(cpu, v, lineAt);
    let next = interval;
    while (!cpu.done && cpu.pc !== base + 1500 && cpu.steps < budget) {
        if (interval === Infinity) {
            debug.observe();
            if (cpu.pc === base + 1512 && listingCall(cpu, v))
                continue;
        }
        cpu.step();
        if (cpu.steps >= next) {
            yield snapshot(cpu, v, lineAt);
            next += interval;
        }
    }
    return {
        ...readObject(cpu, v, listingSize, budget),
        arrays: debug.arrays,
        slots: debug.slots,
        addresses: debug.addresses,
    };
}
function prepareCompiler(bytes, compiler, listingSize, options) {
    const { cpu, v } = start(compiler, 8388608);
    v.setUint32(3404, listing + listingSize);
    if (!bytes)
        return { cpu, v };
    const map = gla + 3072;
    v.setUint32(map + 46 * 4, file);
    v.setUint32(map + 27 * 4, options);
    v.setUint32(file, bytes.length + 24);
    v.setUint32(file + 4, 24);
    cpu.memory.set(bytes, file + 24);
    return { cpu, v };
}
// Prepare and read the same virtual image used by the flat loader. The
// scheduler runs the instructions and writes dirty frames back before readout.
export function compilerTask(source, stored = false, large = false) {
    const rebuild = source instanceof Uint8Array;
    const extended = large || rebuild;
    const size = extended ? 2000000 : 131072;
    const { cpu, v } = prepareCompiler(typeof source === 'string' ? sourceBytes(source) : source, stored
        ? { sections: Array.from({ length: 5 }, () => new Uint8Array()), links: [] }
        : flatCompiler(), size, extended ? 0x81007e : 0x81007c);
    if (source === undefined) {
        cpu.memory.set(compilerExit.bytes.subarray(40, 44), 40);
        const exit = stored ? listingExit : compilerExit;
        if (stored)
            cpu.memory.set(exit.bytes.subarray(2500, 2620), 2500);
        cpu.memory.set(exit.bytes.subarray(3500), 3500);
    }
    // IOCP(3/5) emits a symbol. IOCP(15) emits a length-prefixed string.
    // Keep both loops in P1 so that either stream can fault and restart.
    const print = assemble(` ORG 1850
ROOT EQU 0
 USING ROOT,12
 ST 15,60(11)
 L 3,3400
 LA 2,7
 CR 0,2
 BC 8,STRING
 LA 2,15
 CR 0,2
 BC 8,STRING
 LA 2,3
 CR 0,2
 BC 8,ONE
 LA 2,5
 CR 0,2
 BC 7,1500(12)
ONE C 3,3404
 BC 10,1500(12)
 STC 1,0(3)
 LA 3,1(3)
 B DONE
STRING SR 2,2
 IC 2,0(1)
 LTR 2,2
 BC 8,DONE
LOOP C 3,3404
 BC 10,1500(12)
 IC 4,1(1)
 STC 4,0(3)
 LA 1,1(1)
 LA 3,1(3)
 BCT 2,LOOP
DONE ST 3,3400
 LM 7,15,28(11)
 BCR 15,15`);
    // ASSS supplies the code address in argument four of LPUT(1,...).
    // Save it before LPUT advances the pointer, so the caller can recover
    // the header and the initial data beyond the three output sections.
    const asmPut = assemble(` ORG 1432
 CLI 67(11),1
 BC 7,1400(12)
 MVC 3252(4,13),76(11)
 BC 15,1400(12)`);
    cpu.memory.set(asmPut.bytes.subarray(1432), base + 1432);
    if (print.bytes.length > 2048)
        throw Error('Listing service overlaps LPUT');
    cpu.memory.set(assemble(' BC 15,1850(12)').bytes, base + 1512);
    cpu.memory.set(print.bytes.subarray(1850), base + 1850);
    return {
        memory: cpu.memory,
        rebuild,
        extended,
        finish(steps, exitPC) {
            const result = readObject({ memory: cpu.memory, steps, done: exitPC === 40 }, v, size, extended ? 200000000 : 5000000);
            if (rebuild)
                verifyImage(result);
            return result;
        },
    };
}
function readObject(cpu, v, listingSize, budget) {
    const map = gla + 3072;
    const log = new TextDecoder()
        .decode(cpu.memory.subarray(listing, Math.min(listing + listingSize, v.getUint32(3400))))
        .trim();
    const count = v.getInt32(map + 47 * 4);
    if (!cpu.done ||
        v.getInt32(map + 24 * 4) ||
        cpu.memory[base + 3000] !== 2 ||
        !log.includes(count + ' STATEMENTS COMPILED'))
        throw new ListingError(cpu.steps >= budget
            ? 'Compiler instruction limit'
            : log.slice(-180) || 'IMP compilation failed', log);
    // LPUT closes the object by writing five padded lengths and a total.
    const sections = Array.from({ length: 5 }, (_, i) => {
        const addr = v.getUint32(base + (i === 4 ? 3116 : 3020 + i * 4));
        const length = v.getUint32(base + 3072 + i * 4);
        if (length > 262144 || addr + length > cpu.memory.length)
            throw Error('Bad section size');
        return cpu.memory.slice(addr, addr + length);
    });
    const links = [];
    const end = v.getUint32(base + 3104);
    const firstLink = v.getUint32(base + 3116) + v.getUint32(base + 3044);
    for (let p = firstLink; p < end; p += 24) {
        if (links.length >= 4096 || cpu.memory[p + 12] > 8)
            throw Error('Bad link record');
        links.push({
            kind: v.getUint32(p),
            extra: v.getUint32(p + 4),
            offset: v.getUint32(p + 8),
            name: String.fromCharCode(...cpu.memory.subarray(p + 13, p + 13 + cpu.memory[p + 12])),
        });
    }
    const main = String.fromCharCode(...cpu.memory.slice(base + 3096, base + 3101));
    const sizes = Array.from({ length: 6 }, (_, i) => v.getUint32(base + 3072 + i * 4));
    return {
        main,
        linkRecords: cpu.memory.slice(firstLink, end),
        sizes,
        sections,
        links,
        steps: cpu.steps,
        count,
        bytes: sections[0],
        log,
    };
}
// IOCP(1) returns the next ISO symbol in R1. IOCP(5) uses the loader's
// existing output routine. Restore the registers saved by the caller.
const read = systemCode('read', ` ST 15,60(11)
 L 2,3412
 SR 1,1
 IC 1,0(2)
 LA 2,1(2)
 ST 2,3412
 LM 7,15,28(11)
 BCR 15,15`).bytes;
const dispatch = systemCode('dispatch', ` LA 2,1
 CR 0,2
 BC 8,1900(12)
 LA 2,3
 CR 0,2
 BC 7,1512(12)
 LA 0,5
 BC 15,1512(12)`).bytes;
export function* run918(program, stream = '') {
    const { cpu, v } = start(program, listing + 4096);
    const input = 3500;
    if (stream.length > 512)
        throw Error('Input too long');
    cpu.memory.set(new TextEncoder().encode(stream), input);
    v.setUint32(3412, input);
    cpu.memory.set(read, base + 1900);
    cpu.memory.set(dispatch, base + 1850);
    for (const link of program.links)
        if (link.name === 'S#IOCP')
            v.setUint32(gla + link.offset + 8, base + 1850);
    let divisions = 0, calls = 0, output = '', cursor = listing;
    while (true) {
        const reads = v.getUint32(3412) - input;
        const end = v.getUint32(3400);
        if (end > listing + 4096 || end < cursor)
            throw Error('Output limit');
        if (end > cursor) {
            output += String.fromCharCode(...cpu.memory.subarray(cursor, end));
            cursor = end;
            calls++;
        }
        const state = { cpu, reads, calls, divisions, output };
        if (cpu.done)
            return state;
        if (cpu.steps >= 100000)
            throw Error('Program instruction limit');
        yield state;
        if (cpu.pc === base + 1900 && reads >= stream.length)
            throw Error('End of input');
        if (cpu.pc === base + 1500)
            throw Error('Unsupported runtime call or output limit');
        if (cpu.pc >= origin && [0x1d, 0x5d].includes(cpu.memory[cpu.pc]))
            divisions++;
        cpu.step();
    }
}
async function digest(bytes) {
    const sha = await crypto.subtle.digest('SHA-256', new Uint8Array(bytes));
    return Array.from(new Uint8Array(sha), (b) => b.toString(16).padStart(2, '0')).join('');
}
// The archived file must bypass editor normalisation, including its trailing bytes.
export async function rebuild918(bytes, progress, printMap = false) {
    await checkCompilerSource(bytes);
    const build = compileBytes(bytes, flatCompiler(), 80000000, 2000000, 1000000, printMap);
    let result = build.next();
    while (!result.done) {
        await progress(result.value.steps, result.value);
        result = build.next();
    }
    const rebuilt = result.value;
    verifyImage(rebuilt);
    return { ...rebuilt, hash: await digest(rebuilt.bytes) };
}
export async function checkCompilerSource(bytes) {
    if ((await digest(bytes)) !== image.object.sourceSha256)
        throw Error('IMP source digest mismatch');
}
function verifyImage(rebuilt) {
    const compiler = image.object;
    if (rebuilt.count !== 9024 ||
        rebuilt.main !== compiler.main ||
        !rebuilt.sizes.every((n, i) => n === compiler.sizes[i]))
        throw Error('Compiler directory mismatch');
    if (rebuilt.links.length !== compiler.links.length ||
        rebuilt.links.some(({ kind, extra, offset, name }, i) => {
            const link = compiler.links[i];
            return (kind !== link.kind || extra !== link.extra || offset !== link.offset || name !== link.name);
        }))
        throw Error('Compiler link records differ');
    for (const [i, section] of rebuilt.sections.entries()) {
        const original = flatCompiler().sections[i];
        if (original.length !== section.length || section.some((b, j) => b !== original[j]))
            throw Error('Compiler section ' + (i + 1) + ' differs');
    }
}
