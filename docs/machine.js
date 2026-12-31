import { Store } from './store.js?v=eae08d4bb914';
// Small System/360-compatible instruction interpreter.
// 4 KiB by default. No privileged operations, interrupts or I/O.
const op = { LR: 0x18, AR: 0x1a, SR: 0x1b, DR: 0x1d, LA: 0x41, STC: 0x42, IC: 0x43, BCT: 0x46 };
export const input = 0x100, table = 0x120, output = 0x140;
const chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const codes = [...chars].map((_, i) => i < 10 ? 240 + i : i < 19 ? 193 + i - 10 : i < 28 ? 209 + i - 19 : 226 + i - 28);
export const decode = (byte) => chars[codes.indexOf(byte)] ?? '·';
export const hex = (n, width = 2) => (n >>> 0).toString(16).toUpperCase().padStart(width, '0');
const loop = 4;
const source = [
    ['LA', 2, 14, 'Count 14 input bytes'],
    ['IC', 3, input, 'Read one EBCDIC byte', 1],
    ['AR', 4, 3, 'Add the byte to the running sum'],
    ['AR', 5, 4, 'Add the running sum to the total'],
    ['LA', 1, 1, 'Move to the next byte', 1],
    ['BCT', 2, loop, 'Count down and repeat if non-zero'],
    ['AR', 5, 4, 'Add the sum once more for weights 15 to 2'],
    ['LA', 6, 523, 'Load the modulus'],
    ['LR', 9, 5, 'Copy the total into the low word of R8:R9'],
    ['DR', 8, 6, 'Divide by 523. R8 holds the remainder'],
    ['LR', 9, 6, 'Start the complement at 523'],
    ['SR', 9, 8, 'Subtract the remainder'],
    ['SR', 8, 8, 'Clear the high word'],
    ['DR', 8, 6, 'Reduce again so a complement of 523 becomes zero'],
    ['LR', 7, 8, 'Keep the check value in R7'],
    ['LR', 9, 7, 'Prepare the next dividend'],
    ['SR', 8, 8, 'Clear the high word'],
    ['LA', 6, 23, 'Load the alphabet length'],
    ['DR', 8, 6, 'Divide by 23. R8 and R9 now index the alphabet'],
    ['IC', 10, table, 'Look up the remainder first', 8],
    ['STC', 10, output, 'Write the first letter'],
    ['IC', 10, table, 'Look up the quotient', 9],
    ['STC', 10, output + 1, 'Write the second letter'],
];
let end = 0;
export const program = source.map(([name, r, n, note, x = 0]) => {
    const address = end;
    const bytes = op[name] < 0x40 ? [op[name], r * 16 + n] : [op[name], r * 16 + x, n >> 8, n & 255];
    end += bytes.length;
    const operand = name === 'BCT' ? 'LOOP' : x ? n + '(' + x + ',0)' : String(n);
    return { address, bytes, note, name, asm: name.padEnd(4) + r + ',' + operand };
});
export class Machine {
    memory;
    store;
    regs = new Int32Array(16);
    // Keep the raw long hexadecimal floating-point bits, including
    // unnormalised operands used during fixed-to-floating conversion.
    fp = new BigUint64Array(4);
    fpIndex(r) {
        if (r & 1 || r > 6)
            throw Error('Invalid floating-point register');
        return r >> 1;
    }
    floatingOp(opcode, reg, right, short = false) {
        const i = this.fpIndex(reg), low = short ? this.fp[i] & 0xffffffffn : 0n, left = this.fp[i] - low;
        const fraction = (v) => BigInt.asUintN(56, v) * (v >> 63n ? -1n : 1n);
        const characteristic = (v) => Number((v >> 56n) & 127n);
        const x = fraction(left), y = fraction(right);
        const xe = characteristic(left), ye = characteristic(right);
        if (opcode === 12 || opcode === 13) {
            // Keep the exact ratio until the characteristic is normalised.
            // Multiplication yields a long product. Short division preserves
            // the low half of the destination (§6.8.13). Both preserve CC.
            const divide = opcode === 13;
            if (divide && !y)
                return this.divideError('Floating-point division by zero');
            const a = x < 0n ? -x : x, b = y < 0n ? -y : y;
            let numerator = divide ? a << 56n : a * b;
            const denominator = divide ? b : 1n << 56n;
            let exponent = divide ? 64 + xe - ye : xe + ye - 64;
            while (numerator && numerator < denominator << 52n) {
                numerator <<= 4n;
                exponent--;
            }
            while (numerator >= denominator << 56n) {
                numerator >>= 4n;
                exponent++;
            }
            if (!numerator || exponent < 0) {
                this.fp[i] = divide ? low : 0n;
                return;
            }
            if (exponent > 127)
                return this.exponentOverflow();
            const sign = x < 0n !== y < 0n ? 128 : 0;
            this.fp[i] = (BigInt(exponent + sign) << 56n) | (numerator / denominator);
            if (divide && short)
                this.fp[i] = (this.fp[i] & ~0xffffffffn) | low;
            return;
        }
        if (opcode === 9) {
            const a = x << BigInt(4 * xe), b = y << BigInt(4 * ye);
            this.cc = a === b ? 0 : a < b ? 1 : 2;
            return;
        }
        // Usercode §6.8.5. Short addition retains one guard digit during
        // alignment and normalisation. Long addition retains none.
        // An unnormalised zero can supply the exponent for integer conversion.
        let e = Math.max(xe, ye);
        const align = (v, exp) => {
            const n = (v < 0n ? -v : v) >> BigInt(4 * (e - exp));
            const aligned = short ? n & ~0xfffffffn : n;
            return v < 0n ? -aligned : aligned;
        };
        const sum = align(x, xe) + (opcode === 11 ? -1n : 1n) * align(y, ye);
        let mag = sum < 0n ? -sum : sum;
        if (mag >= 1n << 56n) {
            mag >>= 4n;
            e++;
        }
        if (opcode !== 14)
            while (mag && mag < 1n << 52n) {
                mag <<= 4n;
                e--;
            }
        if (e > 127)
            return this.exponentOverflow();
        if (e < 0 || mag === 0n) {
            this.fp[i] = low;
            this.cc = 0;
            return;
        }
        if (short)
            mag = (mag & ~0xffffffffn) | low;
        this.fp[i] = (BigInt(e + (sum < 0n ? 128 : 0)) << 56n) | mag;
        this.cc = sum < 0n ? 1 : 2;
    }
    pc = 0;
    steps = 0;
    cc = 0;
    // Operator reset leaves core and general register contents intact.
    resetForLoad() {
        this.startDevice = undefined;
        this.testDevice = undefined;
        this.store.resetChannels();
        this.pc = this.cc = this.mask = 0;
        this.steps = 0;
    }
    loadProgramCounter(word, limit = this.memory.length) {
        const address = word & 0xffffff;
        if (address % 2 || address + 2 > limit)
            throw Error('Invalid program entry');
        this.pc = address;
        this.cc = (word >>> 28) & 3;
        this.mask = (word >>> 24) & 15;
    }
    get done() {
        return this.pc === this.stop;
    }
    get letters() {
        return decode(this.memory[output]) + decode(this.memory[output + 1]);
    }
    stop = end;
    constructor(prefix, memorySize = 4096) {
        if (!Number.isInteger(memorySize) || memorySize < 4096 || memorySize > 0x1000000)
            throw Error('Invalid memory size');
        this.memory = new Uint8Array(memorySize);
        this.store = new Store(this.memory);
        if (typeof prefix !== 'string') {
            this.memory.set(prefix.bytes);
            this.stop = prefix.codeEnd;
            return;
        }
        if (!/^[A-Z0-9]{14}$/.test(prefix))
            throw Error('Expected 14 uppercase letters or digits');
        for (const row of program)
            this.memory.set(row.bytes, row.address);
        for (const [base, s] of [
            [input, prefix],
            [table, 'ABCDEFGHJKLMNPRSTUVWXYZ'],
        ])
            this.memory.set([...s].map((c) => codes[chars.indexOf(c)]), base);
    }
    multiply(a, operand) {
        const r = this.regs;
        if (a % 2)
            throw Error('Invalid register pair');
        const product = BigInt(r[a + 1]) * BigInt(operand);
        r[a] = Number(product >> 32n);
        r[a + 1] = Number(BigInt.asIntN(32, product));
    }
    exponentOverflow() {
        throw Error('Floating-point overflow');
    }
    divideError(reason) {
        throw Error(reason);
    }
    divide(a, operand) {
        const r = this.regs;
        if (a % 2)
            throw Error('Invalid register pair or divisor');
        if (!operand)
            return this.divideError('Invalid register pair or divisor');
        const dividend = (BigInt(r[a]) << 32n) + BigInt(r[a + 1] >>> 0), divisor = BigInt(operand);
        const q = dividend / divisor;
        if (BigInt.asIntN(32, q) !== q)
            return this.divideError('Quotient overflow');
        r[a] = Number(dividend % divisor);
        r[a + 1] = Number(q);
    }
    mask = 0;
    mapped;
    storage(at, modifier = 0) {
        const m = this.mapped?.bytes ?? this.memory;
        const ins = this.mapped?.instructions ?? m;
        if (at % 2 ||
            at + 6 > m.length ||
            ![0xd1, 0xd2, 0xd4, 0xd5, 0xd6, 0xd7, 0xdc, 0xdd, 0xde, 0xdf, 0xf2, 0xf3].includes(ins[at]))
            throw Error('Unsupported storage instruction');
        const length = (ins[at + 1] | (modifier & 255)) + 1;
        const address = (i) => {
            const base = ins[i] >> 4;
            return ((base ? this.regs[base] : 0) + (ins[i] & 15) * 256 + ins[i + 1]) & 0xffffff;
        };
        const x = address(at + 2), y = address(at + 4);
        const op = ins[at], r = this.regs;
        // §19.2.4.2. CLC and TRT can finish before visiting their last byte.
        // A straddling field must still be resident before the comparison.
        if (this.mapped && (op === 0xd5 || op === 0xdd)) {
            this.mapped.checkSpan(x, length);
            this.mapped.checkSpan(y, op === 0xdd ? 256 : length);
        }
        if (op === 0xf2 || op === 0xf3) {
            const left = ((length - 1) >> 4) + 1, right = ((length - 1) & 15) + 1;
            if (x + left > m.length || y + right > m.length)
                throw Error('Unmapped packed field');
            const digits = m.slice(y, y + right);
            let n = right - 1;
            m[x + left - 1] = (digits[n] << 4) | (digits[n] >> 4);
            if (op === 0xf3) {
                // UNPK swaps the final sign and digit. Earlier digits get zone F.
                for (let i = left - 2; i >= 0; i -= 2) {
                    const pair = n > 0 ? digits[--n] : 0;
                    m[x + i] = 0xf0 | (pair & 15);
                    if (i > 0)
                        m[x + i - 1] = 0xf0 | (pair >> 4);
                }
                return;
            }
            for (let i = left - 2; i >= 0; i--) {
                const lo = n > 0 ? digits[--n] & 15 : 0, hi = n > 0 ? digits[--n] & 15 : 0;
                m[x + i] = (hi << 4) | lo;
            }
            return;
        }
        if (x + length > m.length || y >= m.length)
            throw Error('Unmapped storage');
        if (op === 0xde) {
            // SINTS line number edit. The fill byte is itself a selector.
            // Only support three selectors and a trailing message character.
            if (length !== 4 || y + 2 > m.length || m[x] !== 32 ||
                m[x + 1] !== 32 || m[x + 2] !== 32 || [32, 33, 34].includes(m[x + 3]))
                throw Error('Unsupported ED pattern');
            const fill = m[x], sign = m[y + 1] & 15;
            const digits = [m[y] >> 4, m[y] & 15, m[y + 1] >> 4];
            if (sign < 10 || digits.some(d => d > 9))
                throw Error('Invalid packed decimal');
            const negative = sign === 11 || sign === 13;
            let significant = false;
            for (const [i, digit] of digits.entries()) {
                significant ||= digit !== 0;
                m[x + i] = significant ? 240 + digit : fill;
            }
            if (!negative || !significant)
                m[x + 3] = fill;
            this.cc = !significant ? 0 : negative ? 1 : 2;
            return;
        }
        if (op === 0xdf) {
            // MINPERM edit pattern. Eleven digit selectors followed by a sign field.
            if (length !== 13 ||
                y + 6 > m.length ||
                !m.subarray(x + 1, x + 10).every((v) => v === 32) ||
                m[x + 10] !== 33 ||
                m[x + 11] !== 32)
                throw Error('Unsupported EDMK pattern');
            let significant = false, nonzero = false;
            const negative = (m[y + 5] & 15) === 13;
            for (let i = 0; i < 11; i++) {
                const digit = (m[y + (i >> 1)] >> (i % 2 ? 0 : 4)) & 15;
                if (digit > 9)
                    throw Error('Invalid packed decimal');
                if (digit && !significant)
                    r[1] = (r[1] & 0xff000000) | (x + i + 1);
                nonzero ||= digit !== 0;
                significant ||= nonzero;
                m[x + i + 1] = significant ? 240 + digit : m[x];
                if (i === 9)
                    significant = true;
            }
            if (!negative)
                m[x + 12] = m[x];
            this.cc = !nonzero ? 0 : negative ? 1 : 2;
            return;
        }
        if (op !== 0xdc && op !== 0xdd && y + length > m.length)
            throw Error('Unmapped operand');
        // Bulk moves in the parser overlay switch are disjoint. Keep the
        // byte loop for overlapping MVC, which can propagate a single byte.
        if (op === 0xd2 && Math.abs(x - y) >= length) {
            m.copyWithin(x, y, y + length);
            return;
        }
        if (op !== 0xd1 && op !== 0xd2 && op !== 0xdc)
            this.cc = 0;
        for (let i = 0; i < length; i++) {
            const left = m[x + i];
            if (op === 0xd1)
                m[x + i] = (left & 240) | (m[y + i] & 15);
            else if (op === 0xd2)
                m[x + i] = m[y + i]; // MVC copies left to right even on overlap.
            else if (op === 0xd4) {
                if ((m[x + i] &= m[y + i]))
                    this.cc = 1;
            }
            else if (op === 0xd6) {
                if ((m[x + i] |= m[y + i]))
                    this.cc = 1;
            }
            else if (op === 0xd7) {
                if ((m[x + i] ^= m[y + i]))
                    this.cc = 1;
            }
            else if (op === 0xd5) {
                if (left !== m[y + i]) {
                    this.cc = left < m[y + i] ? 1 : 2;
                    return;
                }
            }
            else {
                if (y + left >= m.length)
                    throw Error('Unmapped translation');
                const translated = m[y + left];
                if (op === 0xdc)
                    m[x + i] = translated;
                else if (translated) {
                    r[1] = (r[1] & 0xff000000) | (x + i);
                    r[2] = (r[2] & ~255) | translated;
                    this.cc = i === length - 1 ? 2 : 1;
                    return;
                }
            }
        }
    }
    // The flat interpreter reports overflow through CC only.
    fixedOverflow() { }
    result(a, n) {
        this.regs[a] = n;
        if (this.regs[a] !== n)
            this.fixedOverflow();
        this.cc = this.regs[a] !== n ? 3 : n === 0 ? 0 : n < 0 ? 1 : 2;
    }
    // Only an attached supervisor harness can initiate peripheral operations.
    testDevice;
    startDevice;
    step() {
        if (this.done)
            return;
        const m = this.mapped?.bytes ?? this.memory, r = this.regs, ins = this.mapped?.instructions ?? m, p = this.pc, code = ins[p];
        if (p < 0 || p % 2 || p + (code >= 0x40 ? 4 : 2) > m.length)
            throw Error('Unmapped instruction address');
        const a = ins[p + 1] >> 4, b = ins[p + 1] & 15;
        let next = p + 2;
        if (code >= 0xc0) {
            this.storage(p);
            next = p + 6;
        }
        else if (code >= 0x40) {
            const base = ins[p + 2] >> 4;
            const addr = ((base ? r[base] : 0) +
                (code < 0x80 && b ? r[b] : 0) +
                (ins[p + 2] & 15) * 256 +
                ins[p + 3]) &
                0xffffff;
            next += 2;
            if ((code === op.IC || code === op.STC) && addr >= m.length)
                throw Error('Unmapped address');
            const view = this.mapped ?? new DataView(this.memory.buffer), imm = ins[p + 1];
            if (code >= 0x91 && code <= 0x97 && addr >= m.length)
                throw Error('Unmapped byte');
            switch (code) {
                case 0x9d: // TDV
                    if (!this.testDevice)
                        throw Error('Test Device requires supervisor I/O');
                    this.cc = this.testDevice(addr & 0xfff);
                    break;
                case 0x9c: // SDV
                    if (!this.startDevice)
                        throw Error('Start Device requires supervisor I/O');
                    this.cc = this.startDevice(addr & 0xfff);
                    break;
                case 0x80:
                    throw Error('IDL reached');
                case 0x40:
                    view.setInt16(addr, r[a]);
                    break;
                case 0x45: // BAL records the instruction length, CC, mask and return address
                    r[a] = 0x80000000 | (this.cc << 28) | (this.mask << 24) | next;
                    next = addr;
                    break;
                case 0x48:
                    r[a] = view.getInt16(addr);
                    break;
                case 0x49: {
                    const n = view.getInt16(addr);
                    this.cc = r[a] === n ? 0 : r[a] < n ? 1 : 2;
                    break;
                }
                case 0x4a:
                    this.result(a, r[a] + view.getInt16(addr));
                    break;
                case 0x4b:
                    this.result(a, r[a] - view.getInt16(addr));
                    break;
                case 0x4c:
                    r[a] = Math.imul(r[a], view.getInt16(addr));
                    break;
                case 0x4f: {
                    const packed = view.getBigUint64(addr).toString(16);
                    if (!/^[0-9]*[a-f]$/.test(packed))
                        throw Error('Invalid packed decimal');
                    const n = Number(packed.slice(0, -1)) * (/[bd]$/.test(packed) ? -1 : 1);
                    if ((n | 0) !== n)
                        throw Error('Conversion overflow');
                    r[a] = n;
                    break;
                }
                case 0x4e: {
                    const digits = Math.abs(r[a]).toString().padStart(15, '0');
                    view.setBigUint64(addr, BigInt('0x' + digits + (r[a] < 0 ? 'd' : 'c')));
                    break;
                }
                case 0x50:
                    view.setInt32(addr, r[a]);
                    break;
                case 0x58:
                    r[a] = view.getInt32(addr);
                    break;
                case 0x55: {
                    const lhs = r[a] >>> 0, rhs = view.getInt32(addr) >>> 0;
                    this.cc = lhs === rhs ? 0 : lhs < rhs ? 1 : 2;
                    break;
                }
                case 0x59: {
                    const n = view.getInt32(addr);
                    this.cc = r[a] === n ? 0 : r[a] < n ? 1 : 2;
                    break;
                }
                case 0x5a:
                    this.result(a, r[a] + view.getInt32(addr));
                    break;
                case 0x5b:
                    this.result(a, r[a] - view.getInt32(addr));
                    break;
                case 0x5c:
                    this.multiply(a, view.getInt32(addr));
                    break;
                case 0x5d:
                    this.divide(a, view.getInt32(addr));
                    break;
                case 0x87: {
                    // BXLE adds a signed increment without changing the condition code.
                    const limit = r[b | 1];
                    r[a] += r[b];
                    if (r[a] <= limit)
                        next = addr;
                    break;
                }
                case 0x8a:
                    this.result(a, r[a] >> Math.min(31, addr & 63));
                    break;
                case 0x88:
                    r[a] = (addr & 63) >= 32 ? 0 : r[a] >>> (addr & 63);
                    break;
                case 0x89:
                    r[a] = (addr & 63) >= 32 ? 0 : r[a] << (addr & 63);
                    break;
                case 0x91: {
                    const bits = m[addr] & imm;
                    this.cc = bits === 0 ? 0 : bits === imm ? 3 : 1;
                    break;
                }
                case 0x92:
                    m[addr] = imm;
                    break;
                case 0x94:
                    this.cc = (m[addr] &= imm) ? 1 : 0;
                    break;
                case 0x96:
                case 0x97:
                    m[addr] = code === 0x96 ? m[addr] | imm : m[addr] ^ imm;
                    this.cc = m[addr] ? 1 : 0;
                    break;
                case 0x95:
                    this.cc = m[addr] === imm ? 0 : m[addr] < imm ? 1 : 2;
                    break;
                case 0x44: {
                    // EX. The IMP grammar contains BR 3, BC and CLC.
                    if (addr % 2 || addr + 2 > m.length)
                        throw Error('Invalid EX address');
                    const modifier = a ? r[a] & 255 : 0;
                    const field = ins[addr + 1] | modifier, reg = field & 15;
                    if (ins[addr] === 7) {
                        if (reg && (field >> 4) & (8 >> this.cc))
                            next = r[reg] & 0xffffff;
                    }
                    else if (ins[addr] === 0x47) {
                        const db = (ins[addr + 2] << 8) | ins[addr + 3], base = db >> 12;
                        if ((field >> 4) & (8 >> this.cc))
                            next = ((reg ? r[reg] : 0) + (base ? r[base] : 0) + (db & 4095)) & 0xffffff;
                    }
                    else
                        this.storage(addr, modifier);
                    break;
                }
                case 0x47: // BC
                    if (a & (8 >> this.cc))
                        next = addr;
                    break;
                case 0x70: // STE
                case 0x79: // CE
                case 0x7d: // DE
                case 0x7c: // ME. §6.8.12 produces a long product from two short operands.
                case 0x7a: // AE
                case 0x7b: // SE
                case 0x78: { // LE. Usercode §§6.8.11, 6.8.14-15 preserve the low half.
                    const i = this.fpIndex(a);
                    if (addr & 3)
                        throw Error('Unaligned short floating operand');
                    if (code === 0x70)
                        view.setInt32(addr, Number(this.fp[i] >> 32n));
                    else {
                        const high = BigInt(view.getInt32(addr) >>> 0) << 32n;
                        if (code === 0x78)
                            this.fp[i] = high | (this.fp[i] & 0xffffffffn);
                        else
                            this.floatingOp(code & 15, a, high, true);
                    }
                    break;
                }
                case 0x60: // STD
                    view.setBigUint64(addr, this.fp[this.fpIndex(a)]);
                    break;
                case 0x68: // LD
                    this.fp[this.fpIndex(a)] = view.getBigUint64(addr);
                    break;
                case 0x69: // CD
                case 0x6a: // AD
                case 0x6b: // SD
                case 0x6c: // MD
                case 0x6d: // DD
                case 0x6e: // AW
                    this.floatingOp(code & 15, a, view.getBigUint64(addr));
                    break;
                case 0x57:
                    r[a] ^= view.getInt32(addr);
                    this.cc = r[a] ? 1 : 0;
                    break;
                case 0x56: // O
                    r[a] |= view.getInt32(addr);
                    this.cc = r[a] ? 1 : 0;
                    break;
                case 0x54: // N
                    r[a] &= view.getInt32(addr);
                    this.cc = r[a] ? 1 : 0;
                    break;
                case 0x90:
                case 0x98: {
                    // LM. Compute the address before overwriting the base.
                    const count = ((b - a) & 15) + 1;
                    if (addr + 4 * count > m.length)
                        throw Error('Unmapped load');
                    for (let i = 0; i < count; i++) {
                        const reg = (a + i) & 15;
                        if (code === 0x90)
                            view.setInt32(addr + 4 * i, r[reg]);
                        else
                            r[reg] = view.getInt32(addr + 4 * i);
                    }
                    break;
                }
                case 0x8e: // SRDA
                case 0x8f: {
                    // SLDA, Usercode manual p. 6-37
                    if (a % 2)
                        throw Error('Invalid register pair');
                    const pair = (BigInt(r[a]) << 32n) | BigInt(r[a + 1] >>> 0);
                    const count = BigInt(addr & 63);
                    const full = code === 0x8e ? pair >> count : pair << count;
                    // Keep the sign and shift only the 63 integer bits.
                    const shifted = (pair < 0n ? -(1n << 63n) : 0n) | BigInt.asUintN(63, full);
                    r[a] = Number(shifted >> 32n);
                    r[a + 1] = Number(BigInt.asIntN(32, shifted));
                    if (shifted !== full)
                        this.fixedOverflow();
                    this.cc = shifted !== full ? 3 : shifted === 0n ? 0 : shifted < 0n ? 1 : 2;
                    break;
                }
                case op.LA:
                    r[a] = addr;
                    break;
                case op.IC:
                    r[a] = (r[a] & ~255) | m[addr];
                    break;
                case op.STC:
                    m[addr] = r[a] & 255;
                    break;
                case op.BCT:
                    if (--r[a] !== 0)
                        next = addr;
                    break;
                default:
                    throw Error('Unsupported RX opcode');
            }
        }
        else if (code === 0x10)
            this.result(a, Math.abs(r[b]));
        else if ((code >= 0x20 && code <= 0x23) || (code >= 0x30 && code <= 0x33) ||
            code === 0x28 || code === 0x38) {
            // Load, positive, negative, test and complement (§6.8). Short loads
            // preserve the destination's low word. A zero fraction gives CC 0
            // even when the sign or the characteristic is nonzero.
            const i = this.fpIndex(a);
            const short = code >= 0x30;
            const sign = 1n << 63n;
            let value = this.fp[this.fpIndex(b)];
            if (short)
                value &= ~0xffffffffn;
            switch (code & 15) {
                case 0:
                    value &= ~sign;
                    break;
                case 1:
                    value |= sign;
                    break;
                case 3:
                    value ^= sign;
                    break;
            }
            if (!(code & 8))
                this.cc = !(value & 0x00ffffffffffffffn) ? 0 : value & sign ? 1 : 2;
            this.fp[i] = short ? value | (this.fp[i] & 0xffffffffn) : value;
        }
        else if (code >= 0x39 && code <= 0x3d) // CER, AER, SER, MER, DER
            this.floatingOp(code & 15, a, this.fp[this.fpIndex(b)] & ~0xffffffffn, true);
        else if (code >= 0x29 && code <= 0x2d)
            this.floatingOp(code & 15, a, this.fp[this.fpIndex(b)]);
        else if (code === 0x1e) {
            const sum = (r[a] >>> 0) + (r[b] >>> 0);
            r[a] = sum;
            this.cc = (sum > 0xffffffff ? 2 : 0) + (r[a] ? 1 : 0);
        }
        else if (code === 0x1f) {
            const diff = (r[a] >>> 0) - (r[b] >>> 0);
            r[a] = diff;
            this.cc = (diff >= 0 ? 2 : 0) + (r[a] ? 1 : 0);
        }
        else if (code === 0x11)
            this.result(a, -Math.abs(r[b]));
        else if (code === 0x13)
            this.result(a, -r[b]);
        else if (code === 0x14 || code === 0x16 || code === 0x17) {
            r[a] = code === 0x14 ? r[a] & r[b] : code === 0x16 ? r[a] | r[b] : r[a] ^ r[b];
            this.cc = r[a] ? 1 : 0;
        }
        else if (code === 0x19)
            this.cc = r[a] === r[b] ? 0 : r[a] < r[b] ? 1 : 2;
        else if (code === 0x1c) {
            this.multiply(a, r[b]);
        }
        else if (code === 4) {
            // SPM
            this.cc = (r[a] >>> 28) & 3;
            this.mask = (r[a] >>> 24) & 15;
        }
        else if (code === 5) {
            // BALR
            const target = r[b] & 0xffffff;
            r[a] = 0x40000000 | (this.cc << 28) | (this.mask << 24) | next;
            if (b)
                next = target;
        }
        else if (code === 6) {
            // BCTR
            const target = r[b] & 0xffffff;
            if (--r[a] !== 0 && b)
                next = target;
        }
        else if (code === 7) {
            // BCR
            if (b && a & (8 >> this.cc))
                next = r[b] & 0xffffff;
        }
        else if (code === 0x12) {
            // LTR
            r[a] = r[b];
            this.cc = r[a] === 0 ? 0 : r[a] < 0 ? 1 : 2;
        }
        else if (code === op.LR)
            r[a] = r[b];
        else if (code === op.AR || code === op.SR) {
            const result = r[a] + (code === op.AR ? r[b] : -r[b]);
            this.result(a, result);
        }
        else if (code === op.DR) {
            this.divide(a, r[b]);
        }
        else
            throw Error('Unsupported RR opcode');
        this.pc = next;
        this.steps++;
    }
}
