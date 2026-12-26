import { assemble } from './usercode.js?v=3aef9db61412';
import { StateMachine, flags } from './states.js?v=4cb6e44dfc8b';
import { decodeCommand, initialLoad, readChain, startChain } from './ipl.js?v=52b40eba7e08';
import { deposit, entry } from './reloader.js?v=65567bcf2040';
// EMAP B, C1–7, D3, D7 and E1.1. Local Deposit layout, byte offsets.
// Cause numbers follow the cases on pp.64–65. The scan supplies no
// encoding of the switches, recovery actions or printed restart numbers.
export const dep = {
    service: 0,
    devices: 4,
    parameters: 8,
    first: 12,
    end: 16,
    cause: 20,
    action: 21,
    phase: 22,
    retries: 23,
    clock: 24,
    failedAt: 28,
    console: 32,
    dump: 36,
    medium: 40,
    modules: 44,
    priorityLength: 48,
    loads: 52,
    power: 56,
    fault: 57,
    version: 58,
    detail: 60,
};
export const actions = [
    'none',
    'DISCSTART',
    'INITIALISE',
    'DEVICEFAIL',
    'CONSOLEFAIL',
    'SLOWDEVICEFAIL',
    'DIRECTOR FAIL',
    'EXECUTIVE CONTROL',
    'engineers',
    'repeat ACORN',
    'ACORN',
    'reload',
    'alternate',
    'engineers then ACORN',
    'engineers then check volumes',
];
export const phases = [
    'normal',
    'ACORN',
    'DISCSTART',
    'DEVICEFAIL',
    'ACTIVEFAIL',
    'IMMEDIATEFAIL',
    'ARCHIVEFAIL',
    'CONSOLEFAIL',
    'SLOWDEVICEFAIL',
    'INITIALISE',
    'RESTART2',
];
const message = (text) => [...text.padEnd(48)].map((c) => c.charCodeAt(0).toString(16)).join('');
// RELOADER remains resident. The channel repositions at the start of
// the selected medium and skips the two IPL records in scratch storage.
export const controlSource = `RELOADER BALR 11,0
BASE EQU *
 USING BASE,11
 L 12,DEPOSIT
 XC 36(4,12),36(12)
 L 13,40(12)
 LA 14,CHAIN
 ST 14,72
 SDV 0(13),0
 BC 7,LOADFAIL
 LA 14,NEWSTART
 BCR 15,14
LOADFAIL IDL 0,0
DEPOSIT DC F'8192'
 ORG 80
CHAIN DC X'0500260040000018'
 DC X'A500262040000100'
 DC X'A500280040000C00'
 DC X'A500400000004000'
 DROP 11
 ORG 1024
NEWSTART BALR 11,0
CBASE EQU *
 USING CBASE,11
 L 12,DP
 L 13,52(12)
 LA 13,1(13)
 ST 13,52(12)
 MVC 58(1,12),VERSION
 LSP 14(1),P4ADDR
 LSP 36(3),P2INIT
 PC SETUP,4
SETUP L 13,16(12)
 S 13,12(12)
 SRL 13,2
 ST 13,48(12)
 MVC 36(4,12),DUMPLOC
 MVI 21(12),1
 B READY
READY IDL 0,0
CONTROL3 BALR 11,0
REBASE EQU *
 DROP 11
 USING REBASE,11
 L 12,DP
 CLI 22(12),10
 BC 2,ERROR4
 CLI 22(12),0
 BC 7,DURING
NORMAL SR 13,13
 IC 13,20(12)
 LTR 13,13
 BC 8,ERROR4
 LA 14,20
 CR 13,14
 BC 2,ERROR4
 IC 13,ROUTES(13)
ANSWER STC 13,21(12)
 CLI 21(12),8
 BC 8,ERROR4
 CLI 21(12),11
 BC 8,RELOAD
COMPLETE IDL 0,0
DURING CLI 22(12),1
 BC 7,NOTACORN
 MVI 21(12),9
 CLI 20(12),12
 BC 4,ERROR4
 CLI 20(12),18
 BC 2,ERROR4
 MVI 21(12),13
 B ERROR4
NOTACORN CLI 22(12),2
 BC 7,OTHER
 CLI 20(12),12
 BC 4,SOFTWARE
 CLI 20(12),18
 BC 12,ENGINEER
SOFTWARE EQU *
 CLI 23(12),0
 BC 7,SECOND
 MVI 23(12),1
 B RETRY
SECOND CLI 23(12),1
 BC 7,ESCALATE
 MVI 23(12),2
 MVC 40(4,12),ALTMED
 B RELOAD
ESCALATE MVI 21(12),10
 B ERROR4
OTHER CLI 22(12),9
 BC 4,ENGINEER
RETRY MVI 21(12),1
 B COMPLETE
ENGINEER MVI 21(12),14
ERROR4 LSP 14(2),P4ADDR
 PC COMPLETE,0
RELOAD L 14,LOADER
 BCR 15,14
TESTCORE IC 15,0(15)
TESTPAD LR 14,7
TESTPOWER LR 14,14
 B COMPLETE
 DROP 11
INITIAL BALR 11,0
IBASE EQU *
 USING IBASE,11
 L 3,DP
 LM 4,8,TABLES
 STM 4,8,0(3)
 PC INITIALWAIT,2
INITIALWAIT IDL 0,0
 DROP 11
SWITCH4 BALR 11,0
FOUR EQU *
 USING FOUR,11
 L 9,DP
 LTR 15,15
 BC 8,POWRFAIL
 LA 1,4
 CR 15,1
 BC 7,CTRLERR
 LR 1,13
 N 1,SCRATCH
 BC 7,PADFAIL
 LTR 13,13
 BC 4,CORFAIL
 B CTRLERR
PADFAIL MVI 20(9),1
 LA 6,PADTEXT
 B MESSAGE
CORFAIL XC 44(4,9),44(9)
 SR 5,5
 LA 6,44(9)
 LA 7,4
MODULE L 4,SIZE
PROBE N 13,CLEAR
 IC 3,0(5)
 LTR 13,13
 BC 10,GOOD
 MVI 0(6),1
GOOD LA 5,1(5)
 BCT 4,PROBE
 LA 6,1(6)
 BCT 7,MODULE
 CLI 44(9),0
 BC 8,SURVIVE
 MVI 20(9),2
 LA 6,CORETEXT
 B MESSAGE
SURVIVE MVI 20(9),12
 SSP 35(1),IFR
 NI IFR+3,253
 LSP 35(1),IFR
 LSP 42(1),P3ADDR
 PC AGAIN,2
AGAIN IDL 0,0
POWRFAIL SSP 0(128),256(9)
 MVI 20(9),3
 MVI 56(9),1
 MVC 28(4,9),24(9)
 B HALT
CTRLERR MVI 57(9),1
 MVC 28(4,9),24(9)
 BAL 8,DUMP
 LA 6,ERRTEXT
 CLI 21(9),8
 BC 8,ENG
 CLI 21(9),14
 BC 8,ENG
 CLI 21(9),13
 BC 8,ACENG
 CLI 21(9),9
 BC 8,AC
 CLI 21(9),10
 BC 7,MESSAGE
AC LA 6,ACTEXT
 B MESSAGE
ACENG LA 6,AETEXT
 B MESSAGE
ENG LA 6,ENGTEXT
MESSAGE ST 6,OUT
 MVI OUT,1
 LA 1,OUT
 ST 1,72
 L 2,32(9)
 SDV 0(2),0
 BC 7,IOFAIL
HALT IDL 0,0
IOFAIL IDL 0,0
DUMP L 2,36(9)
 LTR 2,2
 BCR 8,8
 SSP 0(128),256(9)
 LA 1,SAVE
 ST 1,72
 SDV 0(2),0
 BC 7,IOFAIL
 BCR 15,8
IFR DS F
DP DC F'8192'
SIZE DC F'16384'
SCRATCH DC X'10000000'
CLEAR DC X'7FFFFFFF'
P4ADDR DC A(SWITCH4+9216)
 DC F'6'
P3ADDR DC A(CONTROL3+9216)
P2INIT DC F'3'
 DC F'0'
 DC A(INITIAL+9216)
LOADER DC F'9216'
DUMPLOC DC F'291'
ALTMED DC F'289'
TABLES DC F'32768'
 DC F'36864'
 DC F'40960'
 DC F'37888'
 DC F'37900'
ROUTES DC X'000101010101010B0B0B0202080303030304050607'
VERSION DC X'01'
SAVE DS 0D
 DC X'0100000040000000'
 DC X'0100210000000200'
OUT DS 0D
 DC X'0100000000000030'
PADTEXT DC X'${message('SCRATCHPAD PARITY  RESTART 1')}'
CORETEXT DC X'${message('FIRST CORE MODULE  RESTART 2')}'
ERRTEXT DC X'${message('CONTROL ERROR  RELOAD SUPERVISOR  RESTART 4')}'
ENGTEXT DC X'${message('CALL ENGINEERS  CHECK VOLUMES BEFORE RESTART')}'
AETEXT DC X'${message('CALL ENGINEERS THEN REPEAT ACORN')}'
ACTEXT DC X'${message('OPERATOR INITIATE ACORN')}'
 DROP 11
 ORG 4096`;
