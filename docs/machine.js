// Small System/360-compatible RR and RX instruction interpreter for the demo.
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
        return this.pc === end;
    }
    get letters() {
        return decode(this.memory[output]) + decode(this.memory[output + 1]);
    }
    constructor(prefix) {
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
    step() {
        if (this.done)
            return;
        const m = this.memory, r = this.regs, p = this.pc, code = m[p];
        if (p + (code >= 0x40 ? 4 : 2) > m.length)
            throw Error('Unmapped instruction address');
        const a = m[p + 1] >> 4, b = m[p + 1] & 15;
        let next = p + 2;
        if (code >= 0x40) {
            const base = m[p + 2] >> 4;
            const addr = ((base ? r[base] : 0) + (b ? r[b] : 0) + (m[p + 2] & 15) * 256 + m[p + 3]) & 0xffffff;
            next += 2;
            if ((code === op.IC || code === op.STC) && addr >= m.length)
                throw Error('Unmapped address');
            switch (code) {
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
