const formats = {
    0: {
        SSK: 0x08,
        ISK: 0x09,
        LPR: 0x10,
        LTDR: 0x22,
        LCDR: 0x23,
        LDR: 0x28,
        CER: 0x39,
        AER: 0x3a,
        SER: 0x3b,
        MER: 0x3c,
        LPER: 0x30,
        DER: 0x3d,
        CDR: 0x29,
        ADR: 0x2a,
        SDR: 0x2b,
        MDR: 0x2c,
        DDR: 0x2d,
        ALR: 0x1e,
        SLR: 0x1f,
        LNR: 17,
        LCR: 19,
        NR: 20,
        OR: 22,
        CR: 25,
        MR: 28,
        BALR: 5,
        BCTR: 6,
        BCR: 7,
        LTR: 0x12,
        LR: 0x18,
        AR: 0x1a,
        SR: 0x1b,
        DR: 0x1d,
    },
    1: { SVC: 0x0a, SPM: 4, BR: 0xf0 },
    2: { SRA: 0x8a, SRL: 0x88, SLL: 0x89, SRDA: 0x8e, SLDA: 0x8f },
    3: { BXLE: 0x87, STM: 0x90, LM: 0x98 },
    4: {
        O: 0x56,
        X: 0x57,
        M: 0x5c,
        D: 0x5d,
        STE: 0x70,
        LE: 0x78,
        CE: 0x79,
        AE: 0x7a,
        SE: 0x7b,
        ME: 0x7c,
        DE: 0x7d,
        STD: 0x60,
        LD: 0x68,
        CD: 0x69,
        AD: 0x6a,
        SD: 0x6b,
        MD: 0x6c,
        DD: 0x6d,
        AW: 0x6e,
        STH: 0x40,
        BAL: 0x45,
        CH: 0x49,
        AH: 0x4a,
        LH: 0x48,
        SH: 0x4b,
        MH: 0x4c,
        CVB: 0x4f,
        CVD: 0x4e,
        ST: 0x50,
        L: 0x58,
        C: 0x59,
        A: 0x5a,
        S: 0x5b,
        LA: 0x41,
        STC: 0x42,
        IC: 0x43,
        EX: 0x44,
        BCT: 0x46,
        BC: 0x47,
        N: 0x54,
        CL: 0x55,
    },
    5: { BNE: 7, BNL: 11, BO: 1, B: 15, BZ: 8, BH: 2, BL: 4, BE: 8, BM: 4, BNH: 13 },
    6: {
        PC: 0x82,
        SDV: 0x9c,
        TDV: 0x9d,
        IDL: 0x80,
        NI: 0x94,
        TM: 0x91,
        MVI: 0x92,
        CLI: 0x95,
        OI: 0x96,
        XI: 0x97,
    },
    7: { PACK: 0xf2, UNPK: 0xf3 },
    8: {
        LSP: 0xd8,
        SSP: 0xd0,
        MVN: 0xd1,
        MVC: 0xd2,
        OC: 0xd6,
        XC: 0xd7,
        NC: 0xd4,
        TR: 0xdc,
        TRT: 0xdd,
        ED: 0xde,
        EDMK: 0xdf,
        CLC: 0xd5,
    },
    17: { EQU: 0 },
};
const defaults = new Map();
for (const [format, entries] of Object.entries(formats))
    for (const [name, code] of Object.entries(entries))
        defaults.set(name, { code, format: Number(format) });
