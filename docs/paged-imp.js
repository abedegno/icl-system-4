import { systemCode } from './system-code.js?v=2ebce3632857';
import { stageProgram } from './linkage.js?v=e7e081a580e5';
import { StateMachine } from './states.js?v=1aa6326ac2b2';
import { compile918, start } from './imp-self.js?v=919d500e585e';
import { base, origin, gla, frame } from './imp-object.js?v=13a143d520dd';
import { processDisc, supervisorSource } from './process.js?v=5d9a4349826d';
import { entry, coldBoot, listing } from './reloader.js?v=1ce34edd3183';
import { assemble, mnemonic } from './usercode.js?v=838c9f9ba41c';
import { hex } from './machine.js?v=be6e6e5cc262';
// Edinburgh archive, ERCS07, emas-2900/qfiles5apr_{prstring,writeint}.txt
export const archived = {
    prstring: `%BEGIN
PRINTSTRING("HELLO")
NEWLINE
%ENDOFPROGRAM
`,
    writeint: `%BEGIN
%INTEGER I,J;
I=1024
WRITE(I,5)
NEWLINE
J=-1024
WRITE(J,5)
NEWLINE
%ENDOFPROGRAM
`,
};
// Shared interrupt counter in the interactive child's Director frame.
export const directorCounter = 3996;
const dirFrame = 0x8000;
export const faultAt = 0x3300;
export const signalWeight = 3480;
export const consoleRequest = signalWeight + 4;
// A small unpaged CONTROL3 extension. P1's saved counter includes CC and PM.
// SVC 3 enters Director, 4 restores the caller, 2 finishes the job.
// REQUEST lets an interactive child use SVC 253/254 without invoking
// the multi-user terminal's MAIN entry, which assumes a terminal record.
// BASEPORT accepts local SVC 251 only for a linked RUN child.
// CHILD publishes the interrupt PC in the Director frame.
// Interactive SVC 252 returns via that word and the normal unmap path.
const gate = `SWITCH3 BALR 12,0
HERE EQU *
 USING HERE,12
 LA 13,80
 CR 15,13
 BC 7,OTHER
 LR 13,1
 N 13,BYTE
 LA 14,2
 CR 13,14
 BC 8,ENDJOB
 LA 14,3
 CR 13,14
 BC 8,CALL
 LA 14,4
 CR 13,14
 BC 8,RETURNP1
 LA 14,80
 CR 13,14
 BC 7,REQUEST
RETURNP1 CLI ACTIVE,1
 BC 7,FAIL
 L 14,DPTE
 SR 13,13
 ST 13,0(14)
 MVI ACTIVE,0
 L 2,SAVED
 PC 3582(11),6
CALL CLI ACTIVE,0
 BC 7,FAIL
 L 14,DPTE
 L 13,DMAP
 ST 13,0(14)
 MVI ACTIVE,1
 ST 2,SAVED
 L 2,DIRECTOR
 PC 3582(11),6
FAIL IDL 0,0
EXIT IDL 0,0
BYTE DC F'255'
SAVED DS F
DIRECTOR DC F'65536'
DPTE DC X'00005040'
DMAP DC X'80000008'
ACTIVE DC X'00'
 ORG 156
TERMPTR DC F'0'
 ORG 160
OTHER LA 13,72
 CR 15,13
 BC 7,CHANNEL
 L 6,GIVEPC
 LTR 6,6
 BC 8,FAIL
 L 14,TIMER
 L 13,0(14)
 LTR 13,13
 BC 7,BACK
 PC BACK,4
STARTQ BALR 12,0
QBASE EQU *
 DROP 12
 USING QBASE,12
 L 14,CURPTR
 SR 13,13
 ST 13,0(14)
 L 6,WAITPC
 PC BACK,4
BACK B ${faultAt - 0x2802}(11)
GIVEPC DS F
WAITPC DS F
TIMER DS F
CURPTR DS F
 DROP 12
 ORG 240
 USING HERE,12
RESUMEPC L 15,PCWORD
 MVC SAVED(4),0(15)
 B RETURNP1
 DROP 12
 ORG 256
PAGEFLT LA 6,3902(11)
 PC 3870(11),4
 ORG 268
 USING HERE,12
ENDJOB L 6,ENDPC
 LTR 6,6
 BC 8,EXIT
 PC BACK,4
ENDPC DS F
 DROP 12
 ORG 288
RETRY PC 3582(11),6
 ORG 292
 USING HERE,12
REQUEST L 14,CURPTR
 LTR 14,14
 BC 8,FAIL
 L 14,0(14)
 CLI 126(14),2
 BC 8,CHILD
 B BASEPORT
 DROP 12
 ORG 320
PAGETURN BALR 10,0
WORK EQU *
 USING WORK,10
 LM 1,5,PARAMS
COPY MVC 0(256,2),0(1)
 LA 1,256(1)
 LA 2,256(2)
 BCT 3,COPY
 ST 5,0(4)
 PC WORK,2
 ORG 352
 DROP 10
 USING HERE,12
CHILD LA 15,252
 CR 13,15
 BE RESUMEPC
 LA 15,254
 CR 13,15
 BNE INTERACTIVE
 L 15,PCWORD
 ST 2,0(15)
 B CALL
 ORG 384
PARAMS DS 5F
PCWORD DC F'${dirFrame + directorCounter}'
 DROP 12
 ORG 416
PAGEIN BALR 12,0
PFBASE EQU *
 USING PFBASE,12
 L 6,TURNPC
 PC 3870(11),4
TURNPC DS F
 DROP 12
 ORG 432
 USING HERE,12
TRAP L 14,TRAPADR
 BR 14
TRAPADR DC F'${faultAt + 2}'
 ORG 448
CHANNEL LA 13,16
 CR 15,13
 BC 7,TRAP
 L 13,IOJOB
 MVI 125(13),2
 L 14,QADDR
 L 15,4(14)
 LTR 15,15
 BC 7,NOTEMPTY
 LR 15,14
NOTEMPTY ST 13,0(15)
 ST 13,4(14)
 PC 3582(11),1
IOJOB DS F
QADDR DS F
 ORG 2048
BASEPORT CLI 126(14),3
 BNE TERMSVC
 LA 15,251
 B CHKSVC
TERMSVC CLI 126(14),1
 BC 7,FAIL
INTERACTIVE LA 15,254
 CR 13,15
 BC 8,CALL
 LA 15,253
CHKSVC CR 13,15
 BC 7,FAIL
 CLI ACTIVE,0
 BC 7,FAIL
 MVI 125(14),3
 L 6,GIVEPC
 PC BACK,4`;
