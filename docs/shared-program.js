// A separate two-login machine. The pack holds public PACKOBJ files and one-page indexes.
// The local file-store channel uses the same frame allocator as BASEFILE.
import { TimeShare } from './timeshare.js?v=9bc79c7fa3a3';
import { SharedFrames } from './basefile-rdu.js?v=7ce431cdc95a';
import { code, directorSource, interrupts220 } from './terminal-boot.js?v=d9946e5b4fd9';
import { assemble } from './usercode.js?v=838c9f9ba41c';
import { q } from './runq.js?v=877b82898e0f';
import { timePage } from './core.js?v=02516c7b6982';
import { supervisor } from './paged-imp.js?v=796b1f63c0bb';
import { rduFault } from './basefile-director.js?v=758fa42c3117';
import { index, count, segment } from './terminal-layout.js?v=3158aba322a6';
class ProgramPages extends SharedFrames {
    segments = [];
    blockPage(block) {
        const offset = block % segment;
        return this.segments[block >>> 16].subarray(offset, offset + 4096);
    }
}
const directory = 0x31000, alias = 0x39000;
export const programBase = 44 * 65536;
export const compilerBase = 28 * segment;
const first = 40 * segment;
const entrySize = 32;
// SS#GLA is a private backing file. Only two segments fit below the
// library window in this layout. The second is allocated on first use.
class LinkageFile {
    parts = [new Uint8Array(segment)];
    page(offset) {
        const part = this.parts[offset >>> 16] ??= new Uint8Array(segment);
        return part.subarray(offset % segment, offset % segment + 4096);
    }
}
// Directory entry: counted name, two start segments, extent and file class.
// The Director checks the caller's whole interval against its own existing
// connections. The other reader is free to choose a different address.
const services = assemble(directorSource.replace(' LH 11,BLOCK\n LA 12,240', ' LH 11,BLOCK\n B PUBPROG\nNORMAL LA 12,240') + interrupts220 + `
 ORG 6000
PUBPROG CLI BLOCK+1,169
 BE LOOKPUB
 CLI BLOCK+1,170
 BNE NORMAL
LOOKPUB CLI PARAM,8
 BNH NORMAL
 L 6,SHAREDIR
PUBNEXT CLI 0(6),0
 BE PUBMISS
 CLC PARAM(16),0(6)
 BE PUBFOUND
 LA 6,32(6)
 B PUBNEXT
PUBMISS CLI BLOCK+1,169
 BE THREE
 B TWO
PUBFOUND LR 5,6
 A 5,READER
 CLI BLOCK+1,169
 BE OPENPUB
 CLI 16(5),0
 BE TWO
 XC PARAM+4(4),PARAM+4
 MVC PARAM+7(1),16(5)
 MVI 16(5),0
 MVC PARAM+8(4),20(6)
 B OK
OPENPUB LH 2,PARAM+18
 LA 3,6
 CR 2,3
 BNE INVALID
 LH 2,PARAM+16
 L 3,24(6)
 CR 2,3
 BL INVALID
 L 3,28(6)
 LR 4,2
 A 4,20(6)
 CR 4,3
 BH INVALID
 CLI 16(5),0
 BNE FIVE
 L 7,SHAREDIR
CHECKSEG CLI 0(7),0
 BE CLAIM
 LR 8,7
 A 8,READER
 CLI 16(8),0
 BE MORESEG
 SR 9,9
 IC 9,16(8)
 CR 9,4
 BNL MORESEG
 A 9,20(7)
 CR 9,2
 BH OCCUPIED
MORESEG LA 7,32(7)
 B CHECKSEG
OCCUPIED LA 4,6
 B REPLY
CLAIM STC 2,16(5)
 MVC PARAM+4(4),20(6)
 B OK
SHAREDIR DC F'233472'
READER DS F`, undefined, 8192);
const offset = (name) => services.symbols.get(name) - services.symbols.get('SUPERV');
export class SharedProgram extends TimeShare {
    store;
    view475;
    manager;
    occupied = new Set();
    files = [];
    compiler;
    privateFiles = new WeakMap();
    // Separate, private write-unshared file per login. P2's ordinary
    // private frame records and channels still own paging and replacement.
    discPage(job, at) {
        const file = this.privateFiles.get(job);
        const offset = at - 38 * segment;
        if (file && offset >= 0 && offset < 2 * segment)
            return file.page(offset);
        return super.discPage(job, at);
    }
    reader(job) { return job.terminal[offset('READER') + 3]; }
    readersOf(name) {
        const file = this.files.find(f => f.name === name);
        if (!file)
            return 0;
        const p = directory + file.slot + 16;
        return Number(!!this.cpu.memory[p]) + Number(!!this.cpu.memory[p + 1]);
    }
    collect(job) {
        super.collect(job);
        if (!this.extent || !job.resident)
            return;
        const reader = this.reader(job);
        for (const f of this.files)
            this.cpu.memory[directory + f.slot + 16 + reader] = 0;
        this.privateFiles.delete(job);
        this.occupied.delete(reader);
    }
    get extent() { return this.store.segments.length * segment; }
    constructor(frames = 8) {
        super(1024, 23);
        const { cpu } = this;
        const { memory, paging } = cpu;
        const view = this.view475 = new DataView(memory.buffer);
        const disc = this.store = new ProgramPages(cpu, frames);
        if (q('VALID') + rduFault.bytes.length > q('INSTALL'))
            throw Error('Shared channel overlap');
        memory.set(rduFault.bytes, q('VALID'));
        const map = (at, frame) => view.setUint32(timePage(at >>> 12), supervisor.present(at >>> 12, frame));
        const clear = (at) => view.setUint32(timePage(at >>> 12), 0);
        const channel = cpu.startDevice;
        // Only the selected process has live PTEs. Recheck the Director's
        // connection byte on a hit too, including a reconnect in this slice.
        const bindings = new Map();
        cpu.startDevice = selector => {
            if (selector !== 296 || cpu.state !== 2)
                return channel(selector);
            const at = view.getUint32(q('FAULT'));
            const block = bindings.get(at >>> 16);
            if (block === undefined)
                return 1;
            const frame = disc.fault(block + at % segment, old => {
                for (const [seg, start] of bindings)
                    if (old >= start && old < start + segment)
                        clear(seg * segment + old - start);
                paging.flush();
            });
            map(at, frame);
            return 0;
        };
        this.mapCompiler = this.mapResident = job => {
            if (!this.extent || (job.guestCompiler && !this.compiler))
                return () => { };
            const reader = this.reader(job.parent ?? job);
            const files = job.guestCompiler ? [this.compiler] : this.files;
            const position = (f) => {
                const seg = memory[directory + f.slot + 16 + reader];
                return job.guestCompiler && seg ? compilerBase / segment : seg;
            };
            function unmap(seg) {
                for (let p = 0; p < segment; p += 4096)
                    clear(seg * segment + p);
            }
            function bind(seg, block) {
                if (bindings.get(seg) === block)
                    return;
                if (bindings.has(seg)) {
                    unmap(seg);
                    paging.flush();
                }
                bindings.set(seg, block);
                for (let p = 0; p < segment; p += 4096) {
                    const frame = disc.frame(block + p);
                    if (frame !== undefined)
                        map(seg * segment + p, frame);
                }
            }
            if (job.resident)
                map(alias, directory);
            for (const f of files) {
                const start = position(f);
                if (start)
                    for (let i = 0; i < f.size / segment; i++)
                        bind(start + i, f.block + i * segment);
            }
            paging.guard = (at, write) => {
                if (job.resident && ((at >>> 12) === (alias >>> 12) || (at >>> 12) === 16)) {
                    if (!memory[supervisor.k('ACTIVE')])
                        throw Error('Protected Director page');
                }
                const seg = at >>> 16;
                if (job.guestCompiler ? seg < 28 || seg >= 30 : this.compiler ? seg < 44 || seg >= 46 : seg < 40 || seg >= 48)
                    return;
                if (!write)
                    for (const f of files) {
                        const start = position(f);
                        if (start && seg >= start && seg < start + f.size / segment) {
                            bind(seg, f.block + (seg - start) * segment);
                            return;
                        }
                    }
                throw Error('Shared program connection violation');
            };
            return () => {
                paging.guard = undefined;
                if (job.resident)
                    clear(alias);
                for (const seg of bindings.keys())
                    unmap(seg);
                bindings.clear();
            };
        };
    }
    attachTerminal(image) {
        const namesAt = code.symbols.get('SYSNAMES') - code.symbols.get('SUPERV');
        if (!this.extent) {
            if (this.manager)
                throw Error('Finish the manager session first');
            image.services.set(new TextEncoder().encode('MANAGR'), namesAt + 1);
            return this.manager = super.attachTerminal(image);
        }
        const reader = this.occupied.has(0) ? 1 : 0;
        if (this.occupied.has(reader))
            throw Error('Both program reader slots are occupied');
        const director = services.bytes.slice(services.symbols.get('SUPERV'));
        new DataView(director.buffer).setUint32(offset('READER'), reader);
        const names = offset('SYSNAMES');
        director.set(image.services.subarray(namesAt, namesAt + 128), names);
        if (this.compiler)
            image.space.fill(0, compilerBase, compilerBase + 2 * segment);
        const job = super.attachTerminal({ space: image.space, services: director });
        this.occupied.add(reader);
        this.privateFiles.set(job, new LinkageFile());
        return job;
    }
    // Retain the actual backing segments across logout. No file extraction,
    // host linker or second executable image is needed to start a reader.
    mount(...names) {
        const owner = this.manager;
        if (!owner || owner.status !== 'input' || !names.length || new Set(names).size !== names.length)
            throw Error('Expected a stopped manager and distinct public files');
        this.flush(owner);
        const bytes = owner.memory, dir = new DataView(bytes.buffer, bytes.byteOffset);
        let object = programBase, library = first;
        const parts = [], files = [];
        for (const name of names) {
            const compiler = name === '#IMP918';
            if (!compiler && !/^[A-Z0-9]{1,8}$/.test(name))
                throw Error('Invalid file name');
            let slot = index;
            const limit = index + 24 * count;
            if (compiler)
                slot = limit + 72;
            else
                for (; slot < limit; slot += 24) {
                    if (bytes[slot] === name.length && new TextDecoder().decode(bytes.subarray(slot + 1, slot + 1 + name.length)) === name)
                        break;
                }
            const lib = bytes[slot + 15] === 76;
            if (!compiler && (slot === limit || (!lib && bytes[slot + 15] !== 79)))
                throw Error('Public object missing');
            const pages = dir.getUint32(slot + 16);
            if (pages !== 16 && pages !== 32)
                throw Error('Unexpected extent');
            const size = pages * 4096, block = parts.length * segment;
            if (lib)
                library += size;
            else
                object += size;
            if (library > programBase || object > 48 * segment)
                throw Error('Public segment limit');
            files.push({ name, lib, block, size, slot: files.length * entrySize });
            if (compiler) {
                if (names.length !== 1 || bytes[slot] !== name.length ||
                    new TextDecoder().decode(bytes.subarray(slot + 1, slot + 1 + name.length)) !== name ||
                    dir.getUint32(slot + 20) !== compilerBase || pages !== 32)
                    throw Error('Expected the two-segment system compiler');
                for (let i = 0; i < size; i += segment)
                    parts.push(bytes.subarray(compilerBase + i, compilerBase + i + segment));
            }
            else {
                for (let i = 0; i < pages; i += 16) {
                    if (slot < index || slot >= limit || (slot - index) % 24)
                        throw Error('Invalid file chain');
                    const start = dir.getUint32(slot + 20);
                    if (start !== (48 + (slot - index) / 24) * segment)
                        throw Error('Invalid backing address');
                    parts.push(bytes.subarray(start, start + segment));
                    slot = dir.getUint16(slot + 10);
                }
                if (slot)
                    throw Error('Invalid file chain');
            }
            const length = new DataView(parts[block >>> 16].buffer, parts[block >>> 16].byteOffset).getUint32(0);
            if (length < 64 || length > size)
                throw Error('Invalid program length');
        }
        this.endTerminal(owner);
        this.manager = undefined;
        this.files = files;
        this.store.segments.push(...parts);
        this.cpu.memory.fill(0, directory, directory + 4096);
        for (const f of files) {
            if (f.name === '#IMP918')
                this.compiler = f;
            const id = new TextEncoder().encode('MANAGR.' + f.name);
            const p = directory + f.slot;
            this.cpu.memory[p] = id.length;
            this.cpu.memory.set(id, p + 1);
            this.view475.setUint32(p + 20, f.size / segment);
            this.view475.setUint32(p + 24, f.lib ? 40 : 44);
            this.view475.setUint32(p + 28, f.lib ? 44 : f === this.compiler ? 46 : 48);
        }
    }
    get readers() {
        return this.files.reduce((n, f) => n + this.readersOf(f.name), 0);
    }
    connected(job) {
        return this.files.some(f => this.cpu.memory[directory + f.slot + 16 + this.reader(job)] !== 0);
    }
}
