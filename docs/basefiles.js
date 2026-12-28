import { TimeShare } from './timeshare.js?v=88bab41b8b70';
import { BaseRdu } from './basefile-rdu.js?v=038bb0e0380d';
import { q } from './runq.js?v=c232f86b2b44';
import { timePage } from './core.js?v=f6196021a563';
import { supervisor } from './paged-imp.js?v=66c4e8df0e93';
import { volume } from './terminal-volume.js?v=34976341b178';
import { origin, unpack } from './imp-object.js?v=13a143d520dd';
const directory = 0x31000, virtual = 0x39000;
const gla = 0x1f0000, template = 0xc000;
const banks = [0x10000, 0x20000];
const start = 0x140000, end = start + 2 * 65536;
// The directory is resident. Public code pages use a shared frame pool.
// Each private GLA uses the ordinary P2 pager and its own backing page.
export class Basefiles extends TimeShare {
    accounts = new Set();
    table;
    glaFiles = new WeakMap();
    privateData = new Map();
    installations = 0;
    rdu;
    entries = new WeakMap();
    constructor(capacity = 12, pack) {
        super(2048, 23);
        const { memory, paging } = this.cpu;
        const view = this.table = new DataView(memory.buffer);
        const disc = this.rdu = new BaseRdu(this.cpu, capacity);
        const request = unpack(volume.rduFault);
        if (q('VALID') + request.length > q('INSTALL'))
            throw Error('P2 channel overlap');
        const names = ['MANAGR.BASEFILE', 'MANAGR.NEWBASE', 'PRIVATE'];
        names.forEach((name, i) => {
            const at = directory + 32 * i;
            memory[at] = name.length;
            memory.set(new TextEncoder().encode(name), at + 1);
            view.setUint32(at + 16, i === 2 ? volume.bciAt : start + 65536 * i);
            memory[at + 24] = Number(i !== 1);
        });
        if (pack) {
            if (pack.length !== 0x30000 || String.fromCharCode(...pack.slice(0, 4)) !== 'RDU2' ||
                pack[4] > 1 || pack[5] > 1)
                throw Error('Invalid basefile pack');
            // A pack is a local experiment image. Validate the connected
            // extents before giving any process an entry address.
            const header = new DataView(pack.buffer, pack.byteOffset, pack.byteLength);
            for (const bank of pack[5] ? banks : [banks[pack[4]]]) {
                const size = header.getUint32(bank + 12);
                if (pack[bank] !== 4 || header.getUint32(bank + 1) !== 0x23424349 ||
                    header.getUint32(bank + 8) !== 1 || !size || size > 46080 ||
                    header.getUint32(bank + template + 1) !== 0x23474c41)
                    throw Error('Invalid packed basefile');
            }
            disc.data.set(pack);
            view.setUint32(directory + 16, start + 65536 * pack[4]);
            view.setUint32(directory + 48, start + 65536 * (1 - pack[4]));
            memory[directory + 56] = pack[5];
        }
        else {
            const seed = unpack(volume.blocks.find(([at]) => at === volume.bciAt)[1]);
            disc.data.set(this.prepare(seed, start), banks[0]);
        }
        memory.set(request, q('VALID'));
        const files = new Map();
        banks.forEach((block, i) => {
            for (let p = 0; p < 13 * 4096; p += 4096)
                files.set(start + 65536 * i + p, block + p);
        });
        const channel = this.cpu.startDevice;
        let active;
        const map = (at, real) => view.setUint32(timePage(at >>> 12), supervisor.present(at >>> 12, real));
        this.cpu.startDevice = selector => {
            if (selector !== 296 || this.cpu.state !== 2)
                return channel(selector);
            const at = view.getUint32(q('FAULT'));
            const block = active?.get(at);
            if (block === undefined)
                return 1;
            const real = disc.fault(block, old => {
                for (const [address, offset] of active)
                    if (offset === old)
                        view.setUint32(timePage(address >>> 12), 0);
                paging.flush();
            });
            map(at, real);
            return 0;
        };
        this.mapResident = job => {
            // Observe the first retired IMP instruction, including after a page retry.
            if (!job.trace && !this.entries.has(job))
                job.trace = pc => {
                    if (pc === start + 16 || pc === start + 65536 + 16 || pc === volume.bciAt + 16) {
                        this.entries.set(job, { pc, gla: this.cpu.regs[0] });
                        job.trace = undefined;
                    }
                };
            const pages = active = files;
            map(virtual, directory);
            for (const [at, block] of pages) {
                const frame = disc.frame(block);
                if (frame !== undefined)
                    map(at, frame);
            }
            paging.guard = (at, write) => {
                const director = memory[supervisor.k('ACTIVE')];
                if ((at >>> 12) === (virtual >>> 12) || (at >>> 12) === 16) {
                    if (!director)
                        throw Error('Protected Director page');
                }
                if (at < start || at >= end)
                    return;
                if (!files.has(at & ~4095))
                    throw Error('Outside basefile extent');
                const segment = at & ~65535;
                if (director && (!write || segment === view.getUint32(directory + 48)))
                    return;
                const claim = view.getUint32(job.directorFrame + volume.publicClaim);
                if (write || !claim || at - segment >= template || segment !== view.getUint32(directory + claim - virtual + 16))
                    throw Error('Basefile connection violation');
            };
            return () => {
                paging.guard = undefined;
                active = undefined;
                view.setUint32(timePage(virtual >>> 12), 0);
                for (const [at] of pages)
                    view.setUint32(timePage(at >>> 12), 0);
                paging.flush();
            };
        };
    }
    // Run the ordinary loader and installation pass as a short-lived
    // resident process. Only the executable and GLA survive the job.
    prepare(module, address) {
        const space = new Uint8Array(0x200000);
        const view = new DataView(space.buffer);
        space.set(unpack(volume.installBase));
        space.set(module.subarray(16), origin);
        view.setUint32(792, address + 16);
        view.setUint32(796, gla + 16);
        const job = super.attachTerminal({ space, services: new Uint8Array() });
        try {
            const result = new Uint8Array(12);
            super.transfer(job, 800, result);
            const words = new DataView(result.buffer);
            const code = words.getUint32(0), globals = words.getUint32(4);
            if (!result[8] || code !== origin + module.length - 16 ||
                globals <= code || globals - code > 46080 || globals + 4080 > space.length)
                throw Error('Cannot install basefile');
            const pair = new Uint8Array(template + 4096);
            const header = new DataView(pair.buffer);
            pair.set([4, 35, 66, 67, 73]);
            header.setUint32(8, 1);
            header.setUint32(12, globals - code);
            pair.set([4, 35, 71, 76, 65], template);
            header.setUint32(template + 8, 2);
            header.setUint32(template + 12, 4080);
            super.transfer(job, code, pair.subarray(16, 16 + globals - code));
            super.transfer(job, globals, pair.subarray(template + 16));
            this.installations++;
            return pair;
        }
        finally {
            this.endTerminal(job);
        }
    }
    preparePrivate(t, name) {
        const module = t.director.linkBase(name);
        const previous = this.privateData.get(t.user);
        if (previous && previous.module.length === module.length &&
            module.every((b, i) => b === previous.module[i]))
            return previous.image;
        const pair = this.prepare(module, volume.bciAt);
        const size = new DataView(pair.buffer).getUint32(12);
        const image = btoa(String.fromCharCode(...pair.subarray(0, 16 + size)));
        this.privateData.set(t.user, { module, image, data: pair.slice(template) });
        return image;
    }
    // Each directory record identifies a private writable file by owner,
    // selected GLA name and compatible code extent. Its page is saved on
    // disconnect. No live connection or console number survives a remount.
    glaSlot(key, bank) {
        const disc = this.rdu.data;
        let free = 0;
        for (let p = 4096; p < 65536; p += 4096) {
            const record = 256 + (p >>> 12) * 32;
            if (!disc[record]) {
                free ||= p;
                continue;
            }
            if (disc[record] === bank >>> 16 &&
                new TextDecoder().decode(disc.subarray(record + 2, record + 2 + disc[record + 1])) === key)
                return p;
        }
        if (!free)
            throw Error('No private GLA slot');
        disc.set([bank >>> 16, key.length, ...new TextEncoder().encode(key)], 256 + (free >>> 12) * 32);
        disc.set(disc.subarray(bank + template, bank + template + 4096), free);
        return free;
    }
    attachTerminal(image) {
        const services = unpack(volume.publicDirector);
        const names = volume.symbols.SYSNAMES - volume.symbols.SUPERV;
        services.set(image.services.subarray(names, names + 128), volume.publicNames);
        image.space.set(unpack(volume.publicBoot));
        const name = (n) => {
            const at = volume.publicNames + n * 16;
            return new TextDecoder().decode(services.subarray(at + 1, at + 1 + services[at]));
        };
        const owner = name(0), base = name(1);
        const consoleNo = [...this.accounts].findIndex(t => t.user === owner) + 1;
        new DataView(services.buffer).setUint32(volume.consoleNumber, consoleNo);
        if (base === 'MANAGR.BASEFILE' || base === 'MANAGR.NEWBASE') {
            image.space.fill(0, volume.bciAt, volume.bciAt + 46096);
            const segment = this.table.getUint32(directory + (base === 'MANAGR.BASEFILE' ? 16 : 48));
            const slot = this.glaSlot(owner + '.' + name(2), banks[(segment - start) >>> 16]);
            this.glaFiles.set(image.space, this.rdu.data.subarray(slot, slot + 4096));
        }
        else {
            const initial = this.privateData.get(owner);
            if (!initial)
                throw Error('Missing private GLA');
            this.glaFiles.set(image.space, initial.data);
        }
        return super.attachTerminal({ space: image.space, services });
    }
    codePages(job) {
        const resident = [];
        const bank = this.connection(job);
        if (!bank)
            return resident;
        const size = 16 + new DataView(this.rdu.data.buffer).getUint32(bank + 12);
        for (let offset = 0; offset < size; offset += 4096) {
            const frame = this.rdu.frame(bank + offset);
            if (frame !== undefined)
                resident.push([start + banks.indexOf(bank) * 65536 + offset, frame]);
        }
        return resident;
    }
    discPage(job, at) {
        if (at === gla) {
            const page = this.glaFiles.get(job.memory);
            if (page)
                return page;
        }
        if (job.resident && at >= start && at < end) {
            const bank = this.connection(job);
            const offset = at - (start + banks.indexOf(bank ?? -1) * 65536);
            if (!bank || offset < 0 || offset >= 12 * 4096)
                throw Error('Unconnected basefile');
            return this.rdu.backing(bank + offset);
        }
        return super.discPage(job, at);
    }
    transfer(job, at, bytes, write = false) {
        if (job.resident && write && at < end && at + bytes.length > start)
            throw Error('Read-only basefile');
        super.transfer(job, at, bytes, write);
    }
    disconnect(d) {
        if (d.system !== this || d.baseRequest(170).flag)
            throw Error('Basefile disconnect failed');
        this.unmapFiles(d.process, at => at === gla);
        this.endTerminal(d.process);
    }
    register(t) {
        if ([...this.accounts].some(a => a.user === t.user))
            throw Error('Duplicate account');
        this.accounts.add(t);
    }
    // Disc extent address for inspection. The process's claim is separate
    // from slot 1, which may already name its next interpreter.
    connection(job) {
        if (!job.record || !this.jobs.includes(job))
            return;
        const claim = new DataView(job.terminal.buffer, job.terminal.byteOffset).getUint32(volume.publicClaim);
        if (!claim || claim === virtual + 64)
            return;
        return banks[(this.table.getUint32(directory + claim - virtual + 16) - start) >>> 16];
    }
    pack() {
        this.rdu.flush();
        const pack = this.rdu.data.slice();
        for (const t of this.accounts) {
            if (t.phase !== 'command')
                continue;
            const job = t.director.process, file = this.glaFiles.get(job.memory);
            if (file?.buffer === this.rdu.data.buffer)
                this.transfer(job, gla, pack.subarray(file.byteOffset, file.byteOffset + 4096));
        }
        pack.set([82, 68, 85, 50, Number(this.table.getUint32(directory + 16) !== start), Number(this.trial)]);
        return pack;
    }
    get trial() { return !!this.cpu.memory[directory + 56]; }
    check(t) {
        if (!this.accounts.has(t) || t.user !== 'MANAGR' || t.phase !== 'command' || t.active)
            throw Error('MANAGR command prompt required');
    }
    stage(t, object) {
        this.check(t);
        const target = this.table.getUint32(directory + 48);
        const pair = this.prepare(t.director.linkBase(object), target);
        this.transfer(t.director.process, 1179648, pair, true);
        const flag = t.director.baseRequest(244).flag;
        this.rdu.flush();
        if (flag)
            throw Error(flag === 5 ? 'MANAGR.NEWBASE in use' : 'Staging failed');
        // Retire private pages for the replaced image only.
        for (let i = 1; i <= 15; i++) {
            const record = 256 + i * 32;
            if (this.rdu.data[record] === banks[(target - start) >>> 16] >>> 16)
                this.rdu.data[record] = 0;
        }
    }
    publish(t) {
        this.check(t);
        const flag = t.director.baseRequest(245).flag;
        if (flag === 3)
            throw Error('Start MANAGR on a private basefile first');
        if (flag === 5) {
            const other = [...this.accounts].find(a => a !== t && a.phase !== 'name' && a.phase !== 'password');
            throw Error('Log off ' + (other?.user ?? 'remaining users'));
        }
        if (flag)
            throw Error('MANAGR.NEWBASE missing or inaccessible');
    }
}