// One shared Director page, visible only while the service is running.
// Read (1), character output (3/5) and counted strings (6/7).
const director = `SWITCH1 BALR 5,0
D EQU *
 USING D,5
 LA 2,1
 CR 0,2
 BC 8,READ
 LA 2,3
 CR 0,2
 BC 8,ONE
 LA 2,5
 CR 0,2
 BC 8,ONE
 LA 2,7
 CR 0,2
 BC 8,STRING
 LA 2,6
 CR 0,2
 BC 7,FAIL
STRING EQU *
 SR 2,2
 IC 2,0(1)
 LTR 2,2
 BC 8,DONE
 L 3,OUT
LOOP IC 4,1(1)
 BAL 6,PUT
 LA 1,1(1)
 BCT 2,LOOP
 B SAVE
ONE L 3,OUT
 LR 4,1
 BAL 6,PUT
SAVE ST 3,OUT
DONE SVC 4
PUT C 3,LIMIT
 BC 10,FAIL
 STC 4,0(3)
 LA 3,1(3)
 BCR 15,6
READ L 3,IN
 C 3,ENDIN
 BC 10,FAIL
 SR 1,1
 IC 1,0(3)
 LA 3,1(3)
 ST 3,IN
 SVC 4
FAIL IDL 0,0
OUT DC F'67584'
LIMIT DC F'69632'
IN DC F'66560'
ENDIN DS F`;
// EDINNER also needs READ CH (4) and NEXT CH (18). Keep the normal
// Director data and failure address at their existing disc offsets.
export const editorDirector = systemCode('editorDirector', director.replace(' BC 7,FAIL', ' BC 7,EXTRA') + `
EXTRA LA 2,4
 CR 0,2
 BC 8,READ
 LA 2,18
 CR 0,2
 BC 7,FAIL
 L 3,IN
 C 3,ENDIN
 BC 10,FAIL
 SR 1,1
 IC 1,0(3)
 SVC 4`);
const bootstrap = ` DC X'454D4153'
 DC F'1'
 DC F'12800'
 DC F'0'
 ORG 3584
RESTART BALR 1,0
 LM 10,13,14(1)
 BCR 15,10
 ORG 3600
 DC F'${origin}'
 DC F'${frame}'
 DC F'${base}'
 DC F'${gla}'
 ORG 3632`;
