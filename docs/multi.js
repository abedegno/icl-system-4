import { count, index } from './terminal-layout.js?v=3158aba322a6';
import { TimeShare } from './timeshare.js?v=8986a9dae84f';
import { placeIMP, mainCode, mainPerm, put, protectMain } from './resident.js?v=4752d5ca0982';
import { compile918 } from './imp-self.js?v=10955a35fd7b';
import { supervisor } from './paged-imp.js?v=796b1f63c0bb';
import { timePage } from './core.js?v=02516c7b6982';
import { q } from './runq.js?v=877b82898e0f';
import { volume } from './terminal-volume.js?v=beb13f2c094b';
import { Terminal } from './terminal.js?v=2aef10b5581e';
const area = 0x30000, dir = 0x35000, gate = 0x2f000;
const { k } = supervisor;
export function compileSystem(main, files) {
    return { main: compile918(main), files: compile918(files) };
}
export class MultiSystem extends TimeShare {
    code;
    mainArea = new DataView(this.cpu.memory.buffer, area, 4096);
    pages = new Map();
    discPage(job, at) {
        if (job.resident && sharedPage(at)) {
            if (!this.pages.has(at))
                this.pages.set(at, new Uint8Array(4096));
            return this.pages.get(at);
        }
        return super.discPage(job, at);
    }
    prepareActivity(owner) {
        // Publish shared pages before another login runs. Private console
        // pages remain eligible for the normal replacement policy.
        this.unmapFiles(owner, sharedPage);
    }
    sync(job) {
        // IMPI shares the login record. Do not remove a running activity
        // from the queue at a console boundary.
        if (job.status === 'activity')
            return;
        // A parent blocked on an interactive child still owns shared index pages.
        // Preserve the child wait across the flush so P2 can deliver its notice.
        const child = job.status === 'child';
        if (!child && job.status !== 'input')
            throw Error('Session has not returned to its prompt');
        this.flush(job);
        this.cpu.memory[job.record + 125] = child ? 4 : 3;
    }
    constructor(code, saved) {
        super(2048, 32);
        this.code = code;
        for (const [at, raw] of saved?.pages ?? []) {
            if (!Number.isInteger(at) || at % 4096 || !sharedPage(at) || this.pages.has(at))
                throw Error('Invalid volume page');
            const page = Uint8Array.from(atob(raw), (c) => c.charCodeAt(0));
            if (page.length !== 4096)
                throw Error('Invalid page length');
            this.pages.set(at, page);
        }
        for (const id of [1, 2]) {
            this.mainArea.setInt32(master(id) + 12, saved?.completed[id - 1] ?? 0);
            if (saved?.pending?.id === id)
                this.mainArea.setInt32(master(id) + 52, saved.pending.serial);
        }
        const mem = this.cpu.memory;
        // EMAP p.233. Only the resident profile reserves these virtual pages.
        // Keep the volatile claim table out of both the disc and child mappings.
        this.mapResident = () => {
            const pt = new DataView(mem.buffer), entry = timePage(0x39);
            const previous = pt.getUint32(entry);
            pt.setUint32(entry, supervisor.present(0x39, 0x31000));
            this.cpu.paging.guard = (address, write) => {
                if ((address >= dir && address < 0x3a000) || (address >= 65536 && address < 69632)) {
                    if (!mem[k('ACTIVE')])
                        throw Error('User access to Director ' + address.toString(16) + ' PC ' + this.cpu.pc.toString(16));
                    if (write && address >= dir && address < dir + 4096)
                        throw Error('Write to Director code');
                }
            };
            return () => {
                this.cpu.paging.guard = undefined;
                pt.setUint32(entry, previous);
                this.cpu.paging.flush();
            };
        };
        placeIMP(mem, code.main, mainCode);
        protectMain(this);
        this.mainArea.setUint32(112, 1);
        for (let p = area; p < area + 4096; p += 512)
            this.cpu.store.storageKey(p, false, 0x20);
        // Only the terminal path changes. Keep child exits, clock and page
        // faults on the normal SWITCH3 paths. P3 R6 is P2's saved counter.
        new DataView(mem.buffer).setUint32(k('TERMPTR'), gate);
        put(mem, k('TERMSVC'), ` L 14,${k('TERMPTR') - k('HERE')}(12)
 BCR 15,14`);
        put(mem, gate, ` BALR 12,0
HERE EQU *
 USING HERE,12
 L 14,CURRENT
 L 14,0(14)
 CLI 126(14),1
 BC 7,ERROR
 LA 15,254
 CR 13,15
 BC 8,DIRECT
 LA 15,253
 CR 13,15
 BC 7,ERROR
 L 6,MAIN
 PC RETURN,4
RETURN L 14,AREA
 L 15,4(14)
 LTR 15,15
 BC 7,ERROR
 L 14,CURRENT
 L 14,0(14)
 MVI 125(14),3
 L 6,GIVE
 L 14,BACK
 PC 0(14),4
DIRECT L 14,CALL
 L 12,BASE
 BCR 15,14
ERROR L 14,FAIL
 BCR 15,14
CURRENT DC F'${q('CURRENT')}'
AREA DC F'${area}'
MAIN DC F'${mainPerm + 2300}'
GIVE DC F'${q('CPUGIVE')}'
BACK DC F'${k('BACK')}'
BASE DC F'${k('HERE')}'
CALL DC F'${k('CALL')}'
FAIL DC F'${k('FAIL')}'`);
        put(mem, mainPerm + 24, ' BC 15,2400(12)');
        put(mem, mainPerm + 2300, ` BALR 12,0
HERE EQU *
 USING HERE,12
 L 1,AREA
 L 2,CURRENT
 L 2,0(2)
 MVC 116(4,1),4(2)
 LM 10,13,REGS
 BCR 15,10
AREA DC F'${area}'
CURRENT DC F'${q('CURRENT')}'
REGS DC F'${mainCode}'
 DC F'${mainCode + 8192}'
 DC F'${mainPerm}'
 DC F'${mainCode + 4096}'
 ORG 100
 PC 0,2`);
    }
    calls(service = 0) {
        return this.jobs.reduce((sum, job) => sum +
            (job.resident
                ? new DataView(job.terminal.buffer, job.terminal.byteOffset).getUint32(service ? 2052 + service * 4 : 2048)
                : 0), 0);
    }
    attachTerminal(image) {
        const { space } = image, services = new Uint8Array(4096);
        services.set(image.services);
        image.services = services;
        if (!this.jobs.length && !this.pages.size) {
            for (let at = 0; at < space.length; at += 4096)
                if (sharedPage(at)) {
                    const page = space.subarray(at, at + 4096);
                    if (page.some(Boolean))
                        this.pages.set(at, page.slice());
                }
        }
        const d = placeIMP(space, this.code.files, dir);
        const sy = volume.symbols;
        // Keep the STDs at the page entrance. Branch to a private IMP routine
        // before the Usercode dispatcher, preserving its REL base on return.
        const entry = 65536;
        const link = 1728;
        put(services, 0, ` BALR 10,0
 BC 15,${link - 2}(10)`);
        put(services, link, ` STD 0,1036
 STD 2,1044
 STD 4,1052
 STD 6,1060
 LM 10,13,${link + 24 - 2}(10)
 BCR 15,10
 ORG 24
 DC F'${d.code}'
 DC F'${d.stack}'
 DC F'${d.perm}'
 DC F'${d.global}'`);
        put(space, d.perm + 24, ' BC 15,2300(12)');
        put(space, d.perm + 2300, ` L 10,2332(12)
 L 4,2336(12)
 L 4,0(4)
 LTR 4,4
 BC 4,16(10)
 BC 15,${sy.REPLY - sy.REL}(10)
 ORG 32
 DC F'${entry + 2}'
 DC F'${dir + 8184}'`);
        // F1.1 service mask. Positions and permission policy are local.
        for (const service of [160, 161, 162, 163, 164, 169, 170, 172, 173, 220, 240, 241, 242, 243])
            services[3200 + service] = 1;
        services[2044] = 1 + this.jobs.length;
        services[sy.SYSNAMES - sy.SUPERV + 6] = 49 + this.jobs.length;
        return super.attachTerminal(image);
    }
}
function sharedPage(at) {
    return (at === 8192 ||
        (at >= 0x20000 && at < 0x34000) ||
        (at >= 48 * 65536 && at < 128 * 65536) ||
        (at >= 1753088 && at < 30 * 65536));
}
const master = (id) => 256 + 64 * id;
const rename = /^RENAME\s+[A-Z0-9]{1,8}\s*,\s*[A-Z0-9]{1,8}$/i;
export class Exchange {
    system;
    terminals;
    pending;
    active = new Set();
    constructor(code, saved) {
        if (saved) {
            if (saved.volume !== 'EMAS475' ||
                !saved.pages.some(([p]) => p === 8192) ||
                saved.logins.length !== 2 ||
                saved.completed.length !== 2 ||
                !saved.completed.every((n) => Number.isSafeInteger(n) && n >= 0 && n < 0x7fffffff))
                throw Error('Invalid system volume');
            const op = saved.pending;
            if (op &&
                (![1, 2].includes(op.id) ||
                    !rename.test(op.line) ||
                    !saved.logins[op.id - 1] ||
                    !Number.isInteger(op.serial) ||
                    op.serial < 1 ||
                    ![0, 1].includes(op.serial - saved.completed[op.id - 1])))
                throw Error('Invalid pending request');
            this.pending = op;
        }
        this.system = new MultiSystem(code, saved);
        this.terminals = [1, 2].map((id) => {
            const t = new Terminal(undefined, false, this.system, 'GUEST' + id);
            this.system.sync(t.director.process);
            if (saved?.logins[id - 1])
                t.phase = 'command';
            return t;
        });
    }
    // The live volume is paged by P2. Save only allocated non-zero pages
    // and the console restart records, never CPU state or a password.
    snapshot() {
        if (this.active.size)
            throw Error('Wait for a command boundary');
        const pages = [];
        for (const [p, data] of this.system.pages) {
            let page = data;
            if (p === index && this.terminals.some((t) => t.pendingOutput)) {
                // A new reservation has no file type until the guest disconnects.
                // Do not persist the transient claim across a cold restart.
                page = data.slice();
                for (let slot = 0; slot < count * 24; slot += 24) {
                    if (!page[slot] || page[slot + 15])
                        continue;
                    const name = String.fromCharCode(...page.subarray(slot + 1, slot + 1 + page[slot]));
                    if (this.terminals.some((t) => t.pendingOutput === name))
                        page.fill(0, slot, slot + 20);
                }
            }
            if (page.some(Boolean))
                pages.push([p, btoa(String.fromCharCode(...page))]);
        }
        return {
            volume: 'EMAS475',
            pages: pages.sort((a, b) => a[0] - b[0]),
            logins: this.terminals.map((t) => t.phase === 'command' || t.phase === 'ecce' || t.phase === 'edit' || t.phase === 'impi'),
            completed: [1, 2].map((id) => this.system.mainArea.getInt32(master(id) + 12)),
            pending: this.pending,
        };
    }
    // A single mutating command owns the common index until its P2 flush.
    // Independent RUN requests may overlap, including their child execution.
    async line(id, line) {
        if (this.pending)
            throw Error('Restart the outstanding request first');
        return this.execute(id, line);
    }
    readers = false;
    async execute(id, line) {
        const t = this.terminals[id - 1];
        if (!t)
            throw Error('Unknown terminal');
        if (t.phase === 'command' && /^INSTALL(?:\s|\()/i.test(line.trim()))
            throw Error('Use the standalone terminal for interpreter replacement');
        const read = (t.phase === 'impi' && !t.pendingOutput) ||
            (t.phase === 'command' && /^RUN(?:\s|\()/i.test(line.trim()));
        if (this.active.has(id) || (this.active.size && !(read && this.readers)))
            throw Error('Index busy');
        this.active.add(id);
        this.readers = read;
        try {
            const signedIn = t.phase === 'command';
            const response = await t.line(line);
            if (signedIn && t.phase === 'name') {
                // F5.8. This Director has just one connection window. The host
                // recognises logout and asks guest DISCONNECT to release it.
                const pointer = new Uint8Array(4);
                this.system.transfer(t.director.process, 1084, pointer);
                const slot = new DataView(pointer.buffer).getUint32(0);
                if (slot) {
                    const name = new Uint8Array(9);
                    this.system.transfer(t.director.process, slot, name);
                    if (t.director.call(170, new TextDecoder().decode(name.slice(1, 1 + name[0]))))
                        throw Error('Failed to release file at logout');
                }
            }
            return response;
        }
        finally {
            this.active.delete(id);
            this.system.sync(t.director.process);
        }
    }
    // Simulate the loss of a console reply on either side of the checkpoint.
    async interruptRename(id, line, after) {
        const t = this.terminals[id - 1];
        if (!t || t.phase !== 'command' || this.active.size || this.pending || !rename.test(line))
            throw Error('Enter RENAME old,new at a command prompt');
        const area = this.system.mainArea, at = master(id);
        const serial = area.getInt32(at + 12) + 1;
        this.pending = { id, serial, line };
        // Both cases execute the actual rename. Cut before the disc commit by
        // restarting with the previous complete set of pages and the request.
        const before = after ? undefined : this.snapshot();
        area.setInt32(at + 8, serial);
        try {
            await this.execute(id, line);
        }
        catch (error) {
            this.pending = undefined;
            area.setInt32(at + 8, 0);
            area.setInt32(at + 12, serial - 1);
            throw error;
        }
        if (area.getInt32(at + 12) !== serial)
            throw Error('Missing guest checkpoint');
        return before ?? this.snapshot();
    }
    async restart() {
        if (!this.pending)
            return 'Both terminals attached';
        const { id, serial, line } = this.pending, at = master(id);
        const area = this.system.mainArea;
        const action = area.getInt32(at + 56);
        if (action === 1) {
            area.setInt32(at + 8, serial);
            await this.execute(id, line);
        }
        else if (action !== 2)
            throw Error('Missing DISCSTART decision');
        if (area.getInt32(at + 12) !== serial)
            throw Error('Missing recovered checkpoint');
        this.pending = undefined;
        return (action === 1 ? 'Replayed' : 'Already saved') + ' · ' + line;
    }
}