const image = assemble(controlSource);
const pc = (name) => entry + image.symbols.get(name);
const points = new Map([
    'RELOADER',
    'NEWSTART',
    'INITIAL',
    'SETUP',
    'CONTROL3',
    'SWITCH4',
    'PADFAIL',
    'CORFAIL',
    'POWRFAIL',
    'CTRLERR',
    'MESSAGE',
    'DUMP',
    'ERROR4',
    'RELOAD',
    'SURVIVE',
    'READY',
    'COMPLETE',
    'LOADFAIL',
    'HALT',
    'IOFAIL',
].map((name) => [pc(name), name]));
function disc(version) {
    const boot = new Uint8Array(24);
    const words = new DataView(boot.buffer);
    words.setUint32(0, entry);
    words.setUint32(8, 0xa5000000 | entry);
    words.setUint32(12, 256);
    const supervisor = image.bytes.slice(1024);
    supervisor[image.symbols.get('VERSION') - 1024] = version;
    return [boot, image.bytes.slice(0, 256), supervisor, new Uint8Array(16384)];
}
export class Control {
    cpu = new StateMachine({ bytes: new Uint8Array(), codeEnd: -1 }, 65536);
    d = new DataView(this.cpu.memory.buffer, deposit, 1024);
    media = new Map([
        [288, disc(1)],
        [289, disc(2)],
    ]);
    trace = [];
    paper = [];
    dumps = new Map();
    transfers = [];
    probes = 0;
    get action() {
        return actions[this.d.getUint8(dep.action)];
    }
    constructor(load = true) {
        this.d.setUint32(dep.console, 0x201);
        if (load)
            this.boot(5);
    }
    boot(cause = this.d.getUint8(dep.cause), medium = 288) {
        const records = this.media.get(medium);
        if (!records)
            throw Error('Missing system medium');
        this.d.setUint32(dep.medium, medium);
        this.d.setUint8(dep.cause, cause);
        this.d.setUint8(dep.retries, 0);
        this.d.setUint8(dep.phase, 0);
        for (const event of initialLoad(this.cpu, records, medium))
            this.trace.push(event.title);
        return this.run();
    }
    // The adapter supplies media, never the restart decision.
    device(selector) {
        const cpu = this.cpu;
        const command = startChain(cpu);
        if (!command)
            return 1;
        this.transfers.push(selector);
        const records = this.media.get(selector);
        if (records) {
            try {
                for (const _ of readChain(cpu, records, selector, command.at, command.key)) {
                }
            }
            catch {
                return 1;
            }
            return 0;
        }
        const output = [];
        if (selector !== 0x201 && selector !== 0x123)
            return 3;
        for (let addr = command.at;; addr += 8) {
            const c = decodeCommand(cpu.store.view, addr);
            if (c.command !== 1)
                return 1;
            const data = new Uint8Array(c.count);
            const transfer = cpu.store.transfer({
                selector,
                address: c.target,
                data,
                direction: 'out',
                key: command.key,
            });
            if (transfer.error)
                return 1;
            for (const byte of data)
                output.push(byte);
            if (!c.chain)
                break;
        }
        if (selector === 0x201)
            this.paper.push(new TextDecoder().decode(Uint8Array.from(output)).trim());
        else
            this.dumps.set(selector, Uint8Array.from(output));
        return 0;
    }
    run() {
        const cpu = this.cpu;
        cpu.startDevice = (n) => this.device(n);
        const probe = pc('PROBE');
        for (let i = 0; i < 600000; i++) {
            if (cpu.pc === probe)
                this.probes++;
            const label = points.get(cpu.pc);
            if (label) {
                this.trace.push('P' + cpu.state + ' ' + label);
                if (['HALT', 'COMPLETE', 'READY', 'LOADFAIL', 'IOFAIL'].includes(label))
                    return label;
            }
            cpu.step();
        }
        throw Error('Control did not reach an operator stop at ' + cpu.pc);
    }
    interrupt(kind, at = 0x5000, time = 0) {
        const cpu = this.cpu;
        this.d.setUint32(dep.clock, time);
        this.d.setUint8(dep.action, 0);
        cpu.scratch[40] = flags.power | flags.machine;
        cpu.scratch[14] = pc('SWITCH4');
        cpu.monitor(pc(kind === 'core'
            ? 'TESTCORE'
            : kind === 'scratch'
                ? 'TESTPAD'
                : kind === 'power'
                    ? 'TESTPOWER'
                    : 'ERROR4'));
        cpu.regs[11] = pc('REBASE');
        cpu.regs[12] = deposit;
        if (kind === 'core') {
            cpu.store.injectParity(at);
            cpu.regs[15] = at;
        }
        else if (kind === 'scratch')
            cpu.injectScratchParity(39);
        else if (kind === 'power')
            cpu.request(flags.power);
        else
            this.d.setUint8(dep.cause, 4);
        return this.run();
    }
    protect(cause, phase = 'normal', detail = 0) {
        if (!Number.isInteger(cause) || cause < 1 || cause > 20 || !phases.includes(phase))
            throw Error('Unknown D3 entry');
        this.d.setUint8(dep.cause, cause);
        this.d.setUint8(dep.phase, phases.indexOf(phase));
        this.d.setUint8(dep.action, 0);
        this.d.setUint32(dep.detail, detail);
        this.cpu.monitor(pc('CONTROL3'));
        return this.run();
    }
}
// D3 pp.64–65 groups faults by failing unit. A device failure reported
// by DISC is a different event from a program failure inside DISC.
export const mainFaults = [
    [7, 'INITIAL PRIORITY PARAM2 CONFIRM PARAMOFF SUSPEND WAKE'],
    [
        8,
        'DRUM DISC RDU DRUMDISC DRUMRDU MAGTAPE CPUGIVE COREGIVE TOCORE PAGETURN2 CORETAKE FROMCORE CORMEM COREMEM ACTIVEGIVE TOACTIVE ACTIVETAKE FROMACTIVE ACTIVEMEM CREATOR2 DESTROYER2 LOADUP',
    ],
    [9, 'CONSOLE SLOWDEVICE2'],
    [10, 'ALARMCLOCK DISCTAPE RDUTAPE TAPETAPE OPCOMM TIMEDAY2 TIMEDATE2 CLOCK2'],
    [11, 'OVERLOAD'],
];
export function faultCase(unit) {
    const row = mainFaults.find(([, list]) => list.split(' ').includes(unit));
    if (!row)
        throw Error('No D3 classification for ' + unit);
    return row[0];
}
