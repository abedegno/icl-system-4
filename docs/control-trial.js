import { compile918 } from './imp-self.js?v=118fa4bf9b84';
import { JobsExecutive } from './jobs.js?v=8134943ff730';
import { MainQueue } from './priority.js?v=346ae33c9d72';
import { Residency } from './residency.js?v=bad8a91c1151';
import { dep } from './control4.js?v=c42d465c75b5';
export const sample = `%begin
%integer i,total
total=0
%cycle i=1,1,10
 total=total+i*i
%repeat
write(total,0)
%endofprogram
`;
export function compileTrial(priority, residency, jobs) {
    return {
        main: compile918(priority),
        storage: compile918(residency),
        jobs: compile918(jobs),
        program: compile918(sample),
    };
}
// The boundary between three separately relocated guest configurations.
// Only bytes that actually reach immediate storage survive the reload.
export class Trial {
    code;
    main;
    control;
    image = new Uint8Array(8192);
    events = [];
    constructor(code) {
        this.code = code;
        this.main = new MainQueue(code.main);
        this.control = this.main.control;
        this.image.set(code.program.sections[0], 4096);
        this.start();
    }
    start() {
        this.main.restart(114);
        const restart = this.main.dispatch();
        if (restart?.number !== 114)
            throw Error('Missing DISCSTART');
        this.events.push('DISCSTART · D3 case ' + restart.value);
        this.main.route(201, 'process');
        this.main.route(202, 'process');
    }
    mount() {
        const m = this.main;
        const store = new Residency(this.code.storage, {
            core: 4,
            drum: 8,
            jobs: [{ image: this.image }],
            confirm: () => m.confirm(202),
        });
        store.wake(1);
        if (store.runQueue[0] !== 1)
            throw Error('No core admission');
        return store;
    }
    transfers(store, start = 0) {
        for (const t of store.transfers.slice(start))
            this.events.push(t.op + (t.page < 0 ? '' : ' · page ' + t.page));
    }
    run() {
        const m = this.main;
        const store = this.mount();
        const program = this.code.program;
        const sections = program.sections.slice();
        sections[0] = store.read(1, 1).slice(0, sections[0].length);
        this.transfers(store);
        const admitted = store.transfers.length;
        const jobs = new JobsExecutive(this.code.jobs, {
            users: [{ name: 'GUEST1', password: 'DEMO' }],
            problems: [{ name: 'SQUARES', users: ['GUEST1'], program: { ...program, sections } }],
            maxOnline: 1,
            maxBatch: 1,
        });
        const login = jobs.login(1, 'GUEST1', 'DEMO', 'SQUARES');
        if (!login.ok)
            throw Error(login.reason);
        const result = jobs.run().find((r) => r.id === login.id);
        if (!result)
            throw Error('No termination');
        this.events.push(...jobs.events.map((e) => e.action + ' · ' + e.id));
        const value = Number(result.output.trim());
        if (!Number.isInteger(value))
            throw Error('Invalid output');
        m.send(202, 201, value);
        if (m.dispatch()?.value !== 202)
            throw Error('Receiver asleep');
        const request = m.deliver(202);
        if (!request)
            throw Error('Missing delivery');
        store.write(1, 0, request.block);
        store.sleep(1, false);
        if (m.dispatch()?.value !== 201 || m.take(201)?.block[7] !== 93)
            throw Error('Missing confirmation');
        this.transfers(store, admitted);
        return value;
    }
    reload(operator = true) {
        if (operator && this.control.boot() !== 'READY')
            throw Error('Reload failed');
        this.start();
        const store = this.mount();
        const recovered = store.read(1, 0);
        this.transfers(store);
        this.events.push('Supervisor image ' + this.control.d.getUint8(dep.version) + ' · saved output read from disc');
        return new DataView(recovered.buffer).getInt32(12);
    }
}
