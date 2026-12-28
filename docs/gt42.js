// AI2LOG72's GT42 service boundary. The local symbols below identify calls,
// not recovered EXEC26 command values. VT11 words come from the guest.
const symbols = ['SETN', 'SET', 'GRADV', 'CHTXT', 'CHPIC', 'VECTORM', 'POINTM'];
const token = (key) => 0x10000 + symbols.indexOf(key);
export class Display42 {
    lines = [];
    store = new Map();
    packet = [];
    x = 512;
    y = 512;
    active = false;
    bind(v, name, address) {
        if (!['GRAPHP', 'DLAST', ...symbols].includes(name))
            return 0xf00000;
        v.setInt32(address, name === 'DLAST' ? 0x3ff0 : name === 'GRAPHP' ? 0x202e : token(name));
        return address;
    }
    clear() {
        this.lines.length = 0;
        this.x = this.y = 512;
    }
    vector(x, y, pen, mode) {
        if (mode === token('POINTM')) {
            this.x = x;
            this.y = y;
            return;
        }
        if (mode !== token('VECTORM'))
            throw Error('Unsupported display mode');
        if (pen)
            this.lines.push([this.x, this.y, this.x + x, this.y + y]);
        this.x += x;
        this.y += y;
    }
    word(value) {
        const p = this.packet;
        p.push(value);
        if (p[0] === token('GRADV')) {
            if (p.length < 4)
                return;
            this.vector(p[2], p[3], 1, token('VECTORM'));
        }
        else {
            const many = p[0] === token('SETN');
            if (!many && p[0] !== token('SET'))
                throw Error('Unsupported GT42 request ' + value);
            if (p.length < 3)
                return;
            const count = many ? p[2] : 1;
            if (count < 1 || count > 8192)
                throw Error('Invalid display block');
            if (p.length < (many ? 3 : 2) + count)
                return;
            for (let i = 0; i < count; i++)
                this.store.set(p[1] + 2 * i, p[(many ? 3 : 2) + i] & 65535);
        }
        p.length = 0;
    }
    get turtle() {
        const outline = [];
        if (this.store.get(0x201a) !== 0x8f5c)
            return outline;
        let x = this.x, y = this.y;
        const delta = (n) => (n & 63) * (n & 64 ? -1 : 1);
        for (let at = 0x201c; at < 0x2024; at += 2) {
            const word = this.store.get(at);
            const dx = delta(word >>> 7), dy = delta(word);
            if (word & 0x4000)
                outline.push([x, y, x + dx, y + dy]);
            x += dx;
            y += dy;
        }
        return outline;
    }
}
// Bridge the IMP mathematical library's long hexadecimal real arguments.
export function fromReal(bits) {
    return Number(BigInt.asUintN(56, bits)) * (bits >> 63n ? -1 : 1) *
        16 ** (Number((bits >> 56n) & 127n) - 78);
}
export function toReal(x) {
    if (!Number.isFinite(x))
        throw Error('Invalid real');
    if (!x)
        return 0n;
    let f = Math.abs(x), e = 64;
    while (f >= 1) {
        f /= 16;
        e++;
    }
    while (f < 1 / 16) {
        f *= 16;
        e--;
    }
    if (e < 0 || e > 127)
        throw Error('Real outside range');
    return (BigInt(e + (x < 0 ? 128 : 0)) << 56n) | BigInt(f * 2 ** 56);
}
