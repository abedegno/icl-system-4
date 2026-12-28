export class ActiveStore {
    capacity;
    sites = [];
    queue = [];
    buffers = new Map();
    reads = 0;
    hits = 0;
    discReads = 0;
    discWrites = 0;
    preemptions = 0;
    interrupts = 0;
    overlaps = 0;
    idle = 0;
    elapsed = 0;
    constructor(capacity = 64) {
        this.capacity = capacity;
        if (!Number.isInteger(capacity) || capacity < 1)
            throw Error('Invalid drum size');
    }
    get resident() {
        return this.sites.length;
    }
    get pending() {
        return this.queue.length;
    }
    get next() {
        return this.queue[0]?.job;
    }
    find(job, at) {
        return this.sites.findIndex((s) => s.job === job && s.at === at);
    }
    flush(site) {
        if (site.dirty) {
            site.job.backingPage(site.at, true).set(site.data);
            site.dirty = false;
            this.discWrites++;
        }
    }
    install(site) {
        if (this.sites.length === this.capacity)
            this.flush(this.sites.shift());
        this.sites.push(site);
    }
    // The console port may address a page while its owner sleeps.
    // Keep an existing drum site coherent without changing its LRU order.
    portPage(job, at, write) {
        const site = this.sites[this.find(job, at)];
        if (site && write)
            site.dirty = true;
        return site?.data;
    }
    write(job, at, bytes) {
        const i = this.find(job, at);
        if (i >= 0)
            this.sites.splice(i, 1);
        this.install({ job, at, data: bytes.slice(), dirty: true });
    }
    start(job, at, steps) {
        const now = steps + this.elapsed;
        const start = Math.max(now, this.queue.at(-1)?.due ?? 0);
        this.queue.push({ job, at, due: start + (this.find(job, at) < 0 ? 1200 : 300) });
    }
    due(steps) {
        return !!this.queue.length && this.queue[0].due <= steps + this.elapsed;
    }
    skipIdle(steps) {
        const delay = Math.max(0, this.queue[0].due - steps - this.elapsed);
        this.elapsed += delay;
        this.idle += delay;
    }
    complete() {
        const { job, at } = this.queue.shift();
        const index = this.find(job, at);
        let site;
        if (index >= 0) {
            site = this.sites.splice(index, 1)[0];
            this.hits++;
        }
        else {
            site = { job, at, data: job.backingPage(at, false).slice(), dirty: false };
            this.discReads++;
        }
        this.install(site);
        this.buffers.set(job, site.data);
        this.reads++;
        return job;
    }
    take(job) {
        const data = this.buffers.get(job);
        this.buffers.delete(job);
        return data;
    }
    // A virtual address may belong to another file after Director returns.
    // Drain the older drum copy before the newer physical frame.
    unmap(job, changed) {
        this.sites = this.sites.filter((site) => {
            if (site.job !== job || !changed(site.at))
                return true;
            this.flush(site);
            return false;
        });
    }
    release(job, save) {
        this.queue = this.queue.filter((r) => r.job !== job);
        this.buffers.delete(job);
        this.sites = this.sites.filter((site) => {
            if (site.job !== job)
                return true;
            if (save)
                this.flush(site);
            return false;
        });
    }
}
// Each Director slot owns one physical extent. Byte 14 is the guest
// segment (zero while disconnected), byte 15 the mode and word 16 the
// remaining logical pages. Files survive disconnection until DESTROY.
// The activity stack has a private Director descriptor, separate from
// the twelve FDP slots so it cannot collide with an application file.
export const stackSlot = 1792, stackBase = 0x100000, stackCapacity = 54;
const stackDisc = 13 * 65536;
export const fileWindow = 0x400000, extentTable = 2048;
// Read-only aliases in the IMPI overlay. Director selects the two
// catalogue extents at 1824. The overlay uses the login's backing store.
export const objectMap = 1824, indexView = 0x500000, objectView = 0x510000;
export class TemporaryDisc {
    catalogue;
    objectPages = [0, 0];
    stackPages = 0;
    shared;
    catalogueReads = 0;
    catalogueWrites = 0;
    output;
    outputExtent = 0;
    blocks = new Map();
    map = new Uint32Array(192);
    modes = new Uint8Array(12);
    reads = 0;
    writes = 0;
    get pages() {
        return this.map.reduce((n, key) => n + Number(!!key), 0);
    }
    get allocated() {
        return this.blocks.size;
    }
    publish(director, unmap) {
        const table = new DataView(director.buffer, director.byteOffset, director.byteLength);
        if (this.catalogue) {
            const next = [table.getUint32(objectMap), table.getUint32(objectMap + 4)];
            for (const base of next)
                if (base && (base < 48 * 65536 || base % 65536 || base >= 128 * 65536))
                    throw Error('Invalid catalogue extent');
            if (next.some((base, i) => base !== this.objectPages[i])) {
                unmap(at => at >= objectView && at < objectView + 131072);
                this.objectPages = next;
            }
        }
        const map = new Uint32Array(192), modes = new Uint8Array(12);
        const keep = new Set();
        let outputExtent = 0;
        for (let i = 0; i < 12; i++) {
            const slot = extentTable + 24 * i;
            if (!director[slot + 9])
                continue;
            const extent = table.getUint32(slot + 20), count = Math.min(16, table.getUint32(slot + 16));
            if (extent !== (i + 1) * 65536 || !count)
                throw Error('Invalid disc extent');
            const segment = director[slot + 14], index = segment - (fileWindow >>> 16);
            if (segment) {
                const mode = director[slot + 15];
                if (index < 0 || index >= 12 || modes[index] || ![2, 3, 6].includes(mode))
                    throw Error('Invalid file connection');
                if (this.shared && i < this.shared.segments && mode !== 6)
                    throw Error('Read-only catalogue connection');
                if (director[slot + 9] === 3) {
                    if (!this.output || outputExtent || mode !== 3 || count !== 16)
                        throw Error('Invalid output connection');
                    outputExtent = extent;
                }
                modes[index] = mode;
            }
            for (let j = 0; j < count; j++) {
                const key = extent + 4096 * j;
                keep.add(key);
                if (segment)
                    map[index * 16 + j] = key;
            }
        }
        const pages = table.getUint32(stackSlot + 16);
        if (this.stackPages && !pages)
            unmap(at => at >= stackBase && at < stackBase + this.stackPages * 4096);
        if ((pages && pages < this.stackPages) || pages > stackCapacity ||
            (pages && (table.getUint32(stackSlot + 20) !== stackDisc ||
                director[stackSlot + 14] !== stackBase >>> 16 || director[stackSlot + 15] !== 3)))
            throw Error('Invalid activity stack connection');
        this.stackPages = pages;
        for (let i = 0; i < pages; i++)
            keep.add(stackDisc + i * 4096);
        const old = this.map;
        if (old.some((key, i) => key && key !== map[i]))
            unmap((at) => {
                const i = (at - fileWindow) >> 12;
                return !!old[i] && old[i] !== map[i];
            });
        for (const key of this.blocks.keys())
            if (!keep.has(key))
                this.blocks.delete(key);
        this.outputExtent = outputExtent;
        this.map = map;
        this.modes = modes;
    }
    // After dirty pages have been drained, retain the actual extent chain.
    // A subsequent process receives no virtual address or access mode.
    retain(directory, name) {
        const view = new DataView(directory.buffer, directory.byteOffset, directory.length);
        const slots = new Map(), blocks = new Map();
        for (let slot = extentTable; slot < extentTable + 12 * 24; slot += 24) {
            if (directory[slot] !== name.length ||
                new TextDecoder().decode(directory.subarray(slot + 1, slot + 1 + name.length)) !== name)
                continue;
            for (let p = slot; p; p = view.getUint16(p + 10)) {
                if (p < extentTable ||
                    p >= extentTable + 12 * 24 ||
                    (p - extentTable) % 24 ||
                    slots.has(p) ||
                    !directory[p + 9])
                    throw Error('Invalid saved extent chain');
                const entry = directory.slice(p, p + 24);
                entry.fill(0, 14, 16);
                slots.set(p, entry);
                const extent = view.getUint32(p + 20);
                for (let key = extent; key < extent + 65536; key += 4096) {
                    const block = this.blocks.get(key);
                    if (block)
                        blocks.set(key, block);
                }
            }
            return { slots, blocks };
        }
    }
    // Standalone sessions without a parent use an ordinary private IMPIS file.
    importText(directory, name, text) {
        const payload = new TextEncoder().encode(text.endsWith('\n') ? text : text + '\n');
        const segments = Math.ceil((16 + payload.length) / 65536);
        const data = new Uint8Array(segments * 65536);
        const h = new DataView(data.buffer);
        h.setUint32(0, payload.length + 16);
        h.setUint32(4, 16);
        h.setUint32(8, data.length);
        data.set(payload, 16);
        this.inputSlots(directory, name, segments);
        for (let j = 0; j < payload.length + 16; j += 4096)
            this.blocks.set(j + 65536, data.slice(j, j + 4096));
    }
    mountInput(directory, name, segments, page) {
        this.shared = { segments, page };
        this.inputSlots(directory, name, segments);
    }
    inputSlots(directory, name, segments) {
        const view = new DataView(directory.buffer, directory.byteOffset, directory.length);
        directory[extentTable] = name.length;
        directory.set(new TextEncoder().encode(name), extentTable + 1);
        view.setUint16(extentTable + 12, segments * 16);
        for (let i = 0; i < segments; i++) {
            const slot = extentTable + i * 24;
            directory[slot + 9] = this.shared ? 2 : 1;
            view.setUint16(slot + 10, i + 1 < segments ? slot + 24 : 0);
            view.setUint32(slot + 16, (segments - i) * 16);
        }
    }
    restore(directory, file) {
        for (const [slot, entry] of file.slots)
            directory.set(entry, slot);
        for (const [key, data] of file.blocks)
            this.blocks.set(key, data.slice());
    }
    release() {
        this.catalogue = undefined;
        this.stackPages = 0;
        this.map.fill(0);
        this.modes.fill(0);
        this.output = undefined;
        this.outputExtent = 0;
        this.shared = undefined;
        this.blocks.clear();
    }
    contains(at) {
        if (this.catalogue && ((at >= indexView && at < indexView + 8192) ||
            (at >= objectView && at < objectView + 131072)))
            return true;
        if (this.stackPages && at >= stackBase && at < 0x180000)
            return true;
        return at >= fileWindow && at < fileWindow + 12 * 65536;
    }
    offset(at, write = false) {
        if (this.catalogue && at >= indexView) {
            if (write)
                throw Error('Read-only catalogue mapping');
            const base = at < objectView ? [241664, 8192][(at - indexView) >>> 12]
                : this.objectPages[(at - objectView) >>> 16];
            if (!base)
                throw Error('Outside object connection');
            return base + (at & (at < objectView ? 4095 : 65535));
        }
        if (this.stackPages && at >= stackBase && at < 0x180000) {
            if (at >= stackBase + this.stackPages * 4096)
                throw Error('Outside activity stack');
            return stackDisc + at - stackBase;
        }
        const relative = at - fileWindow, key = this.map[relative >> 12];
        if (!key)
            throw Error('Outside connected file');
        if (write && this.modes[relative >> 16] !== 3)
            throw Error('Read-only file connection');
        return key + (at & 4095);
    }
    page(at, write) {
        // Writeback of previously dirty data remains legal after a mode change.
        if (this.catalogue && at >= indexView) {
            const base = this.offset(at, write);
            this.catalogueReads++;
            return this.catalogue(base);
        }
        const key = this.offset(at);
        if (this.outputExtent && (key & ~65535) === this.outputExtent) {
            if (write)
                this.catalogueWrites++;
            else
                this.catalogueReads++;
            return this.output(key - this.outputExtent, write);
        }
        if (this.shared && key - 65536 < this.shared.segments * 65536) {
            if (write)
                throw Error('Read-only catalogue page');
            this.catalogueReads++;
            this.reads++;
            return this.shared.page(key - 65536);
        }
        if (write)
            this.writes++;
        else
            this.reads++;
        if (!this.blocks.has(key))
            this.blocks.set(key, new Uint8Array(4096));
        return this.blocks.get(key);
    }
}
