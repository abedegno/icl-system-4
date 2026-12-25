import { compilerTask, compile918, checkCompilerSource } from './imp-self.js?v=3daa421aa45a';
import { programMemory, supervisor } from './paged-imp.js?v=c6ce3fb3d33d';
import { flags, StateMachine } from './states.js?v=3f0718040d2c';
import { coldBoot } from './reloader.js?v=e5d0d52c5aeb';
import { processDisc } from './process.js?v=8a66c4b8becc';
import { base } from './imp-object.js?v=e17274718245';
import { assemble } from './usercode.js?v=a9f8936839b1';
const { boot, bootProgram, kernel, support, gateAt, dirFrame, dirVirtual, st, pt, k, d, tableEntry, present, } = supervisor;
const pageSize = 4096, firstFrame = 9, transfer = 0x7000, dispatch = 0x3900;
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
    saved = 0;
    director = false;
    terminal = new Uint8Array(pageSize);
    fp = new BigUint64Array(4);
    scratch;
    memory;
    compiler;
    result;
    get output() {
        const n = new DataView(this.terminal.buffer).getUint32(d('OUT') - dirFrame) - 0x10800;
        return new TextDecoder().decode(this.terminal.slice(2048, 2048 + Math.max(0, Math.min(n, 2048))));
    }
    constructor(id, name, source, input, template, pagedCompiler) {
        this.id = id;
        this.name = name;
        if (input.length > 512 || /[^\x00-\x7f]/.test(input))
            throw Error('Input must be up to 512 ASCII characters');
        this.rebuild = typeof source !== 'string';
        this.scratch = template.slice();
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
    cursor = 0;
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
        cpu.memory.set(assemble(' PC 3582(11),6').bytes, dispatch);
        cpu.scratch[0] = (127 << 24) | st;
        cpu.scratch[4] = k('PAGEFLT');
        for (let segment = 0; segment < 128; segment++)
            view.setUint32(st + 4 * segment, pt + 64 * segment);
        for (const _ of coldBoot(cpu, processDisc(boot.bytes), 0x120, bootProgram)) {
        }
        this.template = cpu.scratch.slice();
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
    launch(job) {
        job.memory.set(this.cpu.memory.subarray(0x3200, 0x3230), 0x3200);
        job.scratch.set(this.template);
        job.fp.fill(0n);
        job.saved = 0;
        job.director = false;
    }
    async rebuild(bytes) {
        const source = bytes.slice();
        await checkCompilerSource(source);
        const job = new Process(this.jobs.length + 1, 'Rebuild IMP 9/18', source, '', this.template, true);
        this.launch(job);
        this.jobs.push(job);
        this.log('#' + job.id + ' rebuilding IMP 9/18');
        return job;
    }
    submit(name, source, input = '', pagedCompiler = false) {
        const job = new Process(this.jobs.length + 1, name, source, input, this.template, pagedCompiler);
        this.launch(job);
        this.jobs.push(job);
        this.log('#' + job.id + ' admitted · ' + name);
        return job;
    }
    control(job, action) {
        if (!this.jobs.includes(job) || !['ready', 'held'].includes(job.status))
            throw Error('Job is not active');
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
    restore(job) {
        const { cpu, view } = this;
        cpu.memory.fill(0, pt, transfer);
        this.frames.forEach((slot, i) => {
            if (slot?.job === job)
                view.setUint32(tableEntry(slot.page), present(slot.page, (firstFrame + i) * pageSize));
        });
        cpu.memory.set(job.terminal, dirFrame);
        cpu.memory[k('ACTIVE')] = Number(job.director);
        if (job.director)
            view.setUint32(tableEntry(16), present(16, dirFrame));
        view.setUint32(k('SAVED'), job.saved);
        cpu.dispatch(job.scratch, job.fp, dispatch);
    }
    save(job) {
        const { cpu } = this;
        job.scratch.set(cpu.scratch);
        job.fp.set(cpu.fp);
        job.saved = this.view.getUint32(k('SAVED'));
        job.director = !!cpu.memory[k('ACTIVE')];
        job.terminal.set(cpu.memory.subarray(dirFrame, dirFrame + pageSize));
    }
    finish(job) {
        this.release(job, true);
        if (job.compiler) {
            job.result = job.compiler.finish(job.instructions, this.cpu.pc);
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
        let job;
        for (let i = 0; i < jobs.length; i++) {
            const candidate = jobs[this.cursor];
            this.cursor = (this.cursor + 1) % jobs.length;
            if (candidate.status === 'ready') {
                job = candidate;
                break;
            }
        }
        if (!job)
            return undefined;
        job.slices++;
        this.slices++;
        const prior = job.instructions;
        const before = cpu.steps;
        let used = 0;
        try {
            this.restore(job);
            while (true) {
                if (cpu.steps - before > this.quantum * 500 + 5000 ||
                    job.instructions + cpu.steps - before > (job.compiler?.rebuild ? 200000000 : 5000000))
                    throw Error('Instruction limit');
                if (cpu.done || (job.compiler && cpu.state === 1 && cpu.pc === 40)) {
                    this.save(job);
                    job.instructions += cpu.steps - before;
                    this.finish(job);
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
                const user = cpu.state === 1, mode = cpu.memory[k('ACTIVE')];
                if (user && used + 1 >= this.quantum)
                    cpu.request(flags.clock);
                cpu.step();
                if (cpu.pageFault)
                    this.pageIn(job);
                else if (user)
                    used++;
                if (cpu.memory[k('ACTIVE')] !== mode) {
                    cpu.paging.flush();
                    if (!mode)
                        job.calls++;
                }
                if (cpu.interruptWeight === 72) {
                    job.clock++;
                    this.save(job);
                    job.instructions += cpu.steps - before;
                    this.log('#' + job.id + ' clock · ' + used + ' P1 instructions · ' + job.faults + ' faults');
                    return job;
                }
            }
        }
        catch (e) {
            job.instructions = prior + cpu.steps - before;
            job.error = e instanceof Error ? e.message : String(e);
            job.status = 'failed';
            this.dispose(job);
            this.log('#' + job.id + ' stopped · ' + job.error);
            return job;
        }
    }
}
