// PS 4.10.70 §19.2. Virtual addresses are segment:page:offset (8:4:12).
export class PageTurn extends Error {
  constructor(
    readonly address: number,
    readonly entry: number,
  ) {
    super('Page absent at ' + address.toString(16));
  }
}
export class AddressError extends Error {}
type ByteWindow = {
  [at: number]: number;
  length: number;
  slice(start: number, end: number): Uint8Array;
  subarray(start: number, end: number): Uint8Array;
  copyWithin(dest: number, start: number, end: number): void;
};
export class Paging {
  readonly table: DataView;
  readonly cache = new Map<number, number>();
  private pending = new Map<number, number>();
  private field = new DataView(new ArrayBuffer(8));
  writable?: (at: number) => boolean;
  touch?: (address: number, write: boolean) => void;
  hits = 0;
  misses = 0;
  // Numeric accesses, including the SS byte loops, share the table walker.
  // The normal flat emulator retains its typed array fast path.
  readonly bytes = new Proxy(
    {
      length: 0x1000000,
      slice: (start: number, end: number) => this.slice(start, end),
      subarray: (start: number, end: number) => this.slice(start, end),
      copyWithin: (dest: number, start: number, end: number) => this.copyWithin(dest, start, end),
    } as ByteWindow,
    {
      get: (target, key) =>
        typeof key === 'string' && /^\d+$/.test(key) ? this.read(+key) : Reflect.get(target, key),
      set: (_, key, value) => {
        this.write(Number(key), value);
        return true;
      },
    },
  );
  readonly length = 0x1000000;
  constructor(
    private core: Uint8Array,
    private scratch: Int32Array,
  ) {
    this.table = new DataView(core.buffer, core.byteOffset, core.length);
  }
  flush() {
    this.cache.clear();
  }
  private word(at: number) {
    if (at % 4 || at + 4 > this.core.length) throw new AddressError('Invalid translation table');
    return this.table.getUint32(at);
  }
  translate(at: number) {
    if (!Number.isInteger(at) || at < 0 || at >= this.length)
      throw new AddressError('Invalid virtual address');
    const page = at >>> 12;
    let frame = this.cache.get(page);
    if (frame === undefined) {
      this.misses++;
      const base = this.scratch[0],
        seg = at >>> 16;
      if (seg > base >>> 24) throw new AddressError('Segment limit');
      const pt = this.word((base & 0xffffff) + 4 * seg) & 0xffffff;
      const address = pt + 4 * (page & 15),
        entry = this.word(address);
      if (!(entry & 0x80000000)) throw new PageTurn(at, address);
      if (((entry >>> 12) & 15) !== (page & 15)) throw new AddressError('Page number mismatch');
      frame = (entry & 4095) << 12;
      if (frame + 4096 > this.core.length) throw new AddressError('Frame outside core');
      if (this.cache.size === 8) this.cache.delete(this.cache.keys().next().value!);
    } else {
      this.hits++;
      this.cache.delete(page);
    }
    this.cache.set(page, frame);
    this.touch?.(frame, false);
    return frame + (at & 4095);
  }
  // Defer stores until the instruction completes. MVC can read its own writes.
  read(at: number) {
    const p = this.translate(at);
    return this.pending.get(p) ?? this.core[p];
  }
  write(at: number, b: number) {
    if (this.writable && !this.writable(at))
      throw Error('Command attempted to overwrite terminal memory');
    this.pending.set(this.translate(at), b & 255);
  }
  finish(commit: boolean) {
    if (commit)
      for (const [p, b] of this.pending) {
        this.touch?.(p, true);
        this.core[p] = b;
      }
    this.pending.clear();
  }
  slice(start: number, end: number) {
    return Uint8Array.from({ length: end - start }, (_, i) => this.read(start + i));
  }

  copyWithin(dest: number, start: number, end: number) {
    for (let i = start; i < end; i++) this.write(dest++, this.read(i));
  }
  private load(at: number, size: number) {
    for (let i = 0; i < size; i++) this.field.setUint8(i, this.read(at + i));
    return this.field;
  }
  private store(at: number, size: number) {
    for (let i = 0; i < size; i++) this.write(at + i, this.field.getUint8(i));
  }
  getInt16(at: number) {
    return this.load(at, 2).getInt16(0);
  }
  getUint16(at: number) {
    return this.load(at, 2).getUint16(0);
  }
  getInt32(at: number) {
    return this.load(at, 4).getInt32(0);
  }
  getBigUint64(at: number) {
    return this.load(at, 8).getBigUint64(0);
  }
  setInt16(at: number, n: number) {
    this.field.setInt16(0, n);
    this.store(at, 2);
  }
  setInt32(at: number, n: number) {
    this.field.setInt32(0, n);
    this.store(at, 4);
  }
  setBigUint64(at: number, n: bigint) {
    this.field.setBigUint64(0, n);
    this.store(at, 8);
  }
}
