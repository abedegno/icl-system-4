import type { Process } from './timeshare.js';

// One serial device queue. Disc addresses are offsets in a process image.
// A completed transfer has a private buffer until P2 consumes it, so it
// cannot lose its data if another request reuses the drum site first.
type Site = { job: Process; at: number; data: Uint8Array; dirty: boolean };
type Read = { job: Process; at: number; due: number };
export class ActiveStore {
  private sites: Site[] = [];
  private queue: Read[] = [];
  private buffers = new Map<Process, Uint8Array>();
  reads = 0;
  hits = 0;
  discReads = 0;
  discWrites = 0;
  preemptions = 0;
  interrupts = 0;
  overlaps = 0;
  idle = 0;
  private elapsed = 0;
  constructor(readonly capacity = 64) {
    if (!Number.isInteger(capacity) || capacity < 1) throw Error('Invalid drum size');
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
  private find(job: Process, at: number) {
    return this.sites.findIndex((s) => s.job === job && s.at === at);
  }
  private flush(site: Site) {
    if (site.dirty) {
      site.job.memory.set(site.data, site.at);
      site.dirty = false;
      this.discWrites++;
    }
  }
  private install(site: Site) {
    if (this.sites.length === this.capacity) this.flush(this.sites.shift()!);
    this.sites.push(site);
  }
  // The console port may address a page while its owner sleeps.
  // Keep an existing drum site coherent without changing its LRU order.
  portPage(job: Process, at: number, write: boolean) {
    const site = this.sites[this.find(job, at)];
    if (site && write) site.dirty = true;
    return site?.data;
  }
  write(job: Process, at: number, bytes: Uint8Array) {
    const i = this.find(job, at);
    if (i >= 0) this.sites.splice(i, 1);
    this.install({ job, at, data: bytes.slice(), dirty: true });
  }
  start(job: Process, at: number, steps: number) {
    const now = steps + this.elapsed;
    const start = Math.max(now, this.queue.at(-1)?.due ?? 0);
    this.queue.push({ job, at, due: start + (this.find(job, at) < 0 ? 1200 : 300) });
  }
  due(steps: number) {
    return !!this.queue.length && this.queue[0].due <= steps + this.elapsed;
  }
  skipIdle(steps: number) {
    const delay = Math.max(0, this.queue[0].due - steps - this.elapsed);
    this.elapsed += delay;
    this.idle += delay;
  }
  complete() {
    const { job, at } = this.queue.shift()!;
    const index = this.find(job, at);
    let site: Site;
    if (index >= 0) {
      site = this.sites.splice(index, 1)[0];
      this.hits++;
    } else {
      site = { job, at, data: job.memory.slice(at, at + 4096), dirty: false };
      this.discReads++;
    }
    this.install(site);
    this.buffers.set(job, site.data);
    this.reads++;
    return job;
  }
  take(job: Process) {
    const data = this.buffers.get(job);
    this.buffers.delete(job);
    return data;
  }
  release(job: Process, save: boolean) {
    this.queue = this.queue.filter((r) => r.job !== job);
    this.buffers.delete(job);
    this.sites = this.sites.filter((site) => {
      if (site.job !== job) return true;
      if (save) this.flush(site);
      return false;
    });
  }
}