// Import the supported rows directly from the surviving IMP source.
export function emasOperations(imp) {
    function array(name) {
        const entries = imp
            .split(name + '(0:255)=%C')[1]
            ?.split('%CONST')[0]
            .trim()
            .split(',')
            .map((x) => x.trim());
        if (entries?.length !== 256)
            throw Error('Missing or invalid ' + name);
        return entries;
    }
    const names = array('OPS'), codes = array('CODE'), types = array('TYPE');
    const result = new Map();
    for (const [name, expected] of defaults) {
        const i = names.indexOf("M'" + name + "'");
        const code = Number(codes[i]?.replace(/^X'([0-9A-F]+)'$/, '0x$1')), format = Number(types[i]);
        if (code !== expected.code || format !== expected.format)
            throw Error('EMAS table mismatch for ' + name);
        result.set(name, { code, format });
    }
    return result;
}
function range(n, max) {
    if (!Number.isInteger(n) || n < 0 || n > max)
        throw Error('Out of range ' + n);
    return n;
}
export function assemble(source, operations = defaults, imageLimit = 4096) {
    const symbols = new Map(), literals = new Map();
    const bases = new Map();
    const data = [];
    let ended = false, origin = 0;
    const absolute = new Set();
    const commands = [];
    const noOps = [];
    function align(n) {
        pc = Math.ceil(pc / n) * n;
    }
    function pool() {
        if ([...literals.values()].includes(-1))
            align(8);
        for (const [key, pos] of literals) {
            if (pos !== -1)
                continue;
            const size = key[1] === 'X' ? (key.length - 4) / 2 : key[1] === 'D' ? 8 : key[1] === 'F' ? 4 : 2;
            align(size);
            literals.set(key, pc);
            data.push({ at: pc, line: 0, size, count: 1, type: key[1], body: key.slice(3, -1) });
            pc += size;
        }
    }
    const rows = [];
    let pc = 0;
    // Offsets are relative to START. Only emitted addresses include the origin.
    function expression(expr, at) {
        if (!/^(?:[A-Z][A-Z0-9]*|\*|\d+|X'[A-F0-9]+')(?:[+-](?:[A-Z][A-Z0-9]*|\*|\d+))*$/.test(expr))
            throw Error('Invalid expression ' + expr);
        let n = 0, relative = 0, sign = 1;
        for (const t of expr.split(/([+-])/)) {
            if (t === '+' || t === '-') {
                sign = t === '+' ? 1 : -1;
                continue;
            }
            const v = t === '*'
                ? at
                : /^\d+$/.test(t)
                    ? Number(t)
                    : t.startsWith("X'")
                        ? parseInt(t.slice(2, -1), 16)
                        : symbols.get(t);
            if (v === undefined)
                throw Error('Unknown symbol ' + t);
            if (t === '*' || (symbols.has(t) && !absolute.has(t)))
                relative += sign;
            n += sign * v;
        }
        return { n, relative };
    }
    function value(expr, at) {
        return expression(expr, at).n;
    }
    function relocated(expr, at) {
        const { n, relative } = expression(expr, at);
        return n + relative * origin;
    }
    function onLine(line, fn) {
        try {
            fn();
        }
        catch (e) {
            throw Error('Line ' + line + ' ' + String(e));
        }
    }
    source.split(/\r?\n/).forEach((raw, i) => onLine(i + 1, () => {
        if (!raw.trim() || raw.startsWith('*'))
            return;
        const [label, name, operand] = raw.toUpperCase().split(/\s+/);
        if (ended)
            throw Error('Statement after END');
        if (symbols.has(label))
            throw Error('Duplicate symbol ' + label);
        if (name === 'TITLE' || name === 'EJECT')
            return;
        if (name === 'START' && !pc) {
            if (operand)
                origin = range(value(operand, pc), 0xffffff);
            if (label)
                symbols.set(label, pc);
            return;
        }
        if (name === 'CCW') {
            align(8);
            if (label)
                symbols.set(label, pc);
            const args = operand.split(',');
            if (args.length !== 4)
                throw Error('Expected four CCW fields');
            commands.push({ at: pc, line: i + 1, args });
            pc += 8;
            return;
        }
        if (name === 'CNOP') {
            if (operand !== '0,8')
                throw Error('Expected CNOP 0,8');
            align(2);
            while (pc % 8) {
                noOps.push(pc);
                pc += 2;
            }
            return;
        }
        if (name === 'END') {
            if (label)
                symbols.set(label, pc);
            ended = true;
            return;
        }
        if (name === 'ORG') {
            const target = value(operand, pc);
            if (target < pc)
                throw Error('Overlapping ORG');
            pc = target;
            return;
        }
        if (name === 'LTORG') {
            pool();
            return;
        }
        if (name === 'USING') {
            const [base, r] = operand.split(',');
            bases.set(range(value(r, pc), 15), base === '*' ? String(pc) : base);
            return;
        }
        if (name === 'DROP') {
            if (!bases.delete(value(operand, pc)))
                throw Error('Inactive base');
            return;
        }
        if (name === 'DC' || name === 'DS') {
            const m = /^(\d*)([FDHBCXA])(?:'([^']+)'|\(([^()]+)\))?$/.exec(operand);
            if (!m)
                throw Error('Invalid storage ' + operand);
            const [, repeat, type, quoted, expr] = m;
            const count = repeat ? Number(repeat) : 1;
            const body = expr ?? quoted;
            if (name === 'DC' ? (type === 'A' ? !expr : !quoted) : body !== undefined)
                throw Error('Invalid storage');
            const unit = type === 'D' ? 8 : type === 'F' || type === 'A' ? 4 : type === 'H' ? 2 : 1;
            align(unit);
            if (label)
                symbols.set(label, pc);
            const size = type === 'X' && body ? body.length / 2 : unit;
            if (name === 'DC')
                data.push({ at: pc, line: i + 1, size, count, type, body });
            pc += size * count;
            return;
        }
        const op = operations.get(name);
        if (!op || !operand || (label && !/^[A-Z][A-Z0-9]*$/.test(label)))
            throw Error('Unsupported statement ' + raw);
        if (op.format !== 17)
            align(2);
        if (label)
            symbols.set(label, op.format === 17 ? value(operand, pc) : pc);
        if (op.format === 17) {
            if (!label)
                throw Error('EQU requires a name');
            if (!expression(operand, pc).relative)
                absolute.add(label);
            return;
        }
        const args = operand.split(/,(?![^()]*\))/);
        if (op.format === 6 && args.length === 1)
            args.push('0');
        for (const arg of args)
            if (/^=(?:[FH]'-?\d+'|X'[0-9A-F]{8}'|D'1\.0')$/.test(arg) && !literals.has(arg))
                literals.set(arg, -1);
        rows.push({ bases: new Map(bases), pc, line: i + 1, op, args });
        pc += op.format <= 1 ? 2 : op.format === 7 || op.format === 8 ? 6 : 4;
    }));
    const codeEnd = pc;
    pool();
    const bytes = new Uint8Array(range(pc, imageLimit));
    const view = new DataView(bytes.buffer);
    for (const at of noOps)
        bytes[at] = 7;
    for (const { at, line, args: [op, to, flags, len], } of commands)
        onLine(line, () => {
            view.setUint32(at, (range(value(op, at), 255) << 24) | range(relocated(to, at), 0xffffff));
            view.setUint32(at + 4, (range(value(flags, at), 255) << 24) | range(value(len, at), 65535));
        });
    for (const { at, line, size, count, type, body } of data)
        onLine(line, () => {
            for (let j = 0; j < count; j++) {
                const pos = at + j * size;
                if (type === 'A')
                    view.setInt32(pos, relocated(body, pos));
                else if (type === 'X') {
                    if (!/^([0-9A-F]{2})+$/.test(body))
                        throw Error('Invalid hex');
                    for (let k = 0; k < size; k++)
                        bytes[pos + k] = parseInt(body.slice(k * 2, k * 2 + 2), 16);
                }
                else if (type === 'D') {
                    // Exact hexadecimal floating point constants used by MINPERM.
                    const words = {
                        '0': 0,
                        '0.5': 0x40800000,
                        '1': 0x41100000,
                        '1.0': 0x41100000,
                        '2': 0x41200000,
                    };
                    if (!(body in words))
                        throw Error('Unsupported double');
                    view.setUint32(pos, words[body]);
                }
                else if (type === 'H' || type === 'F') {
                    const n = Number(body), limit = 2 ** (8 * size - 1);
                    range(n + limit, 2 * limit - 1);
                    if (size === 2)
                        view.setInt16(pos, n);
                    else
                        view.setInt32(pos, n);
                }
                else
                    throw Error('Unsupported constant');
            }
        });
    for (const { pc: at, bases: active, line, op: { code, format }, args, } of rows)
        onLine(line, () => {
            const reg = (s) => range(value(s, at), 15);
            const [a, b, c] = args;
            if (args.length !== (format === 1 || format === 5 ? 1 : format === 3 ? 3 : 2))
                throw Error('Wrong operand count');
            function address(s, kind) {
                const match = /^([^()]+)(?:\(([^(),]+)(?:,([^(),]+))?\))?$/.exec(s);
                if (!match)
                    throw Error('Invalid address ' + s);
                const [, term, x, y] = match;
                const target = literals.get(term) ?? value(term, at);
                if ((kind === 'DB' && y) || (kind === 'DLB' && !x))
                    throw Error('Invalid address ' + s);
                const explicit = y ?? (kind === 'DB' ? x : undefined);
                let base = explicit ? reg(explicit) : 0, d = target;
                if (!explicit && active.size && (literals.has(term) || expression(term, at).relative)) {
                    d = 4096;
                    for (const [r, symbol] of active) {
                        const delta = target - value(symbol, at);
                        if (delta >= 0 && delta < d) {
                            base = r;
                            d = delta;
                        }
                    }
                }
                range(d, 4095);
                const field = kind === 'DLB'
                    ? Math.max(0, range(value(x, at), 256) - 1)
                    : kind === 'RX' && x
                        ? reg(x)
                        : 0;
                return { field, db: [(base << 4) | (d >> 8), d & 255] };
            }
            const emit = (...data) => bytes.set(data, at);
            switch (format) {
                case 0:
                    return emit(code, (reg(a) << 4) | reg(b));
                case 1:
                    if (code === 0x0a)
                        return emit(code, range(value(a, at), 255));
                    return code === 4 ? emit(code, reg(a) << 4) : emit(7, code | reg(a));
                case 2:
                    return emit(code, reg(a) << 4, ...address(b, 'DB').db);
                case 3:
                    return emit(code, (reg(a) << 4) | reg(b), ...address(c, 'DB').db);
                case 4:
                case 5: {
                    const branch = format === 5;
                    const { field, db } = address(branch ? a : b, 'RX');
                    return emit(branch ? 0x47 : code, ((branch ? code : reg(a)) << 4) | field, ...db);
                }
                case 6: {
                    const imm = /^X'([0-9A-F]{2})'$/.exec(b);
                    return emit(code, imm ? parseInt(imm[1], 16) : range(value(b, at), 255), ...address(a, 'DB').db);
                }
                case 7: {
                    const x = address(a, 'DLB'), y = address(b, 'DLB');
                    return emit(code, (range(x.field, 15) << 4) | range(y.field, 15), ...x.db, ...y.db);
                }
                case 8: {
                    const { field, db } = address(a, 'DLB');
                    return emit(code, field, ...db, ...address(b, 'DB').db);
                }
                default:
                    throw Error('Unsupported format');
            }
        });
    return { bytes, origin, codeEnd, symbols, literals, instructions: rows.map((r) => r.pc) };
}
// Reverse the assembler's machine formats for the instruction trace.
export function mnemonic(code) {
    for (const [name, op] of defaults)
        if (op.code === code && op.format !== 5 && op.format !== 17 && name !== 'BR')
            return name;
    return '?';
}
