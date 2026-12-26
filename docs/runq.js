import { systemCode } from './system-code.js?v=b074cfe7bf3d';
import { reportAt, reportTo } from './compiler-port.js?v=96e33d2c7817';
import { coreSource } from './core.js?v=b1c106de99cd';
import { supervisor } from './paged-imp.js?v=5996b2a6da66';
// A reconstruction of MAIN's runnable list. All links are physical addresses.
// Process record: next, id, P1 controls + IFR, 16 GPRs, 4 FP registers,
// saved Director return counter and active byte.
export const records = 0x4200, stride = 128, queueBase = 0x3800;
const { kernel, gateAt } = supervisor;
const saved = kernel.symbols.get('SAVED'), active = kernel.symbols.get('ACTIVE');
// OP 7 asks CREATEP to allocate a slot, or reuse ARG for compiler handoff.
// NEWID and INITIAL are adjacent for the 20-byte copy into record+4.
// NEWSTAT bytes 20..22 select Director space, resident entry and image I/O.
// No slot is published until all five ranges have transferred. ARG returns
// zero on exhaustion or one on a failed device command.
//
// The extension above TERMSVC handles normal SVC 2, operator cancellation
// and faults. The statistics block holds the parent slot and job number
// (+32/+36) and the awaited child number (+40). A terminal resumes at
// decimal 640 with the child's number and outcome in R1/R2.
//
// P3 enters CPUGIVE on weight 72. Save the outgoing process, then use
// the same append path as admission. The console may stop at WAIT between
// slices. With no operator command pending, RUN removes the head and returns via P3 to check pending interrupts.
export const runSource = `CPUGIVE BALR 10,0
SAVEBASE EQU *
 USING SAVEBASE,10
 L 11,WAITADR
 L 1,CURRENT
 SSP 32(4),8(1)
 SSP 96(16),24(1)
 STD 0,88(1)
 STD 2,96(1)
 STD 4,104(1)
 STD 6,112(1)
 L 9,GATE
 MVC 120(4,1),${saved}(9)
 MVC 124(1,1),${active}(9)
 L 12,MEMBASE
 L 8,STATOFF
 L 7,44(8,1)
 S 7,GRANT
 A 7,TIMELEFT
 ST 7,44(8,1)
 CLI 125(1),0
 BC 7,SLEEP
 LTR 7,7
 BC 8,SAMPLE
 BAL 14,UNMAP
 B APPEND
SAMPLE BAL 14,COREMEM
 B APPEND
SLEEP BAL 14,UNMAP
 SR 4,4
 ST 4,CURRENT
 BCR 15,11
 DROP 10
WAIT BALR 10,0
BASE EQU *
 USING BASE,10
 L 11,WAITADR
 CLI OP,0
 BC 8,RUN
 CLI OP,6
 BC 8,IDLEIO
 L 1,ARG
 CLI OP,7
 BC 8,CREATEP
 CLI OP,2
 BC 8,ADMIT
 CLI OP,4
 BC 8,REMOVE
 CLI OP,5
 BC 8,ABANDON
 CLI OP,3
 BC 7,BAD
 MVI OP,0
 LA 2,HEAD
SEARCH L 3,0(2)
 LTR 3,3
 BC 8,BAD
 CR 3,1
 BC 8,UNLINK
 LR 2,3
 B SEARCH
UNLINK L 4,0(1)
 ST 4,0(2)
 C 1,TAIL
 BC 7,CLEAR
 LA 4,HEAD
 CR 2,4
 BC 7,NEWTAIL
 SR 2,2
NEWTAIL ST 2,TAIL
CLEAR SR 4,4
 ST 4,0(1)
 BCR 15,11
IDLEIO MVI OP,0
 LSP 42(1),GATE
 LSP 36(1),IOMASK
 LSP 36(1),ZERO
 LSP 42(1),RESUMEP
 BCR 15,11
REMOVE B SAVEALL
ABANDON B RETIRE
ADMIT MVI OP,0
APPEND BALR 10,0
JOIN EQU *
 DROP 10
 USING JOIN,10
 SR 4,4
 ST 4,0(1)
 L 2,TAIL
 LTR 2,2
 BC 7,LINK
 LA 2,HEAD
LINK ST 1,0(2)
 ST 1,TAIL
 SR 4,4
 ST 4,CURRENT
 BCR 15,11
 DROP 10
 USING BASE,10
RUN L 1,HEAD
 LTR 1,1
 BC 8,EMPTY
 L 2,0(1)
 ST 2,HEAD
 LTR 2,2
 BC 7,RESTORE
 ST 2,TAIL
RESTORE SR 4,4
 ST 4,0(1)
 ST 1,CURRENT
 L 9,GATE
 MVC ${saved}(4,9),120(1)
 MVC ${active}(1,9),124(1)
 LSP 32(4),8(1)
 LSP 96(16),24(1)
 LD 0,88(1)
 LD 2,96(1)
 LD 4,104(1)
 LD 6,112(1)
 LA 3,1
 L 2,HEAD
COUNT LTR 2,2
 BC 8,SLICE
 LA 3,1(3)
 L 2,0(2)
 B COUNT
SLICE SR 4,4
 L 5,QUANTUM
 SLL 5,1
 DR 4,3
 LTR 5,5
 BC 7,CAP
 LA 5,1
CAP C 5,QUANTUM
 BC 12,ARM
 L 5,QUANTUM
 B ARM
TIMED ST 5,GRANT
 ST 5,TIMELEFT
SELECTED L 12,MEMBASE
 BAL 14,MAPCORE
 PC 0(11),2
EMPTY BCR 15,11
BAD IDL 0,0
WAITADR DC A(WAIT+${queueBase})
GATE DC F'${gateAt}'
HEAD DS F
TAIL DS F
CURRENT DS F
QUANTUM DS F
STROBE DS F
GRANT DS F
TIMELEFT DS F
ARG DS F
OP DS F
MEMBASE DC A(COREBASE+14336)
IOMASK DC F'16'
ZERO DC F'0'
RESUMEP DC F'${supervisor.k('BACK')}'
NEWID DS F
INITIAL DS 4F
NEWSTAT DS 6F
SLOTS DC F'${records}'
ENDREC DC F'${supervisor.pt}'
${coreSource}
 DROP 12
 USING BASE,10
CREATEP MVI OP,0
 LTR 1,1
 BC 7,SETUP
 L 1,SLOTS
SEEK L 2,4(1)
 LTR 2,2
 BC 8,SETUP
 LA 1,${stride}(1)
 C 1,ENDREC
 BC 4,SEEK
 SR 1,1
 ST 1,ARG
 BCR 15,11
SETUP CLI NEWSTAT+22,1
 BC 7,INITREC
 LA 4,1152
 LA 7,60
 SDV 292,0
 BC 7,XFAIL
 L 8,BUFFER
 MVC PLAN(60),0(8)
 LA 13,PLAN
 LA 2,5
RANGE LM 4,6,0(13)
PAGE LR 7,6
 C 7,PAGESIZE
 BC 12,SHORT
 L 7,PAGESIZE
SHORT SDV 292,0
 BC 7,XFAIL
 SDV 293,0
 BC 7,XFAIL
 AR 4,7
 AR 5,7
 SR 6,7
 BC 2,PAGE
 LA 13,12(13)
 BCT 2,RANGE
INITREC XC 0(${stride},1),0(1)
 MVC 4(20,1),NEWID
 LR 8,1
 A 8,STATOFF
 MVC 0(24,8),NEWSTAT
 CLI NEWSTAT+21,1
 BC 7,READY
 MVC 16(4,1),BOOTPC
 MVI 126(1),1
READY ST 1,ARG
 B REGISTER
PAGESIZE DC F'4096'
 ORG 1600
REGISTER MVC 44(4,8),STROBE
 MVC 32(4,8),PARENT
 L 2,PARENT
 LTR 2,2
 BC 8,APPEND
 MVC 36(4,8),4(2)
 MVI 125(2),4
 A 2,STATOFF
 MVC 40(4,2),NEWID
 B APPEND
ARM L 8,STATOFF
 L 7,44(8,1)
 LTR 7,7
 BC 7,BOUND
 L 7,STROBE
 ST 7,44(8,1)
BOUND CR 5,7
 BC 12,TIMED
 LR 5,7
 B TIMED
SAVEALL MVI OP,0
 L 12,MEMBASE
 BAL 14,CORETAKE
 BAL 14,DRAIN
 BCR 15,11
DRAIN MVI 125(1),0
 CLI ASYNC,1
 BCR 7,14
 SDV 294,0
 BC 7,IOFAIL
 BCR 15,14
 DROP 10
TERMINATE BALR 15,0
ENDHERE EQU *
 USING ENDHERE,15
 L 10,QBASEPTR
 DROP 15
 USING BASE,10
 L 11,WAITADR
 L 1,CURRENT
 CLI 126(1),1
 BC 8,BADEXIT
 LA 2,1
 ST 2,OUTCOME
 LR 8,1
 A 8,STATOFF
 CLI 23(8),1
 BC 7,RETIRE
 SSP 96(2),OUTCOME
 L 6,RETURNLEN
 LTR 6,6
 BC 12,BADEXIT
 L 4,REPORT
 L 5,DEST
RESULTPG LR 7,6
 C 7,PAGESIZE
 BC 12,SENDPG
 L 7,PAGESIZE
SENDPG SDV 295,0
 BC 7,IOFAIL
 AR 4,7
 AR 5,7
 SR 6,7
 BC 2,RESULTPG
RETIRE MVI OP,0
 L 12,MEMBASE
 BAL 14,DISCARD
 BAL 14,DRAIN
 L 3,4(1)
 LR 8,1
 A 8,STATOFF
 L 2,32(8)
 L 5,36(8)
 XC 32(8,8),32(8)
 XC 0(${stride},1),0(1)
 XC CURRENT(4),CURRENT
 LTR 2,2
 BCR 8,11
 C 5,4(2)
 BCR 7,11
 CLI 126(2),1
 BCR 7,11
 CLI 125(2),4
 BCR 7,11
 LR 4,2
 A 4,STATOFF
 C 3,40(4)
 BCR 7,11
 XC 40(4,4),40(4)
NOTIFY ST 3,28(2)
 MVC 32(4,2),OUTCOME
 MVC 16(4,2),MAILPC
 MVI 125(2),0
 LR 1,2
 B APPEND
BADEXIT IDL 0,0
QBASEPTR DC A(BASE+${queueBase})
PARENT DS F
OUTCOME DS F
RETURNLEN DS F
REPORT DC F'${reportAt}'
DEST DC F'${reportTo}'
MAILPC DC F'640'
PLAN DS 15F
XFAIL LA 1,1
 ST 1,ARG
 BCR 15,11
BOOTPC DC F'512'
`;
export const queue = systemCode('queue', runSource);
export const q = (name) => queueBase + queue.symbols.get(name);
