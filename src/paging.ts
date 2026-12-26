import { AddressError, Store } from './store.js';
export { AddressError };
// PS 4.10.70 §19.2. Virtual addresses are segment:page:offset (8:4:12).
export class PageTurn extends Error {
  constructor(
    readonly address: number,
    readonly entry: number,
  ) {
    super('Page absent at ' + address.toString(16));
  }
}
type ByteWindow = {
  [at: number]: number;
  length: number;
  slice(start: number, end: number): Uint8Array;
  subarray(start: number, end: number): Uint8Array;
  copyWithin(dest: number, start: number, end: number): void;
};
export class Paging {
  readonly table: DataView;
  // PS 4.10.70 §19.2.2. Each cell retains n:N even after invalidation.
  // Keep the most recent cell first. Bit 24 is internal validity.
  private cells = new Uint32Array(8);
  private promote(i: number, word: number) {
    for (; i > 0; i--) this.cells[i] = this.cells[i - 1];
    this.cells[0] = word;
  }
  get cache() {
    const result = new Map<number, number>();
    for (let i = 7; i >= 0; --i) {
      const word = this.cells[i];
      if (word & 0x1000000) result.set((word >>> 12) & 4095, (word & 4095) << 12);
    }
    return result;
  }
  loadCell(word: number) {
    this.promote(7, 0x1000000 | (word & 0xffffff));
  }
  storeCell() {
    const word = this.cells[7];
    this.promote(7, word);
    return word & 0xffffff;
  }
  relocation = 0;
  translating = false;
  key = 0;
  // §19.1.3 exempts low operand addresses only. EX fetches instructions too.
  readonly instructions = new Proxy({} as Record<number, number>, {
    get: (_, key) => this.read(Number(key), true),
  });
  private pending = new Map<number, number>();
  private field = new DataView(new ArrayBuffer(8));
  guard?: (address: number, write: boolean) => void;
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
    private physicalStore: Store,
  ) {
    this.table = new DataView(core.buffer, core.byteOffset, core.length);
  }
  flush() {
    for (let i = 0; i < 8; i++) this.cells[i] &= 0xffffff;
  }
  private word(at: number) {
    if (at % 4 || at + 4 > this.core.length) throw new AddressError('Invalid translation table');
    this.physicalStore.read(at);
    return this.table.getUint32(at);
  }
  translate(at: number) {
    if (!Number.isInteger(at) || at < 0 || at >= this.length)
      throw new AddressError('Invalid virtual address');
    const page = at >>> 12;
    const tag = 4096 | page;
    let i = 0;
    while (i < 8 && this.cells[i] >>> 12 !== tag) i++;
    let frame: number;
    if (i === 8) {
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
      this.loadCell((page << 12) | (entry & 4095));
    } else {
      this.hits++;
      const word = this.cells[i];
      frame = (word & 4095) << 12;
      if (frame + 4096 > this.core.length) throw new AddressError('Frame outside core');
      if (i) this.promote(i, word);
    }
    this.touch?.(frame, false);
    return frame + (at & 4095);
  }
  // Defer stores until the instruction completes. MVC can read its own writes.
  private physical(at: number, instruction: boolean, write = false) {
    const address = (at + this.relocation) & 0xffffff;
    if (this.translating && (instruction || address > 71)) {
      this.guard?.(at, write);
      return this.translate(address);
    }
    if (address >= this.core.length) throw new AddressError('Address outside core');
    return address;
  }
  checkSpan(at: number, length: number) {
    if ((at & 4095) + length > 4096) {
      this.physical(at, false);
      this.physical(at + length - 1, false);
    }
  }
  read(at: number, instruction = false) {
    const p = this.physical(at, instruction);
    this.physicalStore.read(p);
    return this.pending.get(p) ?? this.core[p];
  }
  prepareWrite(at: number) {
    if (this.translating && this.writable && !this.writable(at))
      throw Error('Command attempted to overwrite terminal memory');
    const p = this.physical(at, false, true);
    this.physicalStore.prepare(p, this.key);
    return p;
  }
  write(at: number, b: number) {
    this.pending.set(this.prepareWrite(at), b & 255);
  }
  finish(commit: boolean, translated = this.translating) {
    if (commit)
      for (const [p, b] of this.pending) {
        if (translated) this.touch?.(p, true);
        this.physicalStore.deposit(p, b);
      }
    this.pending.clear();
  }
  slice(start: number, end: number) {
    return Uint8Array.from({ length: end - start }, (_, i) => this.read(start + i));
  }

  copyWithin(dest: number, start: number, end: number) {
    if (!this.translating && !this.relocation && Math.abs(dest - start) >= end - start)
      return this.physicalStore.move(dest, start, end - start, this.key);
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
