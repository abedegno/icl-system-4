// PS 4.10.70 §§3.2–3.5, 6.4, 6.6 and Appendix D.2.10–11.
// Physical byte addresses. Key bytes are in the format returned by ISK.
export class AddressError extends Error {
}
export class ParityError extends Error {
    source;
    address;
    constructor(source, address) {
        super(source + ' parity at ' + address.toString(16));
        this.source = source;
        this.address = address;
    }
}
export const check = { program: 0x20, protection: 0x10, data: 8, control: 4 };
export const channelFlag = (channel) => 4 << channel;
export class Store {
    bytes;
    reservedEnd;
    keys;
    // Parity is represented by the syndrome (injected bad bytes), independent
    // of data. Normal deposits supply correct parity, even on a same-value write.
    bad;
    view;
    routes = new Map();
    pending = [];
    completed = [];
    flags = 0;
    cycles = 0;
    overlaps = 0;
    stalls = 0;
    constructor(bytes, reservedEnd = 1024) {
        this.bytes = bytes;
        this.reservedEnd = reservedEnd;
        this.keys = new Uint8Array(Math.ceil(bytes.length / 512) * 2);
        this.bad = new Uint8Array(Math.ceil(bytes.length / 4));
        this.view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
    }
    resetChannels() {
        this.pending.length = this.completed.length = 0;
        this.flags = this.cycles = this.overlaps = this.stalls = 0;
    }
    // Each block is interleaved between even and odd words. Address bit
    // 29 selects odd-only maintenance. Normal SSK reaches both halves.
    storageKey(address, group = false, value) {
        const at = address & 0xffffff, first = (at >>> 9) * 2, end = first + (group ? 16 : 2);
        if (end > this.keys.length ||
            at >= this.bytes.length ||
            (value !== undefined && at >= 96 && at < this.reservedEnd))
            throw new AddressError('Invalid reservation area');
        let result = 0;
        for (let i = first + ((at >>> 2) & 1); i < end; i++) {
            if (at & 4 && !(i & 1))
                continue;
            if (value !== undefined)
                this.keys[i] = value & 0xfc;
            result |= this.keys[i];
        }
        return result;
    }
    injectParity(at) {
        if (!Number.isInteger(at) || at < 0 || at >= this.bytes.length)
            throw RangeError('Parity address');
        this.bad[at >>> 2] |= 1 << (at & 3);
    }
    index(at) {
        return ((at >>> 9) << 1) | ((at >>> 2) & 1);
    }
    read(at) {
        if (this.pending.length)
            this.cpuCycle(at);
        this.keys[this.index(at)] |= 4;
        const errors = this.bad[at >>> 2];
        if (errors)
            throw new ParityError('main', (at & ~3) + 31 - Math.clz32(errors & -errors));
    }
    allow(at, key, channel = false) {
        const tag = this.keys[this.index(at)] >>> 4;
        if (at < this.reservedEnd && (channel || at >= 96))
            return false;
        return !key || !tag || tag === key;
    }
    prepare(at, key) {
        if (this.pending.length)
            this.cpuCycle(at);
        if (!this.allow(at, key))
            throw new AddressError('Store protection');
    }
    deposit(at, byte) {
        this.keys[this.index(at)] |= 8;
        this.bad[at >>> 2] &= ~(1 << (at & 3));
        this.bytes[at] = byte;
    }
    // Direct, disjoint MVC in P2 is the bulk of a page transfer. Preflight
    // every physical word before committing the single non-overlapping copy.
    move(to, from, n, key) {
        if (from + n > this.bytes.length || to + n > this.bytes.length)
            throw new AddressError('Move outside store');
        for (let p = from; p < from + n; p = (p | 3) + 1)
            this.read(p);
        for (let p = to; p < to + n; p = (p | 3) + 1)
            this.prepare(p, key);
        this.bytes.copyWithin(to, from, from + n);
        for (let p = to; p < to + n; p = (p | 3) + 1)
            this.keys[this.index(p)] |= 8;
        for (let p = to; p < to + n; p++)
            this.bad[p >>> 2] &= ~(1 << (p & 3));
    }
    // Hardware control words bypass ordinary data-transfer protection.
    putWord(at, word) {
        this.view.setUint32(at, word);
        this.bad[at >>> 2] = 0;
        this.keys[this.index(at)] |= 8;
    }
    controlWord(at) {
        this.keys[this.index(at)] |= 4;
        return this.bad[at >>> 2] ? undefined : this.view.getUint32(at);
    }
    status(selector, next, error, residual) {
        this.putWord(88, (selector << 24) | (next & 0xffffff));
        this.putWord(92, 0x48010000 | (error << 16) | (residual & 65535));
    }
    // Lower ranks have priority. Wiring is configurable independently of
    // channel number. The reconstructed device defaults to a single accessway.
    route(selector, route) {
        if (!Number.isInteger(selector) ||
            selector < 0 ||
            selector > 4095 ||
            route.accessway > 5 ||
            Object.values(route).some((n) => !Number.isInteger(n) || n < 0))
            throw RangeError('Channel route');
        this.routes.set(selector, { ...route });
    }
    compare(a, b) {
        const x = this.routes.get(a.selector), y = this.routes.get(b.selector);
        return ((x?.accessway ?? 0) - (y?.accessway ?? 0) ||
            (x?.rank ?? 0) - (y?.rank ?? 0) ||
            (x?.trunk ?? 0) - (y?.trunk ?? 0) ||
            (x?.device ?? 0) - (y?.device ?? 0));
    }
    issue(request, interrupt = true) {
        const { selector, address, key = 0 } = request;
        if (!Number.isInteger(selector) ||
            selector < 0 ||
            selector > 4095 ||
            !Number.isInteger(key) ||
            key < 0 ||
            key > 15 ||
            !Number.isInteger(address) ||
            address < 0 ||
            !request.data.length ||
            request.data.length > 65536)
            throw RangeError('Channel request');
        const op = { ...request, count: 0, error: 0, done: false, interrupt };
        const i = this.pending.findIndex((other) => this.compare(op, other) < 0);
        this.pending.splice(i < 0 ? this.pending.length : i, 0, op);
        return op;
    }
    word(op) {
        const end = Math.min(op.data.length, op.count + 4 - ((op.address + op.count) & 3));
        for (; op.count < end; op.count++) {
            const at = op.address + op.count;
            if (at >= this.bytes.length) {
                op.error |= check.program;
                break;
            }
            if (op.direction === 'in') {
                if (!(op.ipl && at < this.reservedEnd) && !this.allow(at, op.key ?? 0, true)) {
                    op.error |= at < this.reservedEnd ? check.program : check.protection;
                    break;
                }
                const failed = op.badInput?.has(op.count);
                if (failed)
                    op.error |= check.data;
                this.deposit(at, failed ? 255 : op.data[op.count]);
            }
            else {
                this.keys[this.index(at)] |= 4;
                if (this.bad[at >>> 2] & (1 << (at & 3)))
                    op.error |= check.data;
                op.data[op.count] = this.bytes[at];
            }
        }
        if (op.count === op.data.length || op.error & ~check.data) {
            op.done = true;
            this.pending.splice(this.pending.indexOf(op), 1);
            if (op.interrupt) {
                this.completed.push(op);
                this.flags |= channelFlag(op.selector >>> 8);
            }
        }
    }
    // One grant window. The second request can overlap on the other half
    // only. Never skip a blocked higher-priority request to fill that slot.
    grant(cpuAddress) {
        return this.window(cpuAddress) !== 0 || cpuAddress === undefined;
    }
    // §3.2.1.2.4. Return the number of CPU requests granted, in order.
    // Both sides may request an even and an odd word in separate modules.
    window(cpuFirst, cpuSecond) {
        const [a, b] = this.pending;
        const first = a && a.address + a.count;
        const second = b && b.address + b.count;
        const pair = b && a.selector >>> 8 !== b.selector >>> 8 && (first ^ second) & 4;
        const conflict = (p) => a && (this.sameHalfModule(p, first) || (pair && this.sameHalfModule(p, second)));
        let granted = 0;
        if (cpuFirst !== undefined) {
            if (!conflict(cpuFirst)) {
                granted++;
                if (cpuSecond !== undefined && (cpuFirst ^ cpuSecond) & 4 && !conflict(cpuSecond))
                    granted++;
            }
            if (!granted || (cpuSecond !== undefined && granted === 1))
                this.stalls++;
        }
        if (a) {
            this.cycles++;
            this.word(a);
            if (pair) {
                this.overlaps++;
                this.word(b);
            }
        }
        return granted;
    }
    sameHalfModule(a, b) {
        return ((a ^ b) & 0xfc0004) === 0;
    }
    cpuCycle(at) {
        while (!this.grant(at)) {
            /* wait for the conflicting channel */
        }
    }
    transfer(request) {
        const op = this.issue(request, false);
        while (!op.done)
            this.grant();
        return op;
    }
    acknowledge(channel) {
        let selected;
        for (const op of this.completed)
            if (op.selector >>> 8 === channel && (!selected || this.compare(op, selected) < 0))
                selected = op;
        if (!selected)
            return;
        this.completed.splice(this.completed.indexOf(selected), 1);
        if (!this.completed.some((op) => op.selector >>> 8 === channel))
            this.flags &= ~channelFlag(channel);
        this.status(selected.selector, selected.next ?? 0, selected.error, selected.data.length - selected.count);
    }
}
