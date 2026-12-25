import { q } from './runq.js?v=db9c3c3fdb38';
import { TimeShare } from './timeshare.js?v=01108a056cc4';
import { compile918 } from './imp-self.js?v=b2fc061b95dd';
import { assemble } from './usercode.js?v=3aef9db61412';
import { supervisor } from './paged-imp.js?v=855cda2aa064';
// This gate runs with the process's Director mapped. The IMP caller passes
// the destination in R1. The three cooperating jobs share five pages.
const gate = assemble(` STD 0,0(1)
 STD 2,8(1)
 STD 4,16(1)
 STD 6,24(1)
 SVC 80`);
// Frames 9 through 40 are managed by the pager. Physical frame 42 holds
// control words and mailboxes. The next two pairs are master/file records.
const shared = 0x2a000;
export function buildRecovery(main, director) {
    return { main: compile918(main), director: compile918(director) };
}
export function newVolume() {
    const image = new Uint8Array(16384);
    const disc = new DataView(image.buffer);
    for (let i = 0; i < 2; i++) {
        disc.setUint32(8192 * i, 475);
        disc.setUint32(8192 * i + 4, i + 1);
    }
    return image;
}
export class Recovery {
    image;
    system;
    ram;
    writes = [];
    disc;
    constructor(code, image, options = {}) {
        this.image = image;
        if (image.length !== 16384)
            throw Error('Expected two master records');
        this.disc = new DataView(image.buffer, image.byteOffset, image.length);
        this.system = new TimeShare(options.quantum ?? 160, 32);
        const sys = this.system;
        // An unmanaged common segment outside the clock replacement frames.
        const core = sys.cpu.memory;
        for (let i = 0; i < 5; i++)
            new DataView(core.buffer).setUint32(supervisor.tableEntry(48 + i), supervisor.present(48 + i, shared + 4096 * i));
        this.ram = new DataView(core.buffer, shared, 20480);
        const [x, y] = options.values ?? [17, 25];
        if (![x, y].every((v) => Number.isInteger(v) && v > 0 && v <= 1000000))
            throw Error('Invalid addition');
        if (options.removeUser !== undefined && ![1, 2].includes(options.removeUser))
            throw Error('Unknown user');
        this.ram.setInt32(68, x);
        this.ram.setInt32(72, y);
        this.ram.setInt32(76, Number(options.permit !== false));
        this.ram.setInt32(96, options.removeUser ?? 0);
        sys.submit('MAIN', code.main);
        for (const id of [1, 2]) {
            const job = sys.submit(id === 1 ? 'Sender' : 'Receiver', code.director);
            new DataView(job.memory.buffer).setUint32(73728, id);
            job.terminal.set(gate.bytes);
        }
        installSwitch(sys);
    }
    word(at) {
        return this.ram.getInt32(at);
    }
    device(command) {
        if (command < 1 || command > 4)
            throw Error('Invalid disc command');
        const record = (command - 1) % 2;
        const data = this.image.subarray(8192 * record, 8192 * (record + 1));
        const op = this.system.cpu.store.transfer({
            selector: 290,
            address: shared + 4096 + 8192 * record,
            direction: command <= 2 ? 'in' : 'out',
            data,
        });
        if (op.error)
            throw Error('Master transfer failed');
        if (command > 2)
            this.writes.push(record + 1);
        this.ram.setInt32(0, 0);
    }
    advance() {
        const sys = this.system;
        const gate = this.word(32);
        this.ram.setInt32(36, gate);
        for (let i = 0; i < 20000; i++) {
            const job = sys.runSlice();
            if (job?.error)
                throw Error(job.name + ' ' + job.error);
            if (this.word(4))
                throw Error('PROTECT ' + this.word(4));
            if (this.word(0))
                this.device(this.word(0));
            if (this.word(32) > gate)
                return this.word(32);
            if (!job) {
                if (sys.jobs.some((j) => j.status !== 'finished'))
                    throw Error('Unexpected idle');
                return 4;
            }
        }
        throw Error('No progress at stage ' + gate);
    }
}
// Only the recovery machine replaces the terminal-specific SVC dispatch.
// SVC 250 sleeps and 251/252 signal the receiver/sender. Keep an early signal until the matching
// wait. SVC 254 uses the existing P3 page mapping and return sequence.
function installSwitch(sys) {
    const { k } = supervisor;
    const [, sender, receiver] = sys.jobs;
    const at = 0x33000;
    const branch = assemble(` L 14,${k('TERMSVC') + 8 - k('HERE')}(12)
 BCR 15,14
 ORG 8
 DC F'${at}'`);
    const extension = assemble(` BALR 12,0
EXT EQU *
 USING EXT,12
 LA 15,254
 CR 13,15
 BC 8,DIRECT
 L 14,LIST
 L 15,8(14)
 LA 14,250
 CR 13,14
 BC 8,ASLEEP
 C 15,MAIN
 BC 7,ERROR
 L 15,RECEIVER
 LA 14,251
 CR 13,14
 BC 8,SIGNAL
 LA 14,252
 CR 13,14
 BC 7,ERROR
 L 15,SENDER
SIGNAL EQU *
 CLI 125(15),5
 BC 7,EARLY
 MVI 125(15),0
 L 14,LIST
 L 13,4(14)
 LTR 13,13
 BC 7,APPEND
 LR 13,14
APPEND ST 15,0(13)
 ST 15,4(14)
 B RESUME
EARLY MVI 127(15),1
 B RESUME
ASLEEP CLI 127(15),1
 BC 8,CONSUME
 MVI 125(15),5
 L 6,GIVE
 L 14,BACK
 PC 0(14),4
CONSUME MVI 127(15),0
RESUME PC 3582(11),6
DIRECT L 14,CALL
 L 12,BASE
 BCR 15,14
ERROR L 14,FAIL
 BCR 15,14
LIST DC F'${q('HEAD')}'
MAIN DC F'${sys.jobs[0].record}'
RECEIVER DC F'${receiver.record}'
SENDER DC F'${sender.record}'
GIVE DC F'${q('CPUGIVE')}'
BACK DC F'${k('BACK')}'
BASE DC F'${k('HERE')}'
CALL DC F'${k('CALL')}'
FAIL DC F'${k('FAIL')}'`);
    sys.cpu.memory.set(branch.bytes, k('TERMSVC'));
    sys.cpu.memory.set(extension.bytes, at);
}
