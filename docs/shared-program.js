// A separate two-login machine. The pack holds one public PACKOBJ file.
// The local file-store channel uses the same frame allocator as BASEFILE.
import { TimeShare } from './timeshare.js?v=8986a9dae84f';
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
const end = programBase + 2 * 65536;
// Shared directory: counted owner.name, reader bytes, segment count.
// CLAIM belongs to the process's Director. D169 takes the segment and
// mode halfwords at 28 and 30, D170 returns the position and length.
const services = assemble(directorSource.replace(' LH 11,BLOCK\n LA 12,240', ' LH 11,BLOCK\n B PUBPROG\nNORMAL LA 12,240') + interrupts220 + `
 ORG 6000
PUBPROG CLI BLOCK+1,169
 BE OPENPUB
 CLI BLOCK+1,170
 BNE NORMAL
 CLI PARAM,8
 BNH NORMAL
 L 6,SHAREDIR
 CLC PARAM(16),0(6)
 BNE TWO
 CLI CLAIM,1
 BNE TWO
 L 5,READER
 AR 5,6
 MVI 16(5),0
 MVI CLAIM,0
 LA 4,44
 ST 4,PARAM+4
 MVC PARAM+8(4),20(6)
 B OK
OPENPUB CLI PARAM,8
 BNH NORMAL
 L 6,SHAREDIR
 CLC PARAM(16),0(6)
 BNE THREE
 CLC PARAM+16(4),READONLY
 BNE INVALID
 CLI CLAIM,0
 BNE FIVE
 L 5,READER
 AR 5,6
 MVI 16(5),1
 MVI CLAIM,1
 MVC PARAM+4(4),20(6)
 B OK
READONLY DC X'002C0006'
SHAREDIR DC F'233472'
READER DS F
CLAIM DS F`, undefined, 8192);
const offset = (name) => services.symbols.get(name) - services.symbols.get('SUPERV');
const claim = offset('CLAIM');
export class SharedProgram extends TimeShare {
    store;
    view475;
    manager;
    logins = 0;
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
        let active;
        cpu.startDevice = selector => {
            if (selector !== 296 || cpu.state !== 2)
                return channel(selector);
            const at = view.getUint32(q('FAULT'));
            if (!active || at < programBase || at >= end)
                return 1;
            const frame = disc.fault(at - programBase, old => {
                clear(programBase + old);
                paging.flush();
            });
            map(at, frame);
            return 0;
        };
        this.mapResident = job => {
            if (!this.extent)
                return () => { };
            active = job;
            map(alias, directory);
            const connectedBytes = this.connected(job) ? this.extent : 0;
            for (let p = 0; p < connectedBytes; p += 4096) {
                const frame = disc.frame(p);
                if (frame !== undefined)
                    map(programBase + p, frame);
            }
            paging.guard = (at, write) => {
                if ((at >>> 12) === (alias >>> 12) || (at >>> 12) === 16) {
                    if (!memory[supervisor.k('ACTIVE')])
                        throw Error('Protected Director page');
                }
                if (at < programBase || at >= end)
                    return;
                if (write || at >= programBase + this.extent || !memory[job.directorFrame + claim])
                    throw Error('Shared program connection violation');
            };
            return () => {
                // A rejected store terminates the process before its IMP UNLOAD.
                // Do not leave a dead reader in the public directory.
                if (!job.record) {
                    memory[directory + 16 + job.terminal[offset('READER') + 3]] = 0;
                    job.terminal[claim] = 0;
                }
                active = undefined;
                paging.guard = undefined;
                clear(alias);
                for (let p = 0; p < this.extent; p += 4096)
                    clear(programBase + p);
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
        if (this.logins >= 2)
            throw Error('Both program reader slots are occupied');
        const director = services.bytes.slice(services.symbols.get('SUPERV'));
        new DataView(director.buffer).setUint32(offset('READER'), this.logins++);
        const names = offset('SYSNAMES');
        director.set(image.services.subarray(namesAt, namesAt + 128), names);
        return super.attachTerminal({ space: image.space, services: director });
    }
    // Retain the actual backing segments across logout. No file extraction,
    // host linker or second executable image is needed to start a reader.
    mount(name) {
        const owner = this.manager;
        if (!owner || owner.status !== 'input' || !/^[A-Z0-9]{1,8}$/.test(name))
            throw Error('Expected a stopped manager and one public program name');
        this.flush(owner);
        const bytes = owner.memory, dir = new DataView(bytes.buffer, bytes.byteOffset);
        const parts = [];
        let slot = index;
        for (; slot < index + 24 * count; slot += 24) {
            if (bytes[slot] === name.length && new TextDecoder().decode(bytes.subarray(slot + 1, slot + 1 + name.length)) === name)
                break;
        }
        if (slot === index + 24 * count || bytes[slot + 15] !== 79)
            throw Error('Public object missing');
        const pages = dir.getUint32(slot + 16);
        if (pages !== 16 && pages !== 32)
            throw Error('Unexpected extent');
        for (let i = 0; i < pages; i += 16) {
            if (slot < index || slot >= index + 24 * count || (slot - index) % 24)
                throw Error('Invalid file chain');
            const at = dir.getUint32(slot + 20);
            if (at !== (48 + (slot - index) / 24) * segment)
                throw Error('Invalid backing address');
            parts.push(bytes.subarray(at, at + segment));
            slot = dir.getUint16(slot + 10);
        }
        const size = new DataView(parts[0].buffer, parts[0].byteOffset).getUint32(0);
        if (slot || size < 64 || size > parts.length * segment)
            throw Error('Invalid program length');
        this.endTerminal(owner);
        this.manager = undefined;
        this.store.segments.push(...parts);
        const id = new TextEncoder().encode('MANAGR.' + name);
        this.cpu.memory[directory] = id.length;
        this.cpu.memory.set(id, directory + 1);
        this.view475.setUint32(directory + 20, parts.length);
    }
    get readers() {
        return this.cpu.memory[directory + 16] + this.cpu.memory[directory + 17];
    }
    connected(job) { return job.terminal[claim] === 1; }
}
