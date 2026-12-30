import { flags, StateMachine } from './states.js?v=24615989f9c5';
import { initialLoad, startChain, readChain } from './ipl.js?v=1d5b76caa9c1';
// Rees describes two disc files, each with two 40,960-page quadrants.
// Preserve packed sites for the test volume. Allocate other cylinders lazily.
export class FileStore729 {
    packed;
    devices = [new Map(), new Map()];
    constructor(packed) {
        this.packed = packed;
    }
    page(device, quadrant, site) {
        if (![0, 1].includes(device) ||
            ![0, 1].includes(quadrant) ||
            !Number.isInteger(site) ||
            site < 0 ||
            site >= 40960)
            throw Error('Disc-file address');
        const cylinder = 2 * Math.floor(site / 80) + quadrant;
        const key = 80 * cylinder + (site % 80);
        if (!device && !quadrant && site < 1504) {
            const offset = 0x21000 + site * 4096;
            if (offset + 4096 > this.packed.length)
                throw Error('Missing disc page ' + site);
            return this.packed.subarray(offset, offset + 4096);
        }
        const pages = this.devices[device];
        if (!pages.has(key))
            pages.set(key, new Uint8Array(4096));
        return pages.get(key);
    }
}
// Local record container. No knowledge of the guest's service numbers,
// commands, code addresses, page maps or process state is needed to run.
export class System729 {
    disc;
    cpu = new StateMachine({ bytes: new Uint8Array(), codeEnd: -1 }, 0xc0000);
    files;
    tape = [];
    tapeClosed = false;
    drums = [new Uint8Array(2097152), new Uint8Array(2097152)];
    drumTraffic = [];
    second = [];
    ports = [];
    output = [];
    // Bytes actually sent by the guest, before the two displays split lines.
    transmitted = [[], []];
    partial = ['', ''];
    // Characters already received at the device, distinct from the next
    // line events supplied to advance(). Block boundaries belong to P2.
    received = [[], []];
    typeAhead(port, bytes) {
        this.received[port - 1].push(...bytes);
    }
    printer = [];
    input = [];
    transfers = [];
    waiting = false;
    view = new DataView(this.cpu.memory.buffer);
    // Second removable volume. The guest writes its own load records.
    spare;
    constructor(disc) {
        this.disc = disc;
        this.spare = new Uint8Array(disc.length);
        this.files = new FileStore729(disc);
        const cpu = this.cpu;
        const records = [
            disc.subarray(0, 24),
            disc.subarray(24, 280),
            disc.subarray(280, 65816),
            disc.subarray(65816, 131352),
            disc.subarray(0x21000 + 150 * 4096, 0x21000 + 166 * 4096),
            disc.subarray(0x21000 + 166 * 4096, 0x21000 + 170 * 4096),
        ];
        for (const event of initialLoad(cpu, records, 288))
            void event;
        cpu.timer = 2272;
        let dma;
        let outputPort = 0;
        cpu.startDevice = (selector) => {
            if (selector === 288) {
                const c = startChain(cpu);
                if (!c)
                    return 1;
                for (const event of readChain(cpu, records, selector, c.at, c.key))
                    void event;
                return 0;
            }
            if (selector === 297) {
                // Local P4 tape gate. R1 and R2 specify the record address and length.
                if (cpu.regs[2] <= 0 || cpu.regs[2] > 65536)
                    return 3;
                const data = new Uint8Array(cpu.regs[2]);
                if (cpu.store.transfer({
                    selector,
                    address: cpu.regs[1],
                    data,
                    direction: 'out',
                }).error)
                    return 3;
                this.tape.push(data);
                return 0;
            }
            if (selector === 299) {
                this.tapeClosed = true;
                return 0;
            }
            if (selector === 298) {
                this.view.setUint32(2308, this.ports[0] ?? 0);
                return 0;
            }
            if (selector === 296) {
                if (!dma)
                    return 3;
                if (!dma.done)
                    return 2;
                const { error, data } = dma;
                // The terminal shares the channel status gate with disc and drum.
                // Keep the port selected at start even if P2 changes the line word.
                if (dma.selector === 303 && !error)
                    this.display(outputPort, data);
                dma = undefined;
                return error ? 3 : 0;
            }
            // Local raw volume channel. Offset and count are supplied by P2.
            if (selector >= 304 && selector <= 306) {
                if (dma)
                    return 2;
                const medium = selector === 304 ? disc : this.spare;
                const at = this.view.getUint32(2048), size = this.view.getUint32(2580);
                if (!size || size > 4096 || at + size > medium.length)
                    return 3;
                dma = cpu.store.issue({
                    selector, address: this.view.getUint32(2052),
                    direction: selector === 305 ? 'out' : 'in',
                    data: medium.subarray(at, at + size),
                });
                return 0;
            }
            if ([289, 290, 294, 295, 300, 301].includes(selector)) {
                if (dma)
                    return 2;
                const page = this.view.getUint32(2048);
                const drum = selector === 294 || selector === 295;
                const read = selector === 289 || selector === 294 || selector === 300;
                const medium = drum
                    ? this.drums[page % 2]
                    : selector >= 300
                        ? this.files.page(page >>> 17, (page >>> 16) & 1, page & 65535)
                        : disc;
                const at = drum ? (page >>> 1) * 4096 : selector >= 300 ? 0 : 0x21000 + page * 4096;
                if (drum && page >= 1016)
                    throw Error('Drum address');
                if (at + 4096 > medium.length)
                    throw Error('Missing disc page ' + page);
                if (drum)
                    this.drumTraffic.push((read ? 1 : -1) * (page + 1));
                else
                    this.transfers.push(read ? page : -page);
                dma = cpu.store.issue({
                    selector,
                    address: this.view.getUint32(2052),
                    direction: read ? 'in' : 'out',
                    data: medium.subarray(at, at + 4096),
                });
                return 0;
            }
            if (selector === 291) {
                if (dma)
                    return 2;
                const line = this.input.shift();
                if (line === undefined) {
                    this.waiting = true;
                    return 2;
                }
                this.view.setUint32(2300, this.ports.shift() ?? 1);
                const data = new Uint8Array(128);
                const bytes = new TextEncoder().encode(line);
                if (bytes.length > 80)
                    throw Error('Line too long');
                data[0] = bytes.length;
                data.set(bytes, 1);
                dma = cpu.store.issue({ selector, address: 0x37000, data, direction: 'in' });
                return 0;
            }
            if (selector === 302) {
                const input = this.received[this.view.getUint32(2304) - 1];
                const room = this.view.getUint32(2572);
                if (!input || room > 128)
                    return 3;
                const bytes = Uint8Array.from(input.slice(0, room));
                if (bytes.length && cpu.store.transfer({
                    selector, address: 0x37200, data: bytes, direction: 'in'
                }).error)
                    return 3;
                input.splice(0, bytes.length);
                this.view.setUint32(2572, bytes.length);
                return 0;
            }
            if (selector === 303) {
                if (dma)
                    return 2;
                const port = this.view.getUint32(2304) - 1;
                const length = this.view.getUint32(2576);
                if (port < 0 || port > 1 || length < 1 || length > 128)
                    return 3;
                outputPort = port;
                dma = cpu.store.issue({
                    selector, address: 0x37100, data: new Uint8Array(length), direction: 'out',
                });
                return 0;
            }
            if (selector === 292 || selector === 293) {
                const data = new Uint8Array(128);
                if (cpu.store.transfer({ selector, address: 0x38100, data, direction: 'out' }).error)
                    return 3;
                (selector === 292
                    ? this.view.getUint32(2304) === 2
                        ? this.second
                        : this.output
                    : this.printer).push(new TextDecoder().decode(data.slice(1, 1 + data[0])));
                return 0;
            }
            return 3;
        };
    }
    display(port, data) {
        const log = port ? this.second : this.output;
        for (const byte of data) {
            this.transmitted[port].push(byte);
            if (byte === 10) {
                log.push(this.partial[port]);
                this.partial[port] = '';
            }
            else if (byte !== 13)
                this.partial[port] += String.fromCharCode(byte);
        }
    }
    crash() {
        if (!this.waiting || this.cpu.state !== 2 || this.tapeClosed)
            throw Error('Expected an idle console');
        this.cpu.request(flags.power);
        for (let i = 0; i < 12000 && !this.tapeClosed; i++)
            this.cpu.step();
        if (!this.tapeClosed || this.tape.length !== 193)
            throw Error('Incomplete dump');
        return new System729(this.disc);
    }
    run(...lines) {
        return this.console(1, ...lines);
    }
    console(port, ...lines) {
        return this.exchange(port, ...lines.map((line) => ({ port, line })));
    }
    exchange(port, ...events) {
        const execution = this.advance(port, ...events);
        for (;;) {
            const result = execution.next();
            if (result.done)
                return result.value;
        }
    }
    *advance(port, ...events) {
        if (this.tapeClosed)
            throw Error('Processor stopped after dump');
        this.ports.push(...events.map((e) => e.port));
        const lines = events.map((e) => e.line);
        const output = port === 1 ? this.output : this.second;
        this.input.push(...lines);
        this.waiting = false;
        const start = output.length;
        for (let budget = 150000000; !this.waiting; budget--) {
            const pc = this.cpu.pc, state = this.cpu.state;
            this.cpu.step();
            if (budget % 50000 === 0)
                yield this.cpu.steps;
            if (!budget || (this.cpu.pc === pc && this.cpu.state === state))
                throw Error('Stopped in P' + state + ' at ' + pc.toString(16));
        }
        return output.slice(start);
    }
}
