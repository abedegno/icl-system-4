// Small System/360-compatible instruction interpreter.
// 4 KiB of mapped memory. No privileged operations, interrupts or I/O.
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
    memory = new Uint8Array(4096);
    regs = new Int32Array(16);
    pc = 0;
    steps = 0;
    cc = 0;
    get done() {
        return this.pc === this.stop;
    }
    get letters() {
        return decode(this.memory[output]) + decode(this.memory[output + 1]);
    }
    stop = end;
    constructor(prefix) {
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
    mask = 0;
    storage(at, modifier = 0) {
        const m = this.memory;
        if (at % 2 || at + 6 > m.length || ![0xd2, 0xd4, 0xd5, 0xdc, 0xdd, 0xdf].includes(m[at]))
            throw Error('Unsupported storage instruction');
        const length = (m[at + 1] | (modifier & 255)) + 1;
        const address = (i) => {
            const base = m[i] >> 4;
            return ((base ? this.regs[base] : 0) + (m[i] & 15) * 256 + m[i + 1]) & 0xffffff;
        };
        const x = address(at + 2), y = address(at + 4);
        const op = m[at], r = this.regs;
        if (x + length > m.length || y >= m.length)
            throw Error('Unmapped storage');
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
        if (op !== 0xd2 && op !== 0xdc)
            this.cc = 0;
        for (let i = 0; i < length; i++) {
            const left = m[x + i];
            if (op === 0xd2)
                m[x + i] = m[y + i]; // MVC copies left to right even on overlap.
            else if (op === 0xd4) {
                if ((m[x + i] &= m[y + i]))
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
    result(a, n) {
        this.regs[a] = n;
        this.cc = this.regs[a] !== n ? 3 : n === 0 ? 0 : n < 0 ? 1 : 2;
    }
    step() {
        if (this.done)
            return;
        const m = this.memory, r = this.regs, p = this.pc, code = m[p];
        if (p < 0 || p % 2 || p + (code >= 0x40 ? 4 : 2) > m.length)
            throw Error('Unmapped instruction address');
        const a = m[p + 1] >> 4, b = m[p + 1] & 15;
        let next = p + 2;
        if (code >= 0xc0) {
            this.storage(p);
            next = p + 6;
        }
        else if (code >= 0x40) {
            const base = m[p + 2] >> 4;
            const addr = ((base ? r[base] : 0) + (code < 0x80 && b ? r[b] : 0) + (m[p + 2] & 15) * 256 + m[p + 3]) &
                0xffffff;
            next += 2;
            if ((code === op.IC || code === op.STC) && addr >= m.length)
                throw Error('Unmapped address');
            const view = new DataView(m.buffer), imm = m[p + 1];
            if (code >= 0x91 && code <= 0x95 && addr >= m.length)
                throw Error('Unmapped byte');
            switch (code) {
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
                case 0x4a:
                    this.result(a, r[a] + view.getInt16(addr));
                    break;
                case 0x4b:
                    this.result(a, r[a] - view.getInt16(addr));
                    break;
                case 0x4c:
                    r[a] = Math.imul(r[a], view.getInt16(addr));
                    break;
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
                case 0x87: { // BXLE adds a signed increment without changing the condition code.
                    const limit = r[b | 1];
                    r[a] += r[b];
                    if (r[a] <= limit)
                        next = addr;
                    break;
                }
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
                case 0x95:
                    this.cc = m[addr] === imm ? 0 : m[addr] < imm ? 1 : 2;
                    break;
                case 0x44: // EX, storage instructions
                    this.storage(addr, a ? r[a] : 0);
                    break;
                case 0x47: // BC
                    if (a & (8 >> this.cc))
                        next = addr;
                    break;
                case 0x54: // N
                    r[a] &= new DataView(m.buffer).getInt32(addr);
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
                case 0x8e: {
                    // SRDA
                    if (a % 2)
                        throw Error('Invalid register pair');
                    const pair = (BigInt(r[a]) << 32n) | BigInt(r[a + 1] >>> 0);
                    const shifted = pair >> BigInt(addr & 63);
                    r[a] = Number(shifted >> 32n);
                    r[a + 1] = Number(BigInt.asIntN(32, shifted));
                    this.cc = shifted === 0n ? 0 : shifted < 0n ? 1 : 2;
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
        else if (code === 0x13)
            this.result(a, -r[b]);
        else if (code === 0x14 || code === 0x16) {
            r[a] = code === 0x14 ? r[a] & r[b] : r[a] | r[b];
            this.cc = r[a] ? 1 : 0;
        }
        else if (code === 0x19)
            this.cc = r[a] === r[b] ? 0 : r[a] < r[b] ? 1 : 2;
        else if (code === 0x1c) {
            if (a % 2)
                throw Error('Invalid register pair');
            const product = BigInt(r[a + 1]) * BigInt(r[b]);
            r[a] = Number(product >> 32n);
            r[a + 1] = Number(BigInt.asIntN(32, product));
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
            r[a] = result;
            this.cc = r[a] !== result ? 3 : result === 0 ? 0 : result < 0 ? 1 : 2;
        }
        else if (code === op.DR) {
            if (a % 2 || !r[b])
                throw Error('Invalid register pair or divisor');
            const dividend = (BigInt(r[a]) << 32n) + BigInt(r[a + 1] >>> 0), divisor = BigInt(r[b]);
            const q = dividend / divisor;
            if (BigInt.asIntN(32, q) !== q)
                throw Error('Quotient overflow');
            r[a] = Number(dividend % divisor);
            r[a + 1] = Number(q);
        }
        else
            throw Error('Unsupported RR opcode');
        this.pc = next;
        this.steps++;
    }
}
