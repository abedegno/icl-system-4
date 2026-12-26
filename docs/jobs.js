import { compile918 } from './imp-self.js?v=742307057054';
import { base, frame, gla, origin } from './imp-object.js?v=28ed70b6e809';
import { programMemory } from './paged-imp.js?v=e5fa16647927';
import { TimeShare } from './timeshare.js?v=bfdeac7d6b9b';
import { statsOffset } from './core.js?v=b1c106de99cd';
import { assemble } from './usercode.js?v=3aef9db61412';
const request = 73728, users = 77824, problems = 81920, table = 86016;
// F3.0, Small Local Memory. Sizes and offsets are reconstruction choices.
const fields = [
    160,
    128,
    128, // Control, Run, Meter
    256,
    256, // Core and Active Maps
    64,
    256,
    256,
    128,
    128, // Secondary segment and page, claimed blocks, work and clean
    128,
    128,
    128,
    64,
    64, // Problem maps, remote addresses, local free and remote moved lists
    256,
    256, // Service Record and Service Mask
];
const actions = ['', 'CREATOR1', 'CREATOR2', 'DESTROYER2', 'DESTROYER1', 'LOGOUT'];
const reasons = [
    '',
    'Credentials',
    'Problem unavailable',
    'Console busy',
    'No capacity',
    'Table full',
    'Not online',
];
export const compileJobs = (source) => compile918(source);
function number(value, min = 0) {
    if (!Number.isInteger(value) || value < min || value > 16)
        throw Error('Expected a number from ' + min + ' to 16');
    return value;
}
function field(bytes, offset, text) {
    if (!/^[ -~]{1,15}$/.test(text))
        throw Error('Expected 1 to 15 printable ASCII characters');
    bytes[offset] = text.length;
    bytes.set(new TextEncoder().encode(text), offset + 1);
}
// A paged Executive process. Only the transport uses the emulator's
// terminal wait convention. G1 policy runs in jobs.txt on the 4/75.
export class JobsExecutive {
    system;
    process;
    events = [];
    completed = [];
    running = new Map();
    saved = new Map();
    programs;
    constructor(code, config, system = new TimeShare(2048, 32)) {
        this.system = system;
        number(config.users.length, 1);
        number(config.problems.length, 1);
        if (new Set(config.users.map((u) => u.name)).size !== config.users.length ||
            new Set(config.problems.map((p) => p.name)).size !== config.problems.length)
            throw Error('Duplicate user or Problem');
        const space = programMemory(code), v = new DataView(space.buffer);
        space.set(assemble(` LM 10,13,520
 BCR 15,10
 ORG 8
 DC F'${origin}'
 DC F'${frame}'
 DC F'${base}'
 DC F'${gla}'`).bytes, 512);
        config.users.forEach(({ name, password }, i) => {
            field(space, users + 32 * i, name);
            field(space, users + 32 * i + 16, password);
        });
        this.programs = config.problems.slice();
        this.programs.forEach((p, i) => {
            const d = problems + 256 * i;
            field(space, d, p.name);
            let mask = 0;
            for (const name of p.users) {
                const u = config.users.findIndex((x) => x.name === name);
                if (u < 0)
                    throw Error('Unknown Problem user');
                mask |= 1 << u;
            }
            v.setUint32(d + 16, mask);
            [origin, frame, base, gla].forEach((r, j) => v.setUint32(d + 64 + 4 * j, r));
            // Local Problem map identifies code and globals. No remote sections.
            [origin, p.program.sections[0].length, gla, p.program.sections[1].length].forEach((r, j) => v.setUint32(d + 88 + 4 * j, r));
            let offset = 0;
            fields.forEach((size, j) => {
                v.setUint32(d + 120 + 8 * j, offset);
                v.setUint32(d + 124 + 8 * j, size);
                offset += size;
            });
        });
        v.setUint32(table + 896, number(config.maxOnline));
        v.setUint32(table + 900, number(config.maxBatch));
        this.process = system.attachTerminal({ space, services: new Uint8Array() });
    }
    read(at, size) {
        const data = new Uint8Array(size);
        this.system.transfer(this.process, at, data);
        return new DataView(data.buffer);
    }
    slots(state) {
        const rows = this.read(table, 512), ids = [];
        for (let p = 0; p < 512; p += 32)
            if (rows.getInt32(p + 4) === state)
                ids.push(rows.getInt32(p));
        return ids;
    }
    get online() {
        return this.slots(2);
    }
    get offline() {
        return this.slots(1);
    }
    login(consoleNumber, name, password, problem) {
        return this.send(1, number(consoleNumber, 1), name, password, problem);
    }
    batch(name, password, problem) {
        return this.send(2, 0, name, password, problem);
    }
    terminate(id) {
        if (!Number.isInteger(id) || id < 1 || id > 0x7fffffff)
            throw Error('Invalid process number');
        return this.send(3, id);
    }
    overload(maxOnline) {
        return this.send(4, number(maxOnline));
    }
    reschedule(maxOnline) {
        return this.send(5, number(maxOnline));
    }
    send(cmd, arg, name, password, problem) {
        const bytes = new Uint8Array(128), v = new DataView(bytes.buffer);
        v.setInt32(0, cmd);
        v.setInt32(4, arg);
        if (name !== undefined)
            field(bytes, 32, name);
        if (password !== undefined)
            field(bytes, 48, password);
        if (problem !== undefined)
            field(bytes, 64, problem);
        this.system.transfer(this.process, request, bytes, true);
        this.system.wakeTerminal(this.process);
        const reply = this.read(request, 640);
        if (reply.getInt32(0) || reply.getInt32(28) > 32)
            throw Error('JOBS transport error');
        const late = [];
        for (let i = 0; i < reply.getInt32(28); i++) {
            const at = 128 + 16 * i;
            this.handoff(late, reply.getInt32(at), reply.getInt32(at + 4), reply.getInt32(at + 8), reply.getInt32(at + 12));
        }
        for (const id of late)
            if (!this.send(6, id).ok)
                throw Error('Late PROGTERM failed');
        const reason = reasons[reply.getInt32(8)];
        if (reason === undefined)
            throw Error('Unknown JOBS response');
        return { ok: !reason, id: reply.getInt32(12), reason };
    }
    // P2 admission and removal use the existing Usercode paths. A
    // temporary removal preserves the interrupted image and register bank.
    handoff(late, code, id, index, master) {
        const sys = this.system;
        this.events.push({ action: actions[code], id });
        if (code === 2) {
            const resume = this.saved.get(id);
            const p = this.programs[index];
            const run = this.read(master, 16).getUint32(8);
            const registers = this.read(run, 128);
            const child = sys.submit(p.name, p.program);
            const memory = sys.cpu.memory, view = new DataView(memory.buffer);
            memory.set(new Uint8Array(registers.buffer, 0, 96), child.record + 24);
            if (resume) {
                memory.set(new Uint8Array(registers.buffer, 96, 16), child.record + 8);
                memory.set(new Uint8Array(registers.buffer, 112, 5), child.record + 120);
                view.setUint32(child.record + statsOffset + 44, registers.getUint32(120));
                child.memory = resume.image;
                child.terminal.set(resume.terminal);
                this.saved.delete(id);
            }
            else {
                view.setUint32(child.record + 16, registers.getUint32(40));
            }
            this.running.set(id, child);
        }
        if (code === 3) {
            const child = this.running.get(id);
            if (!child)
                throw Error('DESTROYER2 missing process');
            if (child.status === 'ready') {
                if (this.offline.includes(id)) {
                    sys.control(child, 'hold');
                    const run = this.read(master, 16).getUint32(8);
                    const state = new Uint8Array(128), memory = sys.cpu.memory, r = child.record;
                    state.set(memory.subarray(r + 24, r + 120), 0);
                    state.set(memory.subarray(r + 8, r + 24), 96);
                    state.set(memory.subarray(r + 120, r + 125), 112);
                    state.set(memory.subarray(r + statsOffset + 44, r + statsOffset + 48), 120);
                    sys.transfer(this.process, run, state, true);
                    this.saved.set(id, {
                        image: child.memory,
                        terminal: child.terminal.slice(),
                    });
                }
                sys.control(child, 'cancel');
            }
            else if (this.offline.includes(id)) {
                if (child.status !== 'finished')
                    throw Error(child.error || 'Unexpected child status');
                this.completed.push({ id, output: child.output });
                late.push(id);
            }
            this.running.delete(id);
        }
        if (code === 4)
            this.saved.delete(id);
    }
    run() {
        const results = this.completed.splice(0);
        while (this.running.size) {
            const complete = [...this.running].find(([, job]) => job.status !== 'ready');
            if (!complete) {
                if (!this.system.runSlice())
                    throw Error('No runnable process');
                continue;
            }
            const [id, job] = complete;
            if (job.status !== 'finished')
                throw Error(job.error || 'Abnormal process exit');
            results.push({ id, output: job.output });
            if (!this.terminate(id).ok)
                throw Error('PROGTERM failed');
        }
        return results;
    }
}
