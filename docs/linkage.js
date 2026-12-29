import { systemCode } from './system-code.js?v=c07930373879';
import { base, frame, origin } from './imp-object.js?v=2d85f2095a6c';
// Local loader work areas in the process virtual store. Section images are
// staged separately from their destinations so P1 can copy and relocate them.
const records = 0x40000, staging = 0x80000, code = 0x100000, globals = 0x180000;
// Each symbol holds a counted name, a three-word descriptor and the address
// of a deferred module's loaded flag (zero for resident modules). DYNAMIC
// preserves the caller at 2500, including the return link and stack pointer.
// Records are 24 bytes each. Copy sections, add relocation bases, then
// search counted names and install the three words fetched by LM 12,14.
export const loaderSource = `HERE EQU *
 USING HERE,10
 SR 7,7
 L 1,TABLE
NEXT L 2,0(1)
 LTR 2,2
 BC 8,START
 L 3,4(1)
 L 4,8(1)
 LA 5,1
 CR 2,5
 BC 7,PATCH
 L 5,12(1)
COPY MVC 0(1,3),0(4)
 LA 3,1(3)
 LA 4,1(4)
 BCT 5,COPY
 B ADV
PATCH LA 5,13
 CR 2,5
 BC 8,DEFER
 LA 5,12
 CR 2,5
 BC 8,LOOKUP
 LA 5,16
 CR 2,5
 BC 8,TOP
 A 4,0(3)
 ST 4,0(3)
 B ADV
DEFER ST 1,0(3)
 L 4,SYMBOLS
 ST 4,4(3)
 LA 4,DYNAMIC
 ST 4,8(3)
 B ADV
TOP MVC 0(8,3),LIMIT
 B ADV
LOOKUP L 6,SYMBOLS
SCAN CLI 0(6),0
 BC 8,FAIL
 CLC 12(9,1),0(6)
 BC 8,FOUND
 LA 6,28(6)
 B SCAN
FOUND MVC 0(12,3),12(6)
ADV LA 1,24(1)
 B NEXT
FAIL IDL 0,0
START LTR 7,7
 BC 8,MAIN
 MVI 0(7),1
 LA 14,INSTALL
 BCR 15,14
MAIN LM 10,13,INIT
 BCR 15,10
TABLE DC F'${records}'
SYMBOLS DC F'${records + 0x20000}'
LIMIT DC F'1'
 DC F'${records - frame}'
INIT DC F'${code}'
 DC F'${frame}'
 DC F'${base}'
 DC F'${globals}'
DYNAMIC EQU *
 USING DYNAMIC,14
AGAIN CLI 0(13),0
 BC 8,MISSING
 CLC 12(9,12),0(13)
 BC 8,BIND
 LA 13,28(13)
 BC 15,AGAIN
BIND STM 1,15,2500
 L 7,24(13)
 LTR 7,7
 BC 8,INSTALL
 CLI 0(7),0
 BC 7,INSTALL
 LA 1,24(7)
 L 10,SELF
 BC 15,NEXT
INSTALL LM 1,15,2500
 L 12,4(12)
 MVC 0(12,12),12(13)
 LM 12,14,0(12)
 BCR 15,14
MISSING IDL 0,0
SELF DC F'${origin}'`;
export const loader = systemCode('loader', loaderSource);
const childLayout = {
    entry: origin,
    records,
    symbols: records + 0x20000,
    staging,
    code,
    globals,
    limit: base,
};
// Put each resident command and its dependencies in a contiguous region.
// Leave the terminal's own IMP image, MINPERM and connected files in place.
export const commandStart = 0x40000;
export function residentImage(main, entry, ceiling = base, publicText, bootstrap = loader) {
    const modules = [main, ...(main.libraries ?? [])];
    const links = modules.reduce((n, m) => n + m.links.length, 0);
    const records = entry + ((bootstrap.bytes.length + 7) & ~7);
    const symbols = records + 24 * (links + 6 * modules.length + 1);
    const staging = symbols + 32 * (links + 3);
    const size = (a, b) => modules.reduce((n, m) => n + m.sections[a].length + m.sections[b].length, 0);
    const body = size(0, 3), data = size(1, 4);
    const end = (staging + (publicText ? 0 : body) + data + 7) & ~7;
    const code = publicText?.at ?? end;
    const globals = publicText?.globals ?? code + body, limit = globals + data;
    if (publicText ? end > ceiling || data > 65536 - 8192 : limit > ceiling)
        return undefined;
    const memory = new Uint8Array(publicText ? end : limit);
    stageProgram(memory, main, { entry, records, symbols, staging, code, globals, limit }, publicText, bootstrap);
    return memory.slice(entry);
}
export function stageProgram(memory, main, layout = childLayout, publicText, bootstrap = loader) {
    const { entry, records, symbols, staging, code, globals, limit } = layout;
    const v = new DataView(memory.buffer);
    let record = records, symbol = symbols, source = staging, pc = code, gp = globals;
    const check = (ok) => {
        if (!ok)
            throw Error('Invalid or oversized linked object');
    };
    const nameAt = (at, name) => {
        check(/^[A-Z0-9#]{1,8}$/.test(name));
        memory[at] = name.length;
        memory.set(new TextEncoder().encode(name), at + 1);
    };
    function define(name, g, entry, block = base, deferred = 0) {
        check(symbol + 56 <= staging);
        nameAt(symbol, name);
        v.setUint32(symbol + 12, block);
        v.setUint32(symbol + 16, g);
        v.setUint32(symbol + 20, entry);
        v.setUint32(symbol + 24, deferred);
        symbol += 28;
    }
    function emit(kind, to, from, length = 0) {
        check(record + 48 <= symbols);
        v.setUint32(record, kind);
        v.setUint32(record + 4, to);
        v.setUint32(record + 8, from);
        v.setUint32(record + 12, length);
        record += 24;
    }
    function copy(bytes, to) {
        if (!bytes.length)
            return;
        check(source + bytes.length <= (publicText ? memory.length : code));
        memory.set(bytes, source);
        emit(1, to, source, bytes.length);
        source += bytes.length;
    }
    memory.set(bootstrap.bytes, entry);
    const patch = (label, value, offset = 0) => v.setUint32(entry + bootstrap.symbols.get(label) + offset, value);
    patch('TABLE', records);
    patch('SYMBOLS', symbols);
    patch('INIT', code);
    patch('INIT', globals, 12);
    patch('SELF', entry);
    if (layout !== childLayout)
        patch('LIMIT', 0x10000 - frame, 4);
    define('I#PERM', globals, base);
    define('S#IOCP', globals, base + 1512);
    // A module with any static caller must be present before execution.
    // Each remaining module gets its own terminated run of loader records.
    const objects = [main, ...(main.libraries ?? [])];
    const eager = new Set(objects.flatMap((o) => o.links.filter((l) => l.kind === 12).map((l) => l.name)));
    const lazy = (o) => o !== main && !o.links.some((l) => l.kind === 11 && eager.has(l.name));
    for (const object of objects.sort((a, b) => Number(lazy(a)) - Number(lazy(b)))) {
        let deferred = 0;
        if (lazy(object)) {
            record += 24;
            deferred = record;
            record += 24;
        }
        const [body, data, , shared, local] = object.sections;
        check(body.length > 0 &&
            pc + body.length + shared.length <= (publicText ? code + publicText.bytes.length : globals) &&
            gp + data.length + local.length <= limit);
        // A read-shared BASEFILE has no per-login code copy records.
        if (publicText) {
            publicText.bytes.set(body, pc - code);
            publicText.bytes.set(shared, pc - code + body.length);
        }
        else {
            copy(body, pc);
            copy(shared, pc + body.length);
        }
        copy(data, gp);
        copy(local, gp + data.length);
        const areas = [pc + body.length, gp + data.length, pc, gp];
        for (const { kind, offset, name } of object.links) {
            check(Number.isInteger(offset) && offset >= 0);
            if (kind === 11) {
                check(offset < body.length && offset % 2 === 0 && !name.includes('#'));
                define(name, gp, pc + offset, pc, deferred);
                continue;
            }
            check(offset + (kind === 12 || kind === 13 ? 12 : kind === 16 ? 8 : 4) <= data.length);
            if (kind === 12 || kind === 13) {
                emit(kind, gp + offset, 0);
                nameAt(record - 12, name);
            }
            else {
                check(kind === 16 || areas[kind - 18] !== undefined);
                emit(kind, gp + offset, areas[kind - 18] ?? 0);
            }
        }
        pc += body.length + shared.length;
        gp += data.length + local.length;
    }
}
