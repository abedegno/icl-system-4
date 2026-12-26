import { StateMachine } from './states.js?v=4cb6e44dfc8b';
import { placeIMP, put } from './resident.js?v=21dc192e8524';
const s = 24576, list = 32768, stride = 2048, size = 4096, scratch = 61440, frames = 65536;
const stateNames = ['invalid', 'asleep', 'active', 'core', 'held', 'run'];
// Whitfield & Wight (1973), Table 4. Milliseconds throughout. The four
// transitions are core exhaustion, time exhaustion, next smaller and sleep.
const categories = [
    [1, 44, 1000, 125, 14, 13, 9, 11],
    [1, 13, 1000, 500, 3, 2, 0, 2],
    [1, 26, 1000, 500, 4, 3, 2, 3],
    [2, 39, 1000, 500, 4, 4, 3, 4],
    [1, 13, 1000, 500, 8, 6, 0, 5],
    [1, 13, 2000, 500, 9, 7, 0, 5],
    [2, 13, 5000, 500, 10, 7, 0, 5],
    [1, 26, 1000, 500, 11, 9, 5, 8],
    [2, 26, 2000, 500, 12, 10, 6, 8],
    [3, 26, 5000, 500, 13, 10, 7, 8],
    [2, 39, 1000, 500, 14, 12, 8, 11],
    [2, 39, 3000, 500, 14, 13, 9, 11],
    [4, 39, 7500, 750, 15, 13, 10, 11],
    [3, 52, 2000, 500, 14, 15, 12, 11],
    [4, 52, 7500, 750, 15, 15, 13, 11],
];
function check(n, min, max) {
    if (!Number.isInteger(n) || n < min || n > max)
        throw RangeError('Invalid residence parameter');
    return n;
}
// E8/E9 use a private physical P2 configuration. The guest owns all queue,
// site and page decisions. The host initiates events, supplies disc/drum
// channels and exposes the resident pages to the simulated user workload.
export class Residency {
    profile;
    cpu = new StateMachine({ bytes: new Uint8Array(), codeEnd: 0 }, 0xc0000);
    v = new DataView(this.cpu.memory.buffer);
    drum;
    unit;
    transfers = [];
    constructor(object, profile) {
        this.profile = profile;
        check(profile.jobs.length, 1, 8);
        this.drum = new Uint8Array(check(profile.drum, 1, 1016) * size);
        this.unit = placeIMP(this.cpu.memory, object, 4096);
        put(this.cpu.memory, 1024, ' PC 0,4');
        put(this.cpu.memory, this.unit.perm + 2300, ' BCR 15,15');
        this.cpu.scratch[37] = 0x02000000;
        for (let p = 4096; p < scratch; p += 512)
            this.cpu.store.storageKey(p, false, 0x20);
        this.v.setInt32(s + 16, this.process(profile.jobs.length));
        this.v.setInt32(s + 24, check(profile.core, 1, 176));
        this.v.setInt32(s + 28, profile.drum);
        this.v.setInt32(s + 32, 32767);
        this.v.setInt32(s + 36, 32767);
        if (profile.table4) {
            this.v.setInt32(s + 64, 1);
            this.v.setInt32(s + 72, profile.core);
            categories.forEach((row, i) => row.forEach((value, j) => this.v.setInt32(30000 + (i + 1) * 32 + j * 4, value)));
            // Table 5 supplies frequencies. This sequence is a local realization.
            for (let i = 0; i < 32; i++)
                this.v.setUint8(30720 + i, i === 31 ? 4 : i % 16 === 14 ? 3 : i % 4 === 1 ? 2 : 1);
        }
        profile.jobs.forEach((job, i) => {
            const proc = this.process(i + 1);
            const count = check(job.image.length / size, 1, 62);
            this.v.setInt32(proc, 1);
            const cat = profile.table4 ? (job.demon ? 2 : 1) : 0;
            this.v.setInt32(proc + 36, cat);
            this.v.setInt32(proc + 4, cat ? categories[cat - 1][0] : check(job.priority ?? 1, 1, 32766));
            this.v.setInt32(proc + 12, count);
            this.v.setInt32(proc + 16, Number(!!job.shortJob));
            this.v.setInt32(proc + 28, check(job.coreMask ?? 255, 1, 0xffffffff));
            this.v.setInt32(proc + 32, check(job.activeMask ?? 65535, 1, 0xffffffff));
            const wanted = job.initial ?? Array.from({ length: count }, (_, i) => i);
            if (cat && (!wanted.includes(0) || new Set(wanted).size > categories[cat - 1][1]))
                throw Error('Initial category needs a master page and a fitting working set');
            for (const page of wanted) {
                const t = this.page(i + 1, page);
                this.v.setInt32(t + 16, 1);
                this.v.setInt32(t + 20, 1);
            }
        });
    }
    word(at) {
        return this.v.getInt32(at);
    }
    process(id) {
        return list + (check(id, 1, this.profile.jobs.length) - 1) * stride;
    }
    page(id, page) {
        const p = this.process(id);
        return p + 64 + 32 * check(page, 0, this.word(p + 12) - 1);
    }
    id(proc) {
        return check((proc - list) / stride + 1, 1, this.profile.jobs.length);
    }
    channel(data, address, direction, selector) {
        const op = this.cpu.store.transfer({ data, address, direction, selector, key: 2 });
        if (op.error || op.count !== size)
            throw Error('Incomplete storage transfer');
    }
    completion() {
        const op = check(this.word(s + 52), 1, 6), proc = this.word(s + 56), id = this.id(proc), t = this.word(s + 60);
        if (op === 5) {
            this.transfers.push({ id, page: -1, op: 'CONFIRM' });
            this.profile.confirm?.(id);
        }
        else {
            const page = check((t - proc - 64) / 32, 0, this.word(proc + 12) - 1);
            const at = (check(this.word(t), 1, this.profile.drum) - 1) * size;
            const drum = this.drum.subarray(at, at + size);
            if (op === 1 || op === 4) {
                const disc = this.profile.jobs[id - 1].image.subarray(page * size, (page + 1) * size);
                // DRUMDISC uses one reserved core page in this configuration.
                this.channel(op === 1 ? disc : drum, scratch, 'in', op === 1 ? 290 : 289);
                this.channel(op === 1 ? drum : disc, scratch, 'out', op === 1 ? 289 : 290);
            }
            else {
                const frame = frames + (check(this.word(t + 4), 1, this.profile.core) - 1) * size;
                if (op === 6)
                    this.channel(this.profile.jobs[id - 1].image.subarray(page * size, (page + 1) * size), frame, 'in', 290);
                else
                    this.channel(drum, frame, op === 2 ? 'in' : 'out', 289);
            }
            this.transfers.push({
                id,
                page,
                op: ['', 'TOACTIVE', 'TOCORE', 'FROMCORE', 'FROMACTIVE', '', 'DISC TO CORE'][op],
            });
        }
        this.v.setInt32(s + 52, 0);
    }
    event(operation, id, argument = 0) {
        const p = this.process(id), { cpu, unit } = this;
        this.v.setInt32(s, operation);
        this.v.setInt32(s + 4, p);
        this.v.setInt32(s + 8, argument);
        cpu.monitor(1024);
        cpu.scratch[38] = unit.code;
        cpu.bank(2).set([unit.code, unit.stack, unit.perm, unit.global], 10);
        cpu.step();
        const initial = cpu.steps;
        while (cpu.pc !== unit.perm + 24) {
            if (cpu.state !== 2 || cpu.paged || cpu.steps - initial > 2000000)
                throw Error('Resident storage service failed');
            if (cpu.pc === unit.perm + 2300)
                this.completion();
            cpu.step();
        }
        const error = this.word(s + 12);
        if (error === 4)
            throw RangeError('Page outside Claimed Memory');
        if (error)
            throw Error('Storage PROTECT ' + error);
    }
    wake(id) {
        this.event(1, id);
    }
    sleep(id, short = false) {
        this.event(short ? 3 : 2, id);
    }
    fault(id, page) {
        this.event(4, id, check(page, 0, 4095));
    }
    strobe(id) {
        this.event(5, id);
    }
    checkpoint(id) {
        this.event(6, id);
    }
    withdraw(id) {
        this.event(7, id);
    }
    expire(id) {
        this.event(8, id);
    }
    underused(id) {
        if (!this.profile.table4)
            throw Error('No category table');
        this.event(9, id);
    }
    category(id) {
        const number = this.word(this.process(id) + 36);
        if (!number)
            return undefined;
        const at = 30000 + 32 * number;
        return {
            number,
            priority: this.word(at),
            core: this.word(at + 4),
            restMs: this.word(at + 8),
            lookMs: this.word(at + 12),
        };
    }
    get counts() {
        return {
            core: this.word(s + 24),
            drum: this.word(s + 28),
            requiredCore: this.word(s + 32),
            requiredDrum: this.word(s + 36),
        };
    }
    state(id) {
        return stateNames[this.word(this.process(id))];
    }
    get runQueue() {
        return this.profile.jobs
            .map((_, i) => i + 1)
            .filter((id) => this.state(id) === 'run')
            .sort((a, b) => this.word(this.process(a) + 8) - this.word(this.process(b) + 8));
    }
    sites(id, page) {
        const t = this.page(id, page);
        return { drum: this.word(t), core: this.word(t + 4), history: this.word(t + 24) };
    }
    access(id, page, write) {
        const t = this.page(id, page), site = this.word(t + 4);
        if (this.state(id) !== 'run' || !site)
            throw Error('Page is not resident');
        this.v.setInt32(t + 28, 1);
        if (write)
            this.v.setInt32(t + 8, 1);
        const address = frames + (site - 1) * size;
        return this.cpu.memory.subarray(address, address + size);
    }
    write(id, page, bytes, offset = 0) {
        check(offset, 0, size - bytes.length);
        this.access(id, page, true).set(bytes, offset);
    }
    read(id, page) {
        return this.access(id, page, false).slice();
    }
}
