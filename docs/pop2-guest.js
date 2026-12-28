// Reconstructed service entries for POP2V11S. The command runs in the
// login activity, with the Director's FDP convention used by SKIMP.
import { fileRequests } from './skimp-fdp.js?v=1dd1cd9c756b';
import { impiRuntime } from './impi-runtime.js?v=9d04db4d5de9';
const counted = (s) => [s.length, ...new TextEncoder().encode(s)]
    .map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
export const popServices = `
* Validate OUTFILE("POPTEMP",-262144,262144,X'40000000',base,flag).
POPOUT CLC 64(8,11),WORKKEY
 BNE FAIL
 CLC 80(12,11),WORKARGS
 BNE FAIL
 MVC REQ+4(8),WORKKEY
 MVI REQ+3,162
 MVI REQ+27,64
 BAL 3,FDP
 MVI REQ+3,1
 MVI REQ+27,3
 BAL 3,FDP
 L 8,VIEW
 MVC 0(16,8),WORKHDR
 L 7,92(11)
 ST 8,0(7)
 L 7,96(11)
 MVC 0(4,7),STATUS
 B BACK
WORKKEY DC X'${counted('POPTEMP')}'
WORKARGS DC X'FFFC00000004000040000000'
WORKHDR DC X'00000010000000100004000000000000'
* The ECMI05 name is an alias for the login catalogue file.
POPDEF CLC 64(21,11),ST15
 BNE FAIL
* After the loader disconnects, reuse its read-shared window for text.
 LD 0,SETREQ
 LD 2,SETREQ+8
 LD 4,SETREQ+16
 LD 6,SETREQ+24
 SVC 254
 STD 2,ANSWER
 L 8,ANSWER+4
 LTR 8,8
 BNE FAIL
 L 8,SETADDR
 CLI 4(8),83
 BNE FAIL
 L 9,0(8)
 A 9,FOUR
 AR 9,8
 ST 9,SETEND
 LA 8,5(8)
 ST 8,SETPOS
 B BACK
ST15 DC X'${counted('ST15,ECMI05.POPSET11')}'
 DS 0D
SETREQ DC X'00A900000000000000000000${counted('POPSET11')}000000'
 DC X'0000000000510006'
ANSWER DS D
SETADDR DC F'5308416'
SETPOS DS F
SETEND DS F
* Only the terminal and the SETUP input file have connected streams.
POPIO LA 7,8
 CR 0,7
 BNE IOCP
 LTR 1,1
 BE SEL
 LA 7,15
 CR 1,7
 BNE FAIL
 B SEL
* Deliver one EM at end of stream. ITEMISE and GOON handle the reset.
POPGET L 8,SETPOS
 LTR 8,8
 BE FAIL
 C 8,SETEND
 BH FAIL
 LA 1,25
 BE POPADV
 SR 1,1
 IC 1,0(8)
POPADV LA 7,1
 CR 0,7
 BE POPINC
 LA 7,4
 CR 0,7
 BNE BACK
POPINC LA 8,1(8)
 ST 8,SETPOS
 B BACK
* Use the IMP compiler's AW with a characteristic of 78 to truncate.
* POP2 numeric input rounds via INT. PUT REAL uses INTPT and FRACPT.
POPINT LD 2,64(11)
 LTDR 2,2
 BL NEG
 AD 2,HALF
 B FIX
NEG SD 2,HALF
 B FIX
INTPT LD 2,64(11)
FIX AW 2,BIAS
 STD 2,WHOLE
 L 1,WHOLE+4
 CLI WHOLE,128
 BL BACK
 LCR 1,1
 B BACK
FRACPT LD 2,64(11)
 AW 2,BIAS
 STD 2,WHOLE
 LD 2,64(11)
 SD 2,WHOLE
 B BACK
 DS 0D
HALF DC X'4080000000000000'
BIAS DC X'4E00000000000000'
WHOLE DS 2F
NOINT SR 1,1
 B BACK
${fileRequests}
`;
export const popAgency = 393216 + impiRuntime.symbols.get('AGENCY');
