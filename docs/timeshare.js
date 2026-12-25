import { compilerTask, compile918, checkCompilerSource } from './imp-self.js?v=cdec191c3319';
import { programMemory, supervisor } from './paged-imp.js?v=3a8d067770de';
import { ActiveStore } from './storage.js?v=3f0f46a9d9f1';
import { flags, StateMachine } from './states.js?v=afa6e23e9d9a';
import { coldBoot } from './reloader.js?v=f255cb6fa0f2';
import { processDisc } from './process.js?v=45a1c01c2878';
import { base } from './imp-object.js?v=d5d6f450fa05';
import { frameMap, statsOffset, staging } from './core.js?v=947fc213c08f';
import { queue, queueBase, records, stride, q } from './runq.js?v=bae8d9cfa297';
const { boot, bootProgram, kernel, support, gateAt, dirFrame, dirVirtual, st, pt, k, d } = supervisor;
const pageSize = 4096, firstFrame = 9;
export class Process {
    id;
    name;
    rebuild;
    compileOnly = false;
    status = 'ready';
    error = '';
    instructions = 0;
    userInstructions = 0;
    slices = 0;
    faults = 0;
    evictions = 0;
    pruned = 0;
    writebacks = 0;
    clock = 0;
    calls = 0;
    record = 0;
    waits = 0;
    waiting = false;
    director = false;
    terminal = new Uint8Array(pageSize);
    memory;
    compiler;
    result;
    get output() {
        const n = new DataView(this.terminal.buffer).getUint32(d('OUT') - dirFrame) - 0x10800;
        return new TextDecoder().decode(this.terminal.slice(2048, 2048 + Math.max(0, Math.min(n, 2048))));
    }
    constructor(id, name, source, input, pagedCompiler) {
        this.id = id;
        this.name = name;
        if (input.length > 512 || /[^\x00-\x7f]/.test(input))
            throw Error('Input must be up to 512 ASCII characters');
        this.rebuild = source instanceof Uint8Array;
        if (typeof source === 'object' && 'sections' in source)
            this.memory = programMemory(source);
        else if (pagedCompiler || typeof source !== 'string') {
            this.compiler = compilerTask(source);
            this.memory = this.compiler.memory;
        }
        else
            this.memory = programMemory(compile918(source));
        this.terminal.set(support.bytes);
        this.terminal.set(new TextEncoder().encode(input), 1024);
        new DataView(this.terminal.buffer).setUint32(d('ENDIN') - dirFrame, 66560 + input.length);
    }
}
export class TimeShare {
    quantum;
    cpu = new StateMachine({ bytes: new Uint8Array(), codeEnd: k('EXIT') }, 0x40000);
    view = new DataView(this.cpu.memory.buffer);
    jobs = [];
    capacity;
    get frames() {
        const v = this.view;
        return Array.from({ length: this.capacity }, (_, i) => {
            const slot = frameMap + 32 * i, owner = v.getUint32(slot);
            if (!owner)
                return undefined;
            return {
                job: this.jobs[v.getUint32(owner + 4) - 1],
                page: v.getUint32(slot + 4) >>> 12,
                last: v.getUint32(slot + 24),
                history: v.getUint32(slot + 20),
                dirty: !!v.getUint8(slot + 28),
            };
        });
    }
    template;
    storage;
    tick = 0;
    events = [];
    slices = 0;
    constructor(quantum = 32, capacity = 8, drumPages = 0) {
        this.quantum = quantum;
        if (!Number.isInteger(quantum) ||
            quantum < 1 ||
            quantum > 10000 ||
            !Number.isInteger(capacity) ||
            capacity < 4 ||
            capacity > 48)
            throw Error('Invalid quantum or frame count');
        this.capacity = capacity;
        const { cpu, view } = this;
        cpu.memory.set(kernel.bytes, gateAt);
        cpu.memory.set(queue.bytes, queueBase);
        view.setUint32(k('GIVEPC'), q('CPUGIVE'));
        view.setUint32(k('WAITPC'), q('WAIT'));
        view.setUint32(k('TIMER'), q('TIMELEFT'));
        view.setUint32(k('CURPTR'), q('CURRENT'));
        view.setUint32(q('QUANTUM'), quantum);
        cpu.scratch[0] = (127 << 24) | st;
        cpu.scratch[4] = k('PAGEIN');
        view.setUint32(k('TURNPC'), q('PAGETURN2'));
        view.setUint32(q('NFRAME'), capacity);
        for (let i = 0; i < capacity; i++)
            view.setUint32(frameMap + 32 * i + 8, (firstFrame + i) * pageSize);
        for (let segment = 0; segment < 128; segment++)
            view.setUint32(st + 4 * segment, pt + 64 * segment);
        for (const _ of coldBoot(cpu, processDisc(boot.bytes), 0x120, bootProgram)) {
        }
        this.template = cpu.scratch.slice(32, 36);
        if (drumPages) {
            this.storage = new ActiveStore(drumPages);
            this.template[0] |= flags.channel2;
            view.setUint8(q('ASYNC'), 1);
            view.setUint32(k('QADDR'), q('HEAD'));
        }
        cpu.timer = q('TIMELEFT');
        this.restartMonitor();
        // Model the hardware reference and change indications, even on TLB hits.
        cpu.paging.touch = (addr, write) => {
            const index = (addr >>> 12) - firstFrame;
            if (index < 0 || index >= capacity)
                return;
            const slot = frameMap + 32 * index;
            view.setUint32(slot + 24, ++this.tick);
            cpu.memory[slot + 29] = 1;
            if (write)
                cpu.memory[slot + 28] = 1;
        };
        cpu.startDevice = (selector) => {
            if (cpu.state === 2 && selector === 291 && this.storage) {
                const record = view.getUint32(q('CURRENT'));
                const job = this.jobs[view.getUint32(record + 4) - 1];
                this.storage.start(job, view.getUint32(q('FAULT')), cpu.steps);
                return 0;
            }
            if (cpu.state !== 2 || (selector !== 289 && selector !== 290))
                return 3;
            const slot = view.getUint32(q('REQUEST'));
            if (slot < frameMap || slot >= frameMap + 32 * capacity || slot % 32)
                return 3;
            const owner = view.getUint32(slot), at = view.getUint32(slot + 4);
            const job = this.jobs[view.getUint32(owner + 4) - 1];
            if (!job || job.record !== owner || at % pageSize || at + pageSize > job.memory.length)
                return 3;
            if (selector === 289) {
                const data = this.storage ? this.storage.take(job) : job.memory.subarray(at, at + pageSize);
                if (!data)
                    return 3;
                cpu.memory.set(data, staging);
            }
            else if (this.storage)
                this.storage.write(job, at, cpu.memory.subarray(staging, staging + pageSize));
            else
                job.memory.set(cpu.memory.subarray(staging, staging + pageSize), at);
            return 0;
        };
        this.log('System loaded · ' + capacity + ' pageable frames');
    }
    log(message) {
        this.events.unshift(message);
        if (this.events.length > 60)
            this.events.pop();
    }
    until(...addresses) {
        for (let i = 0; i < 20000; i++) {
            if (this.cpu.state === 2 && addresses.includes(this.cpu.pc))
                return;
            if (this.cpu.state === 2 && this.cpu.pc === q('IOFAIL'))
                throw Error('Page transfer failed');
            if (this.cpu.state === 2 && this.cpu.pc === q('BAD'))
                throw Error('Run queue request rejected');
            this.cpu.step();
        }
        throw Error('Supervisor stalled at ' + this.cpu.pc.toString(16));
    }
    restartMonitor() {
        this.cpu.monitor(k('STARTQ'));
        this.until(q('WAIT'));
    }
    command(op, record) {
        const { view, cpu } = this;
        if (cpu.state !== 2 || cpu.pc !== q('WAIT'))
            throw Error('Supervisor busy');
        view.setUint8(q('OP'), { append: 2, remove: 3, flush: 4, discard: 5 }[op]);
        view.setUint32(q('ARG'), record);
        cpu.step();
        this.until(q('WAIT'));
    }
    get grant() {
        return this.view.getUint32(q('GRANT'));
    }
    get runQueue() {
        const list = [];
        for (let p = this.view.getUint32(q('HEAD')); p; p = this.view.getUint32(p)) {
            if (list.length >= (pt - records) / stride)
                throw Error('Circular run queue');
            list.push(this.view.getUint32(p + 4));
        }
        return list;
    }
    launch(job) {
        if (!job.record) {
            let slot = records;
            while (slot < pt && this.view.getUint32(slot + 4))
                slot += stride;
            if (slot >= pt)
                throw Error('All process records are in use');
            job.record = slot;
        }
        const slot = job.record;
        job.memory.set(this.cpu.memory.subarray(0x3200, 0x3230), 0x3200);
        this.cpu.memory.fill(0, slot, slot + stride);
        this.view.setUint32(slot + 4, job.id);
        const stats = slot + statsOffset;
        this.view.setUint32(stats, job.faults);
        this.view.setUint32(stats + 4, job.evictions);
        this.view.setUint32(stats + 8, job.writebacks);
        this.view.setUint32(stats + 12, job.pruned);
        this.view.setUint32(stats + 16, job.memory.length);
        this.view.setUint8(stats + 20, Number(!job.compiler));
        this.template.forEach((word, i) => this.view.setInt32(slot + 8 + i * 4, word));
        job.director = false;
        this.command('append', slot);
    }
    async rebuild(bytes) {
        const source = bytes.slice();
        await checkCompilerSource(source);
        const job = new Process(this.jobs.length + 1, 'Rebuild IMP 9/18', source, '', true);
        this.launch(job);
        this.jobs.push(job);
        this.log('#' + job.id + ' rebuilding IMP 9/18');
        return job;
    }
    submit(name, source, input = '', pagedCompiler = false) {
        const job = new Process(this.jobs.length + 1, name, source, input, pagedCompiler);
        this.launch(job);
        this.jobs.push(job);
        this.log('#' + job.id + ' admitted · ' + name);
        return job;
    }
    control(job, action) {
        if (!this.jobs.includes(job) || !['ready', 'held'].includes(job.status))
            throw Error('Job is not active');
        if (action === 'resume' && job.status === 'held')
            this.command('append', job.record);
        if (action !== 'resume' && job.status === 'ready' && !job.waiting)
            this.command('remove', job.record);
        job.status = action === 'hold' ? 'held' : action === 'resume' ? 'ready' : 'cancelled';
        if (action === 'hold')
            this.release(job, true);
        if (action === 'cancel')
            this.dispose(job);
        this.log('#' + job.id + ' ' + job.status);
    }
    readStats() {
        for (const job of this.jobs) {
            if (!job.record)
                continue;
            const at = job.record + statsOffset;
            job.faults = this.view.getUint32(at);
            job.evictions = this.view.getUint32(at + 4);
            job.writebacks = this.view.getUint32(at + 8);
            job.pruned = this.view.getUint32(at + 12);
        }
    }
    release(job, save) {
        this.command(save ? 'flush' : 'discard', job.record);
        this.storage?.release(job, save);
        job.waiting = false;
        this.cpu.memory[job.record + 125] = 0;
        this.readStats();
    }
    dispose(job) {
        this.release(job, false);
        this.view.setUint32(job.record + 4, 0);
        job.record = 0;
        job.memory = new Uint8Array();
        job.compiler = undefined;
    }
    saveTerminal(job) {
        const { cpu } = this;
        job.director = !!cpu.memory[k('ACTIVE')];
        job.terminal.set(cpu.memory.subarray(dirFrame, dirFrame + pageSize));
    }
    finish(job, exitPC) {
        const before = this.cpu.steps;
        this.release(job, true);
        job.instructions += this.cpu.steps - before;
        if (job.compiler) {
            job.result = job.compiler.finish(job.instructions, exitPC);
            if (job.compiler.rebuild || job.compileOnly) {
                job.status = 'finished';
                this.dispose(job);
                this.log('#' +
                    job.id +
                    (job.rebuild ? ' verified all five sections and 87 links' : ' object saved'));
                return;
            }
            job.memory = programMemory(job.result);
            job.compiler = undefined;
            this.launch(job);
            this.log('#' + job.id + ' IMP 9/18 compiled ' + job.result.count + ' statements · executable queued');
        }
        else {
            job.status = 'finished';
            this.dispose(job);
            this.log('#' + job.id + ' completed · ' + job.instructions + ' instructions');
        }
    }
    completeIO(idle) {
        const { cpu, view, storage } = this;
        if (!storage)
            return;
        const job = storage.complete();
        view.setUint32(k('IOJOB'), job.record);
        if (idle) {
            view.setUint8(q('OP'), 6);
            cpu.request(flags.channel2);
            cpu.step();
            this.until(q('WAIT'));
        }
        else {
            cpu.channelInterrupt();
            storage.preemptions++;
        }
        storage.interrupts++;
        job.waiting = false;
        this.log('#' + job.id + ' channel 2 · page ready');
    }
    runSlice() {
        const { cpu, jobs } = this;
        const disk = this.storage;
        while (disk?.pending && (!this.view.getUint32(q('HEAD')) || disk.due(cpu.steps))) {
            disk.skipIdle(cpu.steps);
            this.completeIO(true);
        }
        const before = cpu.steps;
        // P2 continues from WAIT without a host dispatch request. Stop only to
        // attach the selected terminal, or when the guest finds the queue empty.
        cpu.step();
        this.until(q('WAIT'), q('SELECTED'));
        if (cpu.pc === q('WAIT'))
            return undefined;
        const record = this.view.getUint32(q('CURRENT'));
        const job = jobs[this.view.getUint32(record + 4) - 1];
        if (!job || record !== job.record)
            throw Error('Unknown process record');
        job.slices++;
        this.slices++;
        const prior = job.instructions;
        try {
            cpu.memory.set(job.terminal, dirFrame);
            cpu.paging.flush();
            while (true) {
                if (cpu.steps - before > this.quantum * 1500 + 10000 ||
                    job.userInstructions > (job.compiler?.rebuild ? 200000000 : 5000000) ||
                    job.instructions + cpu.steps - before > (job.compiler?.rebuild ? 300000000 : 30000000))
                    throw Error('Instruction limit');
                if (cpu.done || (job.compiler && cpu.state === 1 && cpu.pc === 40)) {
                    this.saveTerminal(job);
                    const exitPC = cpu.pc;
                    this.restartMonitor();
                    job.instructions += cpu.steps - before;
                    this.finish(job, exitPC);
                    return job;
                }
                if (cpu.state === 3 && cpu.pc === k('FAIL'))
                    throw Error('Supervisor request rejected');
                if (cpu.state === 1 &&
                    cpu.memory[k('ACTIVE')] &&
                    cpu.pc === dirVirtual + support.symbols.get('FAIL'))
                    throw Error('Director request failed or stream exhausted');
                if (cpu.state === 1 && job.compiler && cpu.pc === base + 1500)
                    throw Error('Unsupported compiler service');
                if (cpu.state === 1 && disk?.pending && disk.due(cpu.steps))
                    this.completeIO(false);
                const mode = cpu.memory[k('ACTIVE')];
                const user = cpu.state === 1;
                cpu.step();
                if (user && !cpu.pageFault) {
                    job.userInstructions++;
                    if (disk?.pending && disk.next !== job)
                        disk.overlaps++;
                }
                if (cpu.pageFault)
                    cpu.paging.flush();
                if (cpu.state === 2 && cpu.pc === q('INVALID'))
                    throw Error('Unallocated process page ' + (cpu.scratch[5] >>> 12));
                if (cpu.state === 2 && cpu.pc === q('IOFAIL'))
                    throw Error('Page transfer failed');
                if (cpu.memory[k('ACTIVE')] !== mode) {
                    cpu.paging.flush();
                    if (!mode)
                        job.calls++;
                }
                if (cpu.state === 2 && cpu.pc === q('WAIT')) {
                    job.waiting = cpu.memory[record + 125] === 1;
                    if (job.waiting)
                        job.waits++;
                    else
                        job.clock++;
                    this.readStats();
                    this.saveTerminal(job);
                    job.instructions += cpu.steps - before;
                    if (job.waiting)
                        this.log('#' +
                            job.id +
                            ' waiting for page ' +
                            (this.view.getUint32(record + statsOffset + 24) >>> 12).toString(16));
                    else
                        this.log('#' +
                            job.id +
                            ' clock · ' +
                            this.grant +
                            ' P1 instructions · ' +
                            job.faults +
                            ' faults');
                    return job;
                }
            }
        }
        catch (e) {
            this.restartMonitor();
            job.instructions = prior + cpu.steps - before;
            job.error = e instanceof Error ? e.message : String(e);
            job.status = 'failed';
            this.dispose(job);
            this.log('#' + job.id + ' stopped · ' + job.error);
            return job;
        }
    }
}
