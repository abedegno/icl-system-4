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
            site.job.memory.set(site.data, site.at);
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
            site = { job, at, data: job.memory.slice(at, at + 4096), dirty: false };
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
