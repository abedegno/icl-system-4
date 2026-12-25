import { systemCode } from './system-code.js?v=152966fcffe6';
import { entry, loader, coldBoot, listing } from './reloader.js?v=57368bf94353';
import { hex } from './machine.js?v=fcd43077ca7d';
// One synthetic saved process. The fifth record is staged during reload.
// CONTROL3 uses R11–14 for work. Other registers alias scratchpad controls.
const layout = ` ORG 56
EXPECTED DC X'2000246848010000'
 ORG 64
CHAIN DS 5D
TEMPLATE DC X'0500260040000018'
 DC X'A5002620400000A0'
 DC X'A500280040000010'
 DC X'A5002810400001F0'
 DC X'A500300000000040'
 DROP 11
 ORG 1024`;
const control = (paged) => `NEWSTART BALR 11,0
CONTROL EQU *
 USING CONTROL,11
 LA 6,INITIAL
 PC SETUP,4
 ORG 1040
SETUP L 12,DEST
 L 13,16(12)
 S 13,12(12)
 SRL 13,2
 ST 13,LENGTH
 BAL 14,PROTECT
 LA 15,128
 PC SWITCH3,4
PROTECT CLI 20(12),5
 BC 7,REJECT
 MVI 21(12),5
 MVI QUEUE+3,1
 BCR 15,14
SWITCH3 LA 13,128
 CR 15,13
 BC 8,PLENTRY
 LA 13,72
 CR 15,13
 BC 8,TICK
 LA 13,80
 CR 15,13
 BC 7,REJECT
 LR 13,1
 N 13,BYTE
 LA 14,1
 CR 13,14
 BC 8,RESUME
 LA 14,2
 CR 13,14
 BC 7,REJECT
 B FINISH
TICK L 13,TICKS
 LA 13,1(13)
 ST 13,TICKS
RESUME PC SWITCH3,1
PLENTRY L 2,CURRENT
 LTR 2,2
 BC 8,REJECT
 L 0,IMR
 LA 1,${paged ? 1536 : 1024}
 PC ${paged ? '3582(11)' : 'SWITCH3'},6
REJECT IDL 0,0
FINISH IDL 0,0
 DROP 11`;
// E2.1 reduced to a single queue. Service numbers 1 and 2 select
// DISCSTART and CREATOR2. The volume and process identifiers are fixtures.
const main = `INITIAL BALR 11,0
MAIN EQU *
 USING MAIN,11
 L 3,DEST
 LA 4,SERVICE
 LA 5,DEVICES
 LA 6,PARAM
 LA 7,QUEUE
 LA 8,ENDQ
 STM 4,8,0(3)
 MVC 20(1,3),CAUSE
 PC PRIORITY,2
PRIORITY L 4,LENGTH
 LA 5,QUEUE
SCAN L 1,0(5)
 LTR 1,1
 BC 7,DISPATCH
 LA 5,4(5)
 BCT 4,SCAN
 B RETURN
DISPATCH EQU *
 SLL 1,2
 L 2,SERVICE(1)
 SR 1,1
 ST 1,0(5)
 BALR 14,2
 B PRIORITY
DISCSTART L 7,RECORD
 L 8,0(7)
 C 8,DEVICES
 BC 7,BADVOL
 MVI QUEUE+3,2
 BCR 15,14
CREATOR2 L 8,4(7)
 C 8,PID
 BC 7,BADPROC
 L 9,8(7)
 C 9,STARTPC
 BC 7,BADPROC
 MVC 0(48,9),16(7)
 ST 8,PARAM
 ST 9,CURRENT
 MVI 21(3),0
 BCR 15,14
RETURN PC PRIORITY,2
BADVOL IDL 0,0
BADPROC IDL 0,0
 ORG 1408
DEST DC F'8192'
BYTE DC F'255'
IMR DC X'00340000'
LENGTH DC F'0'
SERVICE DC F'0'
 DC A(DISCSTART+9216)
 DC A(CREATOR2+9216)
DEVICES DC X'454D4153'
PARAM DC F'0'
QUEUE DS 4F
ENDQ EQU *
CURRENT DC F'0'
RECORD DC F'12288'
PID DC F'1'
STARTPC DC F'12800'
TICKS DC F'0'
CAUSE DC X'05'
 DROP 11
 ORG 1536`;
const processSource = ` DC X'454D4153'
 DC F'1'
 DC F'12800'
 DC F'0'
 ORG 3584
RESTART BALR 11,0
 LA 1,40
ASK SVC 1
 LA 2,2
 AR 1,2
 ST 1,30(11)
 SVC 2
 ORG 3632`;
export const supervisorSource = (paged) => [loader(5), layout, control(paged), main].join('\n');
export const processSourceText = supervisorSource(false) + '\n' + processSource;
const image = systemCode('process', processSourceText);
const position = (name) => entry + image.symbols.get(name);
export const processProgram = {
    stop: position('FINISH'),
    fail: position('FAIL'),
    limit: 200,
    instructions: listing(processSourceText, image.instructions),
};
export const locations = {
    length: position('LENGTH'),
    current: position('CURRENT'),
    result: 0x3220,
    call: position('ASK'),
    cause: position('CAUSE'),
    ticks: position('TICKS'),
    queue: position('QUEUE'),
    pid: position('PARAM'),
};
export function processDisc(bytes = image.bytes) {
    const boot = new Uint8Array(24), v = new DataView(boot.buffer);
    v.setUint32(0, entry);
    v.setUint32(8, 0xa5000000 | entry);
    v.setUint32(12, 160);
    return [
        boot,
        bytes.slice(0, 160),
        bytes.slice(1024, 1040),
        bytes.slice(1040, 1536),
        new Uint8Array([...bytes.slice(1536, 1552), ...bytes.slice(3584)]),
    ];
}
const errors = new Map([
    ['BADVOL', 'DISCSTART rejected the volume identifier'],
    ['BADPROC', 'CREATOR2 rejected the saved process'],
    ['REJECT', 'CONTROL3 stopped on an unsupported request'],
].map(([name, msg]) => [position(name), msg]));
export function* startProcess(cpu, records = processDisc()) {
    let previous = cpu.state;
    for (const event of coldBoot(cpu, records, 0x120, processProgram)) {
        const error = errors.get(cpu.pc);
        if (error)
            throw Error(error);
        if (previous === 3 && cpu.state === 3 && cpu.interruptWeight === 80) {
            event.detail =
                'P3 → P3 · Pending SVC ' + (cpu.scratch[0x21] & 255) + ', weight 80. P1 stays suspended.';
        }
        event.transition = previous !== cpu.state || cpu.interruptWeight !== undefined;
        if (previous !== cpu.state) {
            const interrupted = cpu.state === 3 && previous === 1;
            event.detail =
                'P' +
                    previous +
                    ' → P' +
                    cpu.state +
                    ' · ' +
                    (interrupted
                        ? (cpu.regs[15] === 72 ? 'Clock' : 'SVC ' + (cpu.scratch[0x21] & 255)) +
                            ', weight ' +
                            cpu.regs[15] +
                            '. '
                        : '') +
                    'Next instruction at ' +
                    hex(cpu.pc, 6) +
                    '.';
        }
        if (cpu.pc === processProgram.stop)
            event.detail =
                'Process 1 returned to SWITCH3. Result ' +
                    new DataView(cpu.memory.buffer).getUint32(locations.result) +
                    '.';
        previous = cpu.state;
        yield event;
    }
}
