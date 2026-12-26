import { reportAt, reportTo, reportLimit } from './compiler-port.js?v=96e33d2c7817';
import { compilerTask, compile918, checkCompilerSource } from './imp-self.js?v=d9cd7687a48a';
import { programMemory, supervisor } from './paged-imp.js?v=5996b2a6da66';
import { ActiveStore } from './storage.js?v=b81ff875c06f';
import { flags, StateMachine } from './states.js?v=dd73ae842f3a';
import { coldBoot } from './reloader.js?v=ec00c9f3e4e7';
import { processDisc } from './process.js?v=b4f93fb32068';
import { commandStart, loader } from './linkage.js?v=2d534283dd0e';
import { base, origin } from './imp-object.js?v=8357105b30a5';
import { frameMap, statsOffset, staging, userBase } from './core.js?v=b1c106de99cd';
import { queue, queueBase, records, stride, q } from './runq.js?v=d18d506902cc';
const { boot, bootProgram, kernel, support, gateAt, dirFrame, dirVirtual, st, pt, k, d } = supervisor;
const pageSize = 4096, firstFrame = 9;
export const outcomes = ['finished', 'failed', 'cancelled'];
export class Process {
    id;
    name;
    rebuild;
    resident;
    inputWaits = 0;
    requestStart = 0;
    guestCompiler;
    extended;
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
    missingEntry = -1;
    commandFrame;
    parent;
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
        const guest = typeof source === 'object' && 'imageParent' in source ? source : undefined;
        this.guestCompiler = !!guest?.compiler;
        this.extended = this.rebuild || !!guest?.large;
        this.resident = typeof source === 'object' && 'space' in source;
        if (typeof source === 'object' && 'space' in source) {
            this.memory = source.space;
            this.terminal.set(source.services);
            return;
        }
        if (this.guestCompiler) {
            // P2 supplies the compiler and both runtime pages from the terminal.
            this.memory = new Uint8Array(8388608);
        }
        else if (typeof source === 'object' && 'imageParent' in source) {
            this.missingEntry = origin + loader.symbols.get('MISSING');
            this.memory = new Uint8Array(0x200000);
        }
        else if (typeof source === 'object' && 'sections' in source) {
            if (source.libraries)
                this.missingEntry = origin + loader.symbols.get('MISSING');
            this.memory = programMemory(source);
        }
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
    cpu;
    view;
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
    channel;
    storage;
    tick = 0;
    events = [];
    slices = 0;
    constructor(quantum = 32, capacity = 8, drumPages = 0, { strobe = quantum, mask = 255, extraBank = false } = {}) {
        this.quantum = quantum;
        if (!Number.isInteger(quantum) ||
            quantum < 1 ||
            quantum > 10000 ||
            !Number.isInteger(capacity) ||
            capacity < 4 ||
            capacity > 48)
            throw Error('Invalid quantum or frame count');
        if (!Number.isInteger(strobe) ||
            strobe < 1 ||
            strobe > 0x7fffffff ||
            !Number.isInteger(mask) ||
            mask < 1 ||
            mask > 0xffffffff)
            throw Error('Invalid strobe or mask');
        this.cpu = new StateMachine({ bytes: new Uint8Array(), codeEnd: k('EXIT') }, extraBank ? 0x50000 : 0x40000);
        this.view = new DataView(this.cpu.memory.buffer);
        this.capacity = capacity;
        const { cpu, view } = this;
        // P3 TERMSVC occupies the gap between the two P2 code regions.
        const segmentBase = st - 4; // segment 1 is the first user segment
        const split = k('TERMSVC') - queueBase;
        const tail = queue.symbols.get('REGISTER');
        if (queueBase + queue.bytes.length > segmentBase ||
            gateAt + kernel.bytes.length > queueBase + tail ||
            q('PAGESIZE') + 4 > k('TERMSVC'))
            throw Error('Supervisor overlap');
        cpu.memory.set(kernel.bytes, gateAt);
        cpu.memory.set(queue.bytes.subarray(0, split), queueBase);
        cpu.memory.set(queue.bytes.subarray(tail), queueBase + tail);
        view.setUint32(k('ENDPC'), q('TERMINATE'));
        view.setUint32(k('GIVEPC'), q('CPUGIVE'));
        view.setUint32(k('WAITPC'), q('WAIT'));
        view.setUint32(k('TIMER'), q('TIMELEFT'));
        view.setUint32(k('CURPTR'), q('CURRENT'));
        view.setUint32(q('QUANTUM'), quantum);
        view.setUint32(q('STROBE'), strobe);
        view.setUint32(q('USEMASK'), mask);
        cpu.scratch[0] = (128 << 24) | segmentBase;
        cpu.scratch[4] = k('PAGEIN');
        view.setUint32(k('TURNPC'), q('PAGETURN2'));
        view.setUint32(q('NFRAME'), capacity);
        for (let i = 0; i < capacity; i++)
            view.setUint32(frameMap + 32 * i + 8, (firstFrame + i) * pageSize);
        for (let segment = 0; segment < 128; segment++)
            view.setUint32(st + 4 * segment, pt + 64 * segment);
        for (const _ of coldBoot(cpu, processDisc(boot.bytes), 0x120, bootProgram)) {
        }
        const template = cpu.scratch.slice(32, 36);
        template[1] |= userBase;
        if (drumPages) {
            this.storage = new ActiveStore(drumPages);
            template[0] |= flags.channel2;
            view.setUint8(q('ASYNC'), 1);
            view.setUint32(k('QADDR'), q('HEAD'));
        }
        template.forEach((word, i) => view.setInt32(q('INITIAL') + 4 * i, word));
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
            // P2 copies compiler output while both address spaces still exist.
            if (cpu.state === 2 && selector === 295) {
                const owner = cpu.regs[1], child = this.jobs[view.getUint32(owner + 4) - 1];
                const parent = child?.parent;
                const from = cpu.regs[4], to = cpu.regs[5], n = cpu.regs[7];
                if (!child?.guestCompiler ||
                    child.record !== owner ||
                    parent?.status !== 'child' ||
                    from < reportAt ||
                    from + n > reportLimit ||
                    to - reportTo !== from - reportAt ||
                    n <= 0 ||
                    n > pageSize)
                    return 3;
                const buffer = cpu.memory.subarray(staging, staging + n);
                this.port(child, from, buffer, false);
                this.port(parent, to, buffer, true);
                return 0;
            }
            // SCANCORE leaves the operation in R9 (2 saves, 3 discards).
            if (cpu.state === 2 && selector === 294 && this.storage) {
                const owner = cpu.regs[1], job = this.jobs[view.getUint32(owner + 4) - 1];
                if (!job || job.record !== owner)
                    return 3;
                this.storage.release(job, cpu.regs[9] === 2);
                return 0;
            }
            // Local image channel. P2 supplies virtual addresses and byte count.
            if (cpu.state === 2 && (selector === 292 || selector === 293)) {
                if (!this.channel)
                    return 3;
                const { parent, child } = this.channel;
                const from = cpu.regs[4], to = cpu.regs[5], n = cpu.regs[7];
                if (n <= 0 || n > pageSize)
                    return 3;
                const buffer = cpu.memory.subarray(staging, staging + n);
                if (selector === 292) {
                    if (from < 0 || from + n > parent.memory.length)
                        return 3;
                    this.transfer(parent, from, buffer);
                }
                else {
                    if (to < 0 || to + n > child.memory.length)
                        return 3;
                    child.memory.set(buffer, to);
                }
                return 0;
            }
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
                const data = this.storage ? this.storage.take(job) : this.discPage(job, at);
                if (!data)
                    return 3;
                if (cpu.store.transfer({ selector, address: staging, data, direction: 'in' }).error)
                    return 1;
            }
            else {
                const data = new Uint8Array(pageSize);
                const result = cpu.store.transfer({ selector, address: staging, data, direction: 'out' });
                if (result.error)
                    return 1;
                if (this.storage)
                    this.storage.write(job, at, data);
                else
                    this.discPage(job, at).set(data);
            }
            return 0;
        };
        this.log('System loaded · ' + capacity + ' pageable frames');
    }
    // P2 physical transfer and the stopped console see the same page.
    discPage(job, at) {
        return job.memory.subarray(at, at + pageSize);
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
    launch(job, parent) {
        const { cpu, view } = this;
        if (cpu.state !== 2 || cpu.pc !== q('WAIT'))
            throw Error('Supervisor busy');
        if (parent)
            this.checkPort(parent);
        if (!job.resident)
            job.memory.set(cpu.memory.subarray(0x3200, 0x3230), 0x3200);
        view.setUint32(q('ARG'), job.record);
        view.setUint32(q('NEWID'), job.id);
        view.setUint32(q('PARENT'), parent?.record ?? 0);
        const at = q('NEWSTAT');
        [job.faults, job.evictions, job.writebacks, job.pruned, job.memory.length].forEach((value, i) => view.setUint32(at + i * 4, value));
        view.setUint8(at + 20, Number(!job.compiler && !job.guestCompiler));
        view.setUint8(at + 21, Number(job.resident));
        view.setUint8(at + 22, Number(!!parent));
        view.setUint8(at + 23, Number(job.guestCompiler));
        if (parent)
            this.channel = { parent, child: job };
        try {
            view.setUint8(q('OP'), 7);
            cpu.step();
            this.until(q('WAIT'));
        }
        finally {
            this.channel = undefined;
        }
        const slot = view.getUint32(q('ARG'));
        if (!slot)
            throw Error('All process records are in use');
        if (slot === 1)
            throw Error('Child image transfer failed');
        job.record = slot;
        if (parent) {
            job.parent = parent;
            parent.status = 'child';
        }
        job.director = false;
    }
    // After the guest bootstrap the P1 loop waits at SVC 253. Only a new request puts it
    // back on the queue. Its record, page ownership and PC survive the wait.
    attachTerminal(image) {
        const job = new Process(this.jobs.length + 1, 'Terminal', image, '', false);
        this.launch(job);
        this.jobs.push(job);
        this.awaitInput(job);
        return job;
    }
    awaitInput(job) {
        while (job.status === 'ready')
            if (!this.runSlice())
                throw Error('Terminal stalled');
        if (job.status !== 'input')
            throw Error(job.error || 'Terminal stopped');
    }
    wakeTerminal(job) {
        this.resumeTerminal(job);
        this.awaitInput(job);
    }
    resumeTerminal(job) {
        this.checkPort(job);
        this.cpu.memory[job.record + 125] = 0;
        job.status = 'ready';
        job.requestStart = job.instructions;
        this.command('append', job.record);
    }
    async runCommand(job, address, run) {
        this.checkPort(job);
        const services = job.terminal.slice();
        job.commandFrame = this.cpu.memory.slice(job.record + 8, job.record + stride);
        job.missingEntry = address + loader.symbols.get('MISSING');
        job.terminal.fill(0);
        job.terminal.set(support.bytes);
        job.error = '';
        try {
            this.resumeTerminal(job);
            await run(job);
            return job.output;
        }
        finally {
            job.terminal.set(services);
            job.missingEntry = -1;
            job.commandFrame = undefined;
        }
    }
    abandonCommand(job) {
        this.flush(job);
        this.cpu.memory.set(job.commandFrame, job.record + 8);
        this.cpu.memory[job.record + 125] = 3;
        job.director = false;
        job.status = 'input';
    }
    checkPort(job) {
        if (!job.resident || job.status !== 'input' || this.jobs[job.id - 1] !== job)
            throw Error('Terminal is not waiting for input');
    }
    // Host-side terminal I/O while P1 sleeps. The authoritative copy may be
    // in a physical frame, on the drum, or in the process's disc image.
    transfer(job, at, bytes, write = false) {
        this.checkPort(job);
        this.port(job, at, bytes, write);
    }
    port(job, at, bytes, write) {
        if (!Number.isInteger(at) || at < 0 || at + bytes.length > job.memory.length)
            throw Error('Invalid terminal address');
        for (let offset = 0; offset < bytes.length;) {
            const base = at & ~4095, within = at - base, n = Math.min(bytes.length - offset, pageSize - within);
            const i = this.frames.findIndex((f) => f?.job === job && f.page === base >>> 12);
            let page;
            if (i >= 0) {
                const addr = (firstFrame + i) * pageSize;
                page = this.cpu.memory.subarray(addr, addr + pageSize);
                if (write)
                    this.cpu.memory[frameMap + 32 * i + 28] = 1;
            }
            else
                page = this.storage?.portPage(job, base, write) ?? this.discPage(job, base);
            if (write)
                page.set(bytes.subarray(offset, offset + n), within);
            else
                bytes.set(page.subarray(within, within + n), offset);
            offset += n;
            at += n;
        }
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
        this.launch(job, typeof source === 'object' && 'imageParent' in source ? source.imageParent : undefined);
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
        if (action !== 'cancel')
            job.status = action === 'hold' ? 'held' : 'ready';
        if (action === 'cancel' && job.commandFrame) {
            job.error = 'Command stopped';
            this.abandonCommand(job);
            return;
        }
        if (action === 'hold')
            this.flush(job);
        if (action === 'cancel')
            this.retire(job, 'cancelled');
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
    flush(job) {
        this.command('flush', job.record);
        job.waiting = false;
        this.readStats();
    }
    retire(job, outcome) {
        this.view.setUint32(q('OUTCOME'), outcomes.indexOf(outcome) + 1);
        this.command('discard', job.record);
        this.collect(job);
    }
    // Mirror P2's completed transition in the UI and drop host backing arrays.
    collect(job) {
        this.readStats();
        job.status = outcomes[this.view.getUint32(q('OUTCOME')) - 1];
        job.record = 0;
        job.waiting = false;
        job.memory = new Uint8Array();
        job.compiler = undefined;
        const parent = job.parent;
        if (parent && parent.status === 'child' && this.cpu.memory[parent.record + 125] === 0) {
            parent.status = 'ready';
            parent.requestStart = parent.instructions;
        }
    }
    mapResident;
    saveTerminal(job) {
        const { cpu } = this;
        job.director = !!cpu.memory[k('ACTIVE')];
        job.terminal.set(cpu.memory.subarray(dirFrame, dirFrame + pageSize));
    }
    finishCompiler(job, compiler, exitPC) {
        const before = this.cpu.steps;
        this.flush(job);
        job.instructions += this.cpu.steps - before;
        job.result = compiler.finish(job.instructions, exitPC);
        if (compiler.rebuild) {
            this.retire(job, 'finished');
            this.log('#' + job.id + ' verified all five sections and 87 links');
            return;
        }
        job.memory = programMemory(job.result);
        job.compiler = undefined;
        this.launch(job);
        this.log('#' + job.id + ' IMP 9/18 compiled ' + job.result.count + ' statements · executable queued');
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
        const restore = job.resident ? this.mapResident?.() : undefined;
        try {
            // Resident commands can change their stack, loader scratch and
            // command storage. File pages and interpreter state remain read-only.
            if (job.commandFrame)
                cpu.paging.writable = (at) => (at >= commandStart && at < base) ||
                    (at >= base + 900 && at < base + 932) ||
                    (at >= 32768 && at < 65536) ||
                    (at >= 1440 && at < 3000) ||
                    (at >= 3272 && at < 3312) ||
                    (at >= dirVirtual && at < dirVirtual + pageSize);
            cpu.memory.set(job.terminal, dirFrame);
            cpu.paging.flush();
            while (true) {
                if (cpu.steps - before > this.quantum * 1500 + 10000 ||
                    (!job.resident && job.userInstructions > (job.extended ? 200000000 : 5000000)) ||
                    job.instructions - job.requestStart + cpu.steps - before >
                        (job.extended || (job.resident && !job.commandFrame) ? 300000000 : 30000000))
                    throw Error('Instruction limit');
                if (cpu.state === 2 && cpu.pc === q('BADEXIT'))
                    throw Error('Unexpected command exit');
                if (cpu.done)
                    throw Error('Unexpected supervisor stop');
                if (job.compiler && !job.guestCompiler && cpu.state === 1 && cpu.pc === 40) {
                    this.saveTerminal(job);
                    const exitPC = cpu.pc;
                    this.restartMonitor();
                    job.instructions += cpu.steps - before;
                    this.finishCompiler(job, job.compiler, exitPC);
                    return job;
                }
                if (cpu.state === 3 && cpu.pc === k('FAIL'))
                    throw Error('Supervisor request rejected');
                if (cpu.state === 1 &&
                    (!job.resident || job.commandFrame) &&
                    cpu.memory[k('ACTIVE')] &&
                    cpu.pc === dirVirtual + support.symbols.get('FAIL'))
                    throw Error('Director request failed or stream exhausted');
                if (cpu.state === 1 && cpu.pc === job.missingEntry)
                    throw Error('Unresolved dynamic routine');
                if (cpu.state === 1 && (job.compiler || job.guestCompiler) && cpu.pc === base + 1500)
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
                    throw Error('Unallocated process page ' + ((cpu.scratch[5] - userBase) >>> 12));
                if (cpu.state === 2 && cpu.pc === q('IOFAIL'))
                    throw Error('Page transfer failed');
                if (cpu.memory[k('ACTIVE')] !== mode) {
                    cpu.paging.flush();
                    if (!mode)
                        job.calls++;
                }
                if (cpu.state === 2 && cpu.pc === q('WAIT')) {
                    if (!this.view.getUint32(record + 4)) {
                        this.saveTerminal(job);
                        job.instructions += cpu.steps - before;
                        this.collect(job);
                        this.log('#' + job.id + ' completed · ' + job.instructions + ' instructions');
                        return job;
                    }
                    if (job.resident && cpu.memory[record + 125] === 3) {
                        this.readStats();
                        this.saveTerminal(job);
                        job.instructions += cpu.steps - before;
                        job.status = 'input';
                        job.inputWaits++;
                        this.log('#' + job.id + ' terminal waiting for input');
                        return job;
                    }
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
            if (job.commandFrame)
                this.abandonCommand(job);
            else {
                this.retire(job, 'failed');
            }
            this.log('#' + job.id + ' stopped · ' + job.error);
            return job;
        }
        finally {
            restore?.();
            cpu.paging.writable = undefined;
        }
    }
}