const bootText = supervisorSource(true) + '\n' + bootstrap;
const boot = systemCode('boot', bootText), kernel = systemCode('gate', gate), support = systemCode('director', director);
const gateAt = 0x3600, dirVirtual = 0x10000, st = 0x4000, pt = 0x5000;
const k = (label) => gateAt + kernel.symbols.get(label);
// Weight in P3 R15, interrupted P1 counter in R2. Only an interactive
// child outside Director can use this reconstructed recovery path.
export const faultGate = systemCode('faultGate', ` SR 15,15
 BALR 12,0
FBASE EQU *
 USING FBASE,12
 L 14,ROOT
 CLI ${kernel.symbols.get('ACTIVE')}(14),0
 BNE REJECT
 L 13,${kernel.symbols.get('CURPTR')}(14)
 LTR 13,13
 BE REJECT
 L 13,0(13)
 CLI 126(13),2
 BNE REJECT
 LTR 15,15
 BNE HARDWARE
 L 13,FRAME
 CLI ${consoleRequest}(13),0
 BE CONTINUE
 LA 15,128
 B POST
HARDWARE LA 13,104
 CR 15,13
 BE POST
 LA 13,120
 CR 15,13
 BE POST
 LA 13,84
 CR 15,13
 BE POST
 LA 13,88
 CR 15,13
 BE POST
 LA 13,92
 CR 15,13
 BNE REJECT
POST L 13,FRAME
 ST 15,${signalWeight}(13)
 ST 2,${directorCounter}(13)
 LA 12,${kernel.symbols.get('HERE')}(14)
 B ${kernel.symbols.get('CALL')}(14)
REJECT LTR 15,15
 BNE BADFAULT
CONTINUE PC 3582(11),6
BADFAULT B ${kernel.symbols.get('FAIL')}(14)
ROOT DC F'${gateAt}'
FRAME DC F'${dirFrame}'`);
const d = (label) => dirFrame + support.symbols.get(label);
const bootProgram = {
    instructions: listing(bootText, boot.instructions),
    stop: 0x3200,
    fail: entry + boot.symbols.get('FAIL'),
    limit: 180,
};
const tableEntry = (page) => pt + 4 * page;
const present = (page, addr) => 0x80000000 | ((page & 15) << 12) | (addr >>> 12);
const supervisorLines = listing(gate, kernel.instructions.map((x) => x + gateAt - entry));
const directorLines = listing(director, support.instructions.map((x) => x + dirVirtual - entry));
export function programMemory(object) {
    const empty = { sections: Array.from({ length: 5 }, () => new Uint8Array()), links: [] };
    const { cpu: linked } = start(!object || object.libraries ? empty : object, 0x200000);
    if (object?.libraries)
        stageProgram(linked.memory, object);
    const bytes = linked.memory;
    // Keep the real MINPERM formatters. Replace the listing handoff and IOCP
    // with calls through the paged Director. The P6 stop vector branches to 40.
    bytes.set(assemble(' SVC 2').bytes, 40);
    installConsole(bytes);
    return bytes;
}
export function installConsole(bytes) {
    bytes.set(assemble(' LA 0,6\n SVC 3\n LM 4,13,3272\n BCR 15,15').bytes, 3100);
    // IMP can keep loop state in R4-R6 across IOCP. Director uses all three.
    bytes.set(assemble(' ST 15,60(11)\n STM 4,6,16(11)\n SVC 3\n LM 4,15,16(11)\n BCR 15,15').bytes, base + 1512);
}
export const supervisor = {
    boot,
    bootProgram,
    kernel,
    support,
    gateAt,
    dirFrame,
    dirVirtual,
    st,
    pt,
    k,
    d,
    tableEntry,
    present,
};
export class ImpJob {
    cpu = new StateMachine({ bytes: new Uint8Array(), codeEnd: k('EXIT') }, 0x40000);
    view = new DataView(this.cpu.memory.buffer);
    pages = new Map();
    object;
    faults = 0;
    services = 0;
    userSteps = 0;
    get output() {
        const n = this.view.getUint32(d('OUT')) - 0x10800;
        if (n < 0 || n > 2048)
            throw Error('Bad Director output count');
        return new TextDecoder().decode(this.cpu.memory.slice(dirFrame + 2048, dirFrame + 2048 + n));
    }
    get resident() {
        const entries = [];
        for (const page of [3, 16, ...this.pages.keys()]) {
            const word = this.view.getUint32(tableEntry(page));
            if (word >>> 31)
                entries.push({ page, frame: word & 4095 });
        }
        return entries;
    }
    get inDirector() {
        return !!this.cpu.memory[k('ACTIVE')];
    }
    constructor(source, input = '') {
        const { cpu, view } = this;
        if (input.length > 512 || /[^\x00-\x7f]/.test(input))
            throw Error('Input must be up to 512 ASCII characters');
        this.object = compile918(source);
        const codeSize = this.object.sizes[0] + this.object.sizes[3];
        if (codeSize > 16384)
            throw Error('Job exceeds 16 KiB code and shared data');
        const bytes = programMemory(this.object);
        // The backing store is staged in high physical memory for the P2 mover.
        const regions = [
            [0, 4096],
            [gla, 8192],
            [frame, 8192],
            [base, 4096],
            [origin, codeSize],
        ];
        for (const [address, size] of regions)
            for (let page = address >>> 12; page * 4096 < address + size; page++) {
                const slot = 0x20000 + this.pages.size * 4096;
                this.pages.set(page, slot);
                cpu.memory.set(bytes.subarray(page * 4096, page * 4096 + 4096), slot);
            }
        cpu.memory.set(kernel.bytes, gateAt);
        cpu.memory.set(faultGate.bytes, faultAt);
        cpu.memory.set(support.bytes, dirFrame);
        cpu.memory.set(new TextEncoder().encode(input), dirFrame + 1024);
        view.setUint32(d('ENDIN'), 66560 + input.length);
        cpu.scratch[0] = (31 << 24) | st;
        cpu.scratch[4] = k('PAGEFLT');
        for (let segment = 0; segment < 32; segment++)
            view.setUint32(st + 4 * segment, pt + 64 * segment);
    }
    *run() {
        const { cpu, view } = this;
        for (const event of coldBoot(cpu, processDisc(boot.bytes), 0x120, bootProgram)) {
            if (cpu.pc === 0x3200) {
                const p = this.pages.size * 4096 + 0x9000;
                cpu.memory.set(cpu.memory.slice(0x3200, 0x3230), p + 0x200);
                view.setUint32(tableEntry(3), present(3, p));
                event.detail = 'P1 starts the paged IMP launcher at 003200.';
                event.transition = true;
            }
            yield event;
        }
        while (!cpu.done) {
            if (cpu.steps >= 50000)
                throw Error('Paged job instruction limit');
            const state = cpu.state, pc = cpu.pc, mode = this.inDirector;
            if (state === 3 && pc === k('FAIL'))
                throw Error('Unsupported supervisor request');
            if (state === 1 && mode && pc === dirVirtual + support.symbols.get('FAIL'))
                throw Error(cpu.regs[0] === 1
                    ? 'End of Director input'
                    : 'Unsupported Director operation or output limit');
            let line = state === 1
                ? (mode ? directorLines : bootProgram.instructions).get(pc)
                : supervisorLines.get(pc);
            cpu.step();
            let detail = 'Next instruction at ' + hex(cpu.pc, 6) + '.';
            if (cpu.pageFault) {
                const f = cpu.pageFault, page = cpu.scratch[5] >>> 12, slot = this.pages.get(page);
                if (slot === undefined)
                    throw Error('Unallocated virtual page ' + hex(page, 3));
                const dest = 0x9000 + slot - 0x20000;
                [slot, dest, 16, f.entry, present(page, dest)].forEach((word, i) => view.setUint32(k('PARAMS') + 4 * i, word));
                this.faults++;
                line = 'PAGEFLT';
                detail =
                    'Page ' +
                        hex(page, 3) +
                        ' absent. P2 will copy 4,096 bytes to ' +
                        hex(dest, 6) +
                        ' and retry ' +
                        hex(pc, 6) +
                        '.';
            }
            else if (state === 1 && !mode) {
                this.userSteps++;
                line ??= mnemonic(cpu.opcode);
            }
            if (mode !== this.inDirector) {
                // SWITCH3 changes the Director PTE. Model the associative store purge.
                cpu.paging.flush();
                if (this.inDirector)
                    this.services++;
            }
            if (state === 3 && cpu.state === 1 && this.inDirector)
                detail = 'Director enters SWITCH1 for operation ' + cpu.regs[0] + '.';
            if (state === 1 && cpu.state === 3 && !cpu.pageFault)
                detail =
                    'Supervisor call ' +
                        (cpu.scratch[0x21] & 255) +
                        ' from ' +
                        (mode ? 'Director' : 'the program') +
                        '.';
            if (cpu.done)
                detail = 'Process exited through SVC 2.';
            yield {
                title: 'P' + state + ' · ' + hex(pc, 6) + ' · ' + (line ?? 'IMP'),
                detail,
                transition: state !== cpu.state,
            };
        }
    }
}
