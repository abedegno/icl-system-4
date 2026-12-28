// EMAP E8.3–6 reconstruction. P2 R1 holds the process record, R2 the
// frame record, R12 the code base, R14 the scheduler return address.
// Each frame has eight words: owner, virtual address, physical address,
// PTE address, PTE value, use history, reference timestamp and flags.
// Statistics per process: faults, pressure evictions, writes, strobe prunes,
// virtual size, then the flag reserving Director space for program jobs.
// Flags are the dirty and referenced bytes at offsets 28 and 29.
export const frameMap = 0x39000,
  statsOffset = 0x36000,
  staging = 0x7000;
// Place P1 above the unconverted operand window. The backing store,
// process limits and PTEs use relative addresses throughout.
export const userBase = 65536;
// The first 128 segments retain the login's existing relative addresses.
// IMPI uses the remaining 127 above them. Both use the same P1 tables.
export const activityBase = 0x800000, loginSize = 0x1000000 - userBase;
export const segmentTable = 0x3b000, pageTables = 0x3c000;
export const timePage = (page: number) => pageTables + page * 4;
export const consoleFrame = 0x6000, directorMap = 0x3530;
export const coreSource = ` DROP 10
 ORG 640
PAGETURN2 BALR 12,0
COREBASE EQU *
 USING COREBASE,12
 L 9,CURADDR
 L 1,0(9)
 L 8,STATOFF
 AR 8,1
 SSP 5(1),FAULT
 L 4,FAULT
 S 4,RELOC
 ST 4,FAULT
 C 4,16(8)
 BC 10,INVALID
 C 4,DIRPAGE
 BC 7,VALID
 CLI 20(8),1
 BC 8,INVALID
VALID CLI ASYNC,1
 BC 7,INSTALL
TOACTIVE ST 4,24(8)
 SDV 291,0
 BC 7,IOFAIL
 MVI 125(1),1
 L 15,SUSPEND
 BCR 15,15
INSTALL L 5,0(8)
 LA 5,1(5)
 ST 5,0(8)
 L 2,FRAMES
 L 3,NFRAME
 L 6,MAX
SEARCHF L 4,0(2)
 LTR 4,4
 BC 8,TOCORE
 C 6,24(2)
 BC 12,NEXTF
 L 6,24(2)
 LR 7,2
NEXTF LA 2,32(2)
 BCT 3,SEARCHF
 LR 2,7
 C 1,0(2)
 BC 7,OTHERJOB
 L 4,12(2)
 SR 5,5
 ST 5,0(4)
OTHERJOB BAL 13,EVICT
TOCORE ST 1,0(2)
 L 4,FAULT
 ST 4,4(2)
 SR 5,5
 ST 5,20(2)
 ST 5,24(2)
 ST 5,28(2)
 ST 2,REQUEST
 SDV 289,0
 BC 7,READFAIL
 L 5,BUFFER
 L 6,8(2)
 BAL 15,MOVE
 L 4,4(2)
 LR 5,4
 SRL 5,10
 A 5,PTBASE
 ST 5,12(2)
 N 4,PAGEMASK
 O 4,VALIDBIT
 L 6,8(2)
 SRL 6,12
 OR 4,6
 ST 4,16(2)
 ST 4,0(5)
 CLI 125(1),2
 BC 7,RETRYPG
 MVI 125(1),0
 BCR 15,14
RETRYPG PC COREBASE,2
INVALID IDL 0,0
READFAIL SR 5,5
 ST 5,0(2)
IOFAIL IDL 0,0
MAPCORE L 15,MAPCALL
 BALR 13,15
 L 2,FRAMES
 L 3,NFRAME
MAPLOOP C 1,0(2)
 BC 7,MAPNEXT
 L 4,12(2)
 L 5,16(2)
 ST 5,0(4)
MAPNEXT LA 2,32(2)
 BCT 3,MAPLOOP
 CLI 125(1),2
 BC 7,MAPPED
 L 8,STATOFF
 AR 8,1
 MVC FAULT(4),24(8)
 B INSTALL
MAPPED BCR 15,14
UNMAP LA 9,4
 B SCANCORE
COREMEM LA 9,1
 B SCANCORE
CORETAKE LA 9,2
 B SCANCORE
DISCARD LA 9,3
SCANCORE L 2,FRAMES
 L 3,NFRAME
SCANPAGE C 1,0(2)
 BC 7,ADVANCE
 L 4,12(2)
 SR 5,5
 ST 5,0(4)
 LA 4,4
 CR 9,4
 BC 8,ADVANCE
 LA 4,3
 CR 9,4
 BC 8,DROPFRAME
 LA 4,2
 CR 9,4
 BC 8,FLUSH
 L 4,20(2)
 SLL 4,1
 IC 5,29(2)
 OR 4,5
 MVI 29(2),0
 ST 4,20(2)
 N 4,USEMASK
 BC 7,ADVANCE
 L 8,STATOFF
 AR 8,1
 L 5,12(8)
 LA 5,1(5)
 ST 5,12(8)
FLUSH BAL 13,FROMCORE
 B FREE
* Returning from an activity leaves the lower subsystem mappings intact.
DROPFRAME CLI 13(1),129
 BNE FREE
DROPBOUND CLI 5(2),128
 BL ADVANCE
FREE SR 5,5
 ST 5,0(2)
ADVANCE LA 2,32(2)
 BCT 3,SCANPAGE
 BCR 15,14
EVICT L 8,STATOFF
 A 8,0(2)
 L 5,4(8)
 LA 5,1(5)
 ST 5,4(8)
FROMCORE CLI 28(2),0
 BC 8,CLEAN
 L 5,8(2)
 L 6,BUFFER
 BAL 15,MOVE
 ST 2,REQUEST
 SDV 290,0
 BC 7,IOFAIL
 L 8,STATOFF
 A 8,0(2)
 L 5,8(8)
 LA 5,1(5)
 ST 5,8(8)
 MVI 28(2),0
CLEAN BCR 15,13
MOVE LA 7,16
BLOCK MVC 0(256,6),0(5)
 LA 5,256(5)
 LA 6,256(6)
 BCT 7,BLOCK
 BCR 15,15
CURADDR DC A(CURRENT+14336)
FRAMES DC F'${frameMap}'
STATOFF DC F'${statsOffset}'
BUFFER DC F'${staging}'
PTBASE DC F'${pageTables}'
RELOC DC F'${userBase}'
DIRPAGE DC X'00010000'
MAPCALL DC F'${directorMap}'
MAX DC X'7FFFFFFF'
VALIDBIT DC X'80000000'
PAGEMASK DC X'0000F000'
USEMASK DC F'255'
NFRAME DS F
FAULT DS F
REQUEST DS F
SUSPEND DC A(CPUGIVE+14336)
ASYNC DS F`;
