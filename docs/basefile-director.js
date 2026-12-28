// A separate resident profile. The normal volume and 1969 reconstruction
// keep their own Director. These offsets and manager calls are local.
import { directorSource, interrupts220 } from './terminal-boot.js?v=d9946e5b4fd9';
import { base, frame } from './imp-object.js?v=13a143d520dd';
import { q } from './runq.js?v=877b82898e0f';
import { assemble } from './usercode.js?v=838c9f9ba41c';
// The installation job has already fixed all addresses. Every invocation
// enters compiled IMP at byte 16. R0 names the GLA file, R13 its body.
const source = directorSource
    .replace(/ L 10,INIT\n CLI LOADED[\s\S]*? ORG 256/, ` L 0,GLAFILE
 LM 10,13,INIT
 BCR 15,10
 ORG 200
INIT DS F
 DC F'${frame}'
 DC F'${base}'
 DC F'2031632'
GLAFILE DC F'2031616'
REPLACE B BOOTFAIL
 ORG 256`)
    .replace(/ BAL 9,MOUNT\n L 13,INIT[\s\S]*? B POLL/, ` BAL 9,BASEOPEN
 LA 10,16(12)
 ST 10,INIT
 MVI 1535,1
 MVI OP,10
 B CONTINUE`)
    .replace(' ORG 3904', `BASEOPEN XC BLOCK(32),BLOCK
 MVC PARAM(9),0(3)
 MVI PARAM+19,2
 MVI BLOCK+1,169
 BAL 15,SERVICE
 L 1,PARAM
 LTR 1,1
 BNE BOOTFAIL
 L 12,PARAM+4
 BCR 15,9
 ORG 3904`)
    .replace(' LH 11,BLOCK\n LA 12,240', ' LH 11,BLOCK\n B PUBCALL\nNORMAL LA 12,240');
// One 32-byte entry per name. +16 segment address, +20 reader count,
// +24 valid flag. The third count tracks private interpreters.
// CLAIM is private Director state. A later SETBASE cannot redirect CLOSE.
export const baseDirector = assemble(source + `
 ORG 5632
PUBCALL L 6,PUBDIR
 CLI BLOCK+1,217
 BE POFF
 CLI BLOCK+1,244
 BE STAGENEW
 CLI BLOCK+1,245
 BE PROMOTE
 CLI BLOCK+1,246
 BE QUERY
 CLC PARAM(5),BCINAME
 BNE NORMAL
 CLI BLOCK+1,170
 BE RELEASEB
 CLI BLOCK+1,169
 BNE NORMAL
 CLI PARAM+19,2
 BNE INVALID
 L 5,CLAIM
 LTR 5,5
 BNE FIVE
 CLC SYSNAMES+16(16),0(6)
 BE ACQUIRE
 LA 6,32(6)
 CLC SYSNAMES+16(15),0(6)
 BE ACQUIRE
 LA 6,32(6)
ACQUIRE CLI 24(6),1
 BNE TWO
 L 4,20(6)
 LA 4,1(4)
 ST 4,20(6)
 ST 6,CLAIM
 MVC PARAM+4(4),16(6)
* Console startup only. Queue the process report before entering P1.
 XC REPORTS(64),REPORTS
 MVI REPORTS+3,1
 MVC REPORTS+16(4),GLAFILE
 MVI REPORTS+23,32
 MVI REPORTS+35,6
 MVC REPORTS+44(4),CONSOLENO
 LA 4,64
 ST 4,PENDING
 B OK
* The startup consumer supplies two private 32-byte buffers.
POFF L 4,PENDING
 LTR 4,4
 BE TWO
 L 5,PARAM
 C 5,FIRSTBUF
 BE GETREPORT
 C 5,NEXTBUF
 BNE INVALID
GETREPORT LA 7,REPORTS+64
 SR 7,4
 MVC 0(32,5),0(7)
 LA 7,32
 SR 4,7
 ST 4,PENDING
 B OK
RELEASEB L 6,CLAIM
 LTR 6,6
 BE TWO
 L 4,20(6)
 LA 5,1
 SR 4,5
 ST 4,20(6)
 XC CLAIM(4),CLAIM
 B OK
QUERY MVC PARAM+4(4),20(6)
 MVC PARAM+8(4),52(6)
 MVC PARAM+12(4),84(6)
 MVC PARAM+16(1),56(6)
 B OK
STAGENEW CLC SYSNAMES(7),MANAGER
 BNE INVALID
 L 4,52(6)
 LTR 4,4
 BNE FIVE
 L 12,STAGED
 CLC 0(5,12),BCINAME
 BNE INVALID
 L 13,48(6)
 MVI 56(6),0
 LA 15,208
STAGECOPY MVC 0(256,13),0(12)
 LA 12,256(12)
 LA 13,256(13)
 BCT 15,STAGECOPY
 MVI 56(6),1
 B OK
PROMOTE CLC SYSNAMES(7),MANAGER
 BNE INVALID
 LA 4,64(6)
 C 4,CLAIM
 BNE THREE
 L 4,20(6)
 O 4,52(6)
 LTR 4,4
 BNE FIVE
 LA 4,1
 C 4,84(6)
 BNE FIVE
 CLI 56(6),1
 BNE TWO
* Exchange the two extents and retire the former standard file.
 L 4,16(6)
 MVC 16(4,6),48(6)
 ST 4,48(6)
 MVI 56(6),0
 B OK
PUBDIR DC F'233472'
STAGED DC F'1179648'
CLAIM DS F
MANAGER DC X'064D414E414752'
 ORG 6576
FIRSTBUF DC F'2035712'
NEXTBUF DC F'2035744'
CONSOLENO DS F
PENDING DS F
REPORTS DS 1024C
` + interrupts220.replace('ORG 5680', 'ORG 7680'), undefined, 8192);
// Local P2 channel request for the shared profile only. Enter after
// checking the fault address, with R12 still addressing COREBASE.
// A non-file fault continues at the normal synchronous frame allocator.
export const rduFault = assemble(` SDV 296,0
 BC 8,${q('RETRYPG') - q('COREBASE')}(12)
 BC 1,${q('IOFAIL') - q('COREBASE')}(12)
 BC 15,${q('INSTALL') - q('COREBASE')}(12)`);
