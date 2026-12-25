import { origin, base, file, frame, gla } from './imp-object.js?v=68231beb1e59';
import { routines } from './imp-routines.js?v=3fb017fb72ba';
export class ListingError extends Error {
    log;
    constructor(message, log) {
        super(message);
        this.log = log;
    }
}
// IOCP functions used by READ LINE and the compiler diagnostics. Return via
// the link register and restore the same caller registers as IOCP(5).
export function listingCall(cpu, v) {
    const op = cpu.regs[0];
    if (op !== 3 && op !== 15)
        return false;
    const addr = cpu.regs[1] & 0xffffff, at = v.getUint32(3400);
    const data = op === 3 ? [cpu.regs[1]] : cpu.memory.subarray(addr + 1, addr + 1 + cpu.memory[addr]);
    if (at + data.length > v.getUint32(3404))
        throw Error('Compiler listing too long');
    cpu.memory.set(data, at);
    v.setUint32(3400, at + data.length);
    cpu.pc = cpu.regs[15] & 0xffffff;
    for (let i = 7; i <= 14; i++)
        cpu.regs[i] = v.getInt32(cpu.regs[11] + 4 * i);
    return true;
}
export function sourceLines(bytes) {
    const starts = [file + 24];
    for (const [i, b] of bytes.entries())
        if (b === 10)
            starts.push(file + 25 + i);
    return (cursor) => {
        let l = 0, h = starts.length;
        while (l < h) {
            const m = (l + h) >>> 1;
            if (starts[m] < cursor)
                l = m + 1;
            else
                h = m;
        }
        return l;
    };
}
export function snapshot(cpu, v, lineAt) {
    const offset = cpu.pc - origin;
    const routine = offset < 0
        ? 'PERM'
        : (routines
            .slice()
            .reverse()
            .find(([pc]) => pc <= offset)?.[1] ?? 'Main');
    const line = lineAt(v.getUint32(frame + 336));
    return {
        steps: cpu.steps,
        routine,
        line,
        pc: cpu.pc,
        stack: Math.max(0, cpu.regs[11] - frame),
        code: v.getUint32(frame + 176),
        written: v.getUint32(base + 3052),
    };
}
// Layout of the verified IMPS/OPT image. CSS loads LINE=A(P-1) in R15
// immediately before the store at CSS+58. CA is the current output offset.
export function debugInfo(cpu, v, lineAt) {
    const arrays = new Map();
    const slots = new Map();
    const lines = new Map();
    const addresses = new Map();
    let outer = 0;
    function observe() {
        if (cpu.pc === origin + 0x2620 + 58) {
            outer ||= cpu.regs[8];
            const logical = cpu.regs[15];
            if (cpu.regs[8] === outer && logical > 0) {
                const offset = v.getUint32(frame + 176);
                for (const k of addresses.keys())
                    if (k >= offset)
                        addresses.delete(k);
                addresses.set(offset, lines.get(logical) ?? logical);
            }
        }
        if (cpu.pc === base + 1512 && cpu.regs[0] === 15) {
            lines.set(v.getUint32(frame + 128) + 1, lineAt(v.getUint32(frame + 336)));
        }
        // CEND still has the names in scope. STORE TAG encodes level, base
        // register, precision and displacement. Inspect only direct main integers.
        if (cpu.pc === origin + 0x9c80 && v.getUint32(frame + 172) === 2) {
            const ptr = (d) => v.getUint32(frame + d);
            for (let i = 0; i <= Math.min(2047, ptr(100)); i++) {
                const t = ptr(3100) + v.getUint16(ptr(3180) + 2 * i);
                const type = v.getUint16(t), flags = v.getUint16(t + 2) & 0xfff;
                const array = type === 151 && flags === 0x2d1;
                if (!array && (type !== 1 || flags !== 0x290))
                    continue;
                const a = ptr(3132) + v.getUint16(ptr(3164) + 2 * i);
                const name = String.fromCharCode(...cpu.memory.subarray(a + 1, a + 1 + cpu.memory[a]));
                if (name)
                    (array ? arrays : slots).set(name, v.getUint16(t + 8));
            }
        }
    }
    return { observe, slots, addresses, arrays };
}
// Single-dimensional constant byte arrays use a GLA descriptor and a
// shared dope vector (element size, rank, lower and upper bounds).
export function arrayLocations(v, arrays) {
    const result = new Map();
    for (const [name, offset] of arrays) {
        const entry = gla + offset, vector = v.getUint32(entry + 8);
        if (vector + 16 > v.byteLength || v.getUint32(vector) !== 0x10001)
            continue;
        const lo = v.getInt32(vector + 4), hi = v.getInt32(vector + 8);
        const address = v.getUint32(entry + 4);
        if (hi >= lo && address + hi - lo < v.byteLength)
            result.set(name + '(' + lo + ':' + hi + ')', address);
    }
    return result;
}
