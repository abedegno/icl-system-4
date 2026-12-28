import { placeIMP, mainCode, put, protectMain } from './resident.js?v=75eb057d993d';
import { timePage } from './core.js?v=02516c7b6982';
import { q } from './runq.js?v=a8e57d7e860b';
import { TimeShare } from './timeshare.js?v=065364432354';
import { compile918 } from './imp-self.js?v=b5f94d289227';
import { assemble } from './usercode.js?v=838c9f9ba41c';
import { supervisor } from './paged-imp.js?v=7af61fc594bf';
// This gate runs with the process's Director mapped. The IMP caller passes
// the destination in R1. The three cooperating jobs share five pages.
const gate = assemble(` STD 0,0(1)
 STD 2,8(1)
 STD 4,16(1)
 STD 6,24(1)
 SVC 80`);
// Frames 9 through 40 are managed by the pager. Physical frame 48 holds
// control words and mailboxes. The next two pairs are master/file records.
const shared = 0x30000;
export function buildRecovery(main, director, priority) {
    return {
        main: compile918(main),
        director: compile918(director),
        // Relocate just the address declarations. IMP 9/18 requires literal const initialisers.
        priority: compile918(priority.replace(/^%constinteger .*$/gm, (line) => line.replace(/=(\d+)/g, (_, n) => '=' + String(Number(n) + 0x40000)))),
    };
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
        this.system = new TimeShare(options.quantum ?? 160, 32, 0, { extraBank: true });
        const sys = this.system;
        // An unmanaged common segment outside the clock replacement frames.
        const core = sys.cpu.memory;
        for (let i = 0; i < 5; i++)
            new DataView(core.buffer).setUint32(timePage(48 + i), supervisor.present(48 + i, shared + 4096 * i));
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
        placeIMP(core, code.main, mainCode);
        protectMain(sys);
        const unit = placeIMP(core, code.priority, 0x44000);
        const base = 0x40000, perm = mainCode + 12288;
        const deposit = new DataView(core.buffer, base + 8192);
        [32768, 36864, 40960, 37888, 37900].forEach((at, i) => deposit.setUint32(i * 4, base + at));
        deposit.setUint32(48, 3);
        // Link MAIN to the same E2 guest dispatcher as the operator panel.
        // BAL saves the P2 return address. Restore its stack and PERM on exit.
        put(core, perm + 2980, ` STM 0,15,3100(12)
 LM 10,13,3000(12)
 BCR 15,10
 ORG 20
 DC F'${unit.code}'
 DC F'${unit.stack}'
 DC F'${unit.perm}'
 DC F'${unit.global}'`);
        put(core, unit.perm + 24, ' BC 15,2300(12)');
        put(core, unit.perm + 2300, ` L 1,2312(12)
 LM 0,15,0(1)
 BCR 15,15
 ORG 12
 DC F'${perm + 3100}'`);
        for (let at = base; at < base + 65536; at += 512)
            sys.cpu.store.storageKey(at, false, 0x20);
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
            if (!job && this.word(104)) {
                if (sys.jobs.some((j) => j.status !== 'finished'))
                    throw Error('Unexpected idle');
                return 4;
            }
        }
        throw Error('No progress at stage ' + gate);
    }
}
// Only the recovery machine replaces the terminal-specific SVC dispatch.
// SVC 250 sleeps. MAIN signals through two PERM entries. Keep an early signal until the matching
// wait. SVC 254 uses the existing P3 page mapping and return sequence.
function installSwitch(sys) {
    const { k } = supervisor;
    const [sender, receiver] = sys.jobs;
    const at = 0x2f000;
    const branch = assemble(` L 14,${k('TERMPTR') - k('HERE')}(12)
 BCR 15,14`);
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
 B ERROR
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
GIVE DC F'${q('CPUGIVE')}'
BACK DC F'${k('BACK')}'
BASE DC F'${k('HERE')}'
CALL DC F'${k('CALL')}'
FAIL DC F'${k('FAIL')}'`);
    new DataView(sys.cpu.memory.buffer).setUint32(k('TERMPTR'), at);
    sys.cpu.memory.set(branch.bytes, k('TERMSVC'));
    sys.cpu.memory.set(extension.bytes, at);
    const mem = sys.cpu.memory, perm = mainCode + 12288;
    // Replace RUN's L/LTR pair. Service MAIN before inspecting HEAD.
    const ptr = q('ENDREC') + 4;
    if (ptr + 4 > q('PAGETURN2'))
        throw Error('No space for MAIN entry');
    new DataView(mem.buffer).setUint32(ptr, perm + 2600);
    put(mem, q('RUN'), ` L 12,${ptr - q('BASE')}(10)
 BCR 15,12`);
    put(mem, perm + 24, ' BC 15,2440(12)');
    put(mem, perm + 2300, ` STM 0,15,2820(12)
 MVI 2800(12),1
 BC 15,2480(12)`);
    for (const [offset, record] of [
        [2340, receiver.record],
        [2372, sender.record],
    ]) {
        put(mem, perm + offset, ` STM 0,15,2884(12)
 L 1,${offset + 16}(12)
 BC 15,2520(12)
 ORG 16
 DC F'${record}'`);
    }
    put(mem, perm + 2440, ` MVI 2800(12),2
 L 1,2772(12)
 LA 2,1
 ST 2,104(1)
 BC 15,2480(12)`);
    put(mem, perm + 2480, ` LM 9,11,2740(12)
 L 1,0(9)
 L 9,2752(12)
 LTR 1,1
 BCR 15,9`);
    put(mem, perm + 2520, ` CLI 125(1),5
 BC 7,2564(12)
 MVI 125(1),0
 L 2,2740(12)
 L 3,4(2)
 LTR 3,3
 BC 7,2548(12)
 LR 3,2
 ORG 28
 ST 1,0(3)
 ST 1,4(2)
 BC 15,2568(12)
 ORG 44
 MVI 127(1),1
 LM 0,15,2884(12)
 BCR 15,15`);
    put(mem, perm + 2600, ` L 12,100(12)
 CLI 2800(12),2
 BC 8,2480(12)
 CLI 2800(12),1
 BC 8,2640(12)
 LM 10,13,2756(12)
 BCR 15,10
 ORG 40
 LM 0,15,2820(12)
 BCR 15,15
 ORG 100
 DC F'${perm}'
 ORG 140
 DC F'${q('HEAD')}'
 DC F'${q('BASE')}'
 DC F'${q('WAIT')}'
 DC F'${q('RUN') + 6}'
 DC F'${mainCode}'
 DC F'${mainCode + 8192}'
 DC F'${perm}'
 DC F'${mainCode + 4096}'
 DC F'${shared}'`);
}
