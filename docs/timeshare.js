import { compilerTask, compile918, checkCompilerSource } from './imp-self.js?v=cdec191c3319';
import { programMemory, supervisor } from './paged-imp.js?v=4a7ef0f45e68';
import { StateMachine } from './states.js?v=8b6a6e7604a5';
import { coldBoot } from './reloader.js?v=f255cb6fa0f2';
import { processDisc } from './process.js?v=45a1c01c2878';
import { base } from './imp-object.js?v=d5d6f450fa05';
import { queue, queueBase, records, stride, q } from './runq.js?v=7bdc3fff83a1';
const { boot, bootProgram, kernel, support, gateAt, dirFrame, dirVirtual, st, pt, k, d, tableEntry, present, } = supervisor;
const pageSize = 4096, firstFrame = 9, transfer = 0x7000;
export class Process {
    id;
    name;
    rebuild;
    status = 'ready';
    error = '';
    instructions = 0;
    slices = 0;
    faults = 0;
    evictions = 0;
    writebacks = 0;
    clock = 0;
    calls = 0;
    record = 0;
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
        this.rebuild = typeof source !== 'string';
        if (pagedCompiler || typeof source !== 'string') {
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
    frames;
    template;
    tick = 0;
    events = [];
    slices = 0;
    constructor(quantum = 32, capacity = 8) {
        this.quantum = quantum;
        if (!Number.isInteger(quantum) ||
            quantum < 1 ||
            quantum > 10000 ||
            !Number.isInteger(capacity) ||
            capacity < 4 ||
            capacity > 48)
            throw Error('Invalid quantum or frame count');
        this.frames = Array(capacity).fill(undefined);
        const { cpu, view } = this;
        cpu.memory.set(kernel.bytes, gateAt);
        cpu.memory.set(queue.bytes, queueBase);
        view.setUint32(k('GIVEPC'), q('CPUGIVE'));
        view.setUint32(k('WAITPC'), q('WAIT'));
        view.setUint32(k('TIMER'), q('TIMELEFT'));
        view.setUint32(k('CURPTR'), q('CURRENT'));
        view.setUint32(q('QUANTUM'), quantum);
        cpu.scratch[0] = (127 << 24) | st;
        cpu.scratch[4] = k('PAGEFLT');
        for (let segment = 0; segment < 128; segment++)
            view.setUint32(st + 4 * segment, pt + 64 * segment);
        for (const _ of coldBoot(cpu, processDisc(boot.bytes), 0x120, bootProgram)) {
        }
        this.template = cpu.scratch.slice(32, 36);
        cpu.timer = q('TIMELEFT');
        this.restartMonitor();
        cpu.paging.touch = (addr, write) => {
            const slot = this.frames[(addr >>> 12) - firstFrame];
            if (slot) {
                slot.last = ++this.tick;
                if (write)
                    slot.dirty = true;
            }
        };
        this.log('System loaded · ' + capacity + ' pageable frames');
    }
    log(message) {
        this.events.unshift(message);
        if (this.events.length > 60)
            this.events.pop();
    }
    until(...addresses) {
        for (let i = 0; i < 512; i++) {
            if (this.cpu.state === 2 && addresses.includes(this.cpu.pc))
                return;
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
        view.setUint8(q('OP'), { append: 2, remove: 3 }[op]);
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
        if (action !== 'resume' && job.status === 'ready')
            this.command('remove', job.record);
        job.status = action === 'hold' ? 'held' : action === 'resume' ? 'ready' : 'cancelled';
        if (action === 'cancel')
            this.dispose(job);
        this.log('#' + job.id + ' ' + job.status);
    }
    writeback(index) {
        const slot = this.frames[index];
        if (!slot?.dirty)
            return;
        const at = (firstFrame + index) * pageSize;
        slot.job.memory.set(this.cpu.memory.subarray(at, at + pageSize), slot.page * pageSize);
        slot.job.writebacks++;
        slot.dirty = false;
    }
    release(job, save) {
        this.frames.forEach((f, i) => {
            if (f?.job !== job)
                return;
            if (save)
                this.writeback(i);
            this.frames[i] = undefined;
        });
    }
    dispose(job) {
        this.release(job, false);
        this.view.setUint32(job.record + 4, 0);
        job.record = 0;
        job.memory = new Uint8Array();
        job.compiler = undefined;
    }
    pageIn(job) {
        const { cpu, view, frames } = this;
        const fault = cpu.pageFault, page = cpu.scratch[5] >>> 12;
        const at = page * pageSize;
        if (at >= job.memory.length || (!job.compiler && page === 16))
            throw Error('Unallocated process page ' + page);
        let index = frames.indexOf(undefined);
        if (index < 0) {
            index = 0;
            for (let i = 1; i < frames.length; i++)
                if (frames[i].last < frames[index].last)
                    index = i;
            const previous = frames[index];
            this.writeback(index);
            previous.job.evictions++;
            if (previous.job === job)
                view.setUint32(tableEntry(previous.page), 0);
            cpu.paging.flush();
        }
        const dest = (firstFrame + index) * pageSize;
        cpu.memory.set(job.memory.subarray(at, at + pageSize), transfer);
        frames[index] = { job, page, last: ++this.tick, dirty: false };
        [transfer, dest, 16, fault.entry, present(page, dest)].forEach((word, i) => view.setUint32(k('PARAMS') + i * 4, word));
        job.faults++;
    }
    mapPages(job) {
        const { cpu, view } = this;
        cpu.memory.fill(0, pt, transfer);
        this.frames.forEach((slot, i) => {
            if (slot?.job === job)
                view.setUint32(tableEntry(slot.page), present(slot.page, (firstFrame + i) * pageSize));
        });
        cpu.memory.set(job.terminal, dirFrame);
        if (cpu.memory[k('ACTIVE')])
            view.setUint32(tableEntry(16), present(16, dirFrame));
        cpu.paging.flush();
    }
    saveTerminal(job) {
        const { cpu } = this;
        job.director = !!cpu.memory[k('ACTIVE')];
        job.terminal.set(cpu.memory.subarray(dirFrame, dirFrame + pageSize));
    }
    finish(job, exitPC) {
        this.release(job, true);
        if (job.compiler) {
            job.result = job.compiler.finish(job.instructions, exitPC);
            if (job.compiler.rebuild) {
                job.status = 'finished';
                this.dispose(job);
                this.log('#' + job.id + ' verified all five sections and 87 links');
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
    runSlice() {
        const { cpu, jobs } = this;
        const before = cpu.steps;
        // P2 continues from WAIT without a host dispatch request. Stop only to
        // map the chosen address space, or when the guest finds the queue empty.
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
            this.mapPages(job);
            while (true) {
                if (cpu.steps - before > this.quantum * 500 + 5000 ||
                    job.instructions + cpu.steps - before > (job.compiler?.rebuild ? 200000000 : 5000000))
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
                const mode = cpu.memory[k('ACTIVE')];
                cpu.step();
                if (cpu.pageFault)
                    this.pageIn(job);
                if (cpu.memory[k('ACTIVE')] !== mode) {
                    cpu.paging.flush();
                    if (!mode)
                        job.calls++;
                }
                if (cpu.state === 2 && cpu.pc === q('WAIT')) {
                    job.clock++;
                    this.saveTerminal(job);
                    job.instructions += cpu.steps - before;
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
