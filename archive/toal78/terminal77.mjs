// CS1PACKS 25 May 1977 supplies the call records. The ports at 1536
// and 3400, prompt storage and instruction sequence are local.
export const terminalServices=`
PROMPT CLI 1052,15
 BH FAIL
 L 3,PR
 MVC 0(16,3),1052
 B OK
TTYIN L 3,1052
 BAL 14,TTYBUF
 LA 4,1536
 LA 5,128
 SR 6,6
TAKE MVC 0(1,3),0(4)
 LA 6,1(6)
 CLI 0(4),10
 BE TAKEN
 CLI 0(4),25
 BE TAKEN
 CLI 0(4),3
 BE TAKEN
 LA 3,1(3)
 LA 4,1(4)
 BCT 5,TAKE
TAKEN ST 6,1052
 B OK
TTYOUT L 3,1052
 BAL 14,TTYBUF
 L 5,1056
 LTR 5,5
 BC 12,FAIL
 LA 6,128
 CR 5,6
 BH FAIL
 L 4,3400
 LR 6,4
 AR 6,5
 C 6,3404
 BH FAIL
 BCTR 5,0
 EX 5,EMIT
 ST 6,3400
 B OK
EMIT MVC 0(1,4),0(3)
* Only accept records in the user stack or private library data.
* Clear the IMP descriptor byte before checking the 24-bit address.
TTYBUF LA 3,0(3)
 C 3,STACK
 BL FAIL
 C 3,TTYEND
 BCR 12,14
 C 3,LIBDATA
 BL FAIL
 C 3,LIBEND
 BH FAIL
 BR 14
TTYEND DC F'65408'
LIBDATA DC F'14548992'
LIBEND DC F'14614400'
PR DC F'2459248'
`;

// BCIS retains its RIM and SIM2 calls. Link the local implementations
// to the prelinked library via an ordinary three-word call vector.
export function withTerminal(s) {
  const a=s.indexOf('%EXTERNALROUTINE RIM475');
  const b=s.indexOf('%EXTERNALROUTINE CON475',a);
  if(a<0||b<a) throw Error('Missing console adapters');
  return (s.slice(0,a)+`%EXTERNALROUTINE RIM475(%INTEGER N,%STRING(15) P)
 CALLTTY(0,ADDR(P))
%END
%EXTERNALROUTINE SIM475(%INTEGER EP,DEST,MODE,%INTEGERNAME FLAG)
 IOFAIL %UNLESS EP=0 %AND MODE=1
 WAIT475(STRING(PR))
 CALLTTY(1,DEST)
 FLAG=INTEGER(PR+16)
%END
`+s.slice(b)).replace('%EXTERNALINTEGERFN IOC475',`%ROUTINE CALLTTY(%INTEGER OP,X)
 %INTEGER SP,V
 V=14418048
 *ST_11,SP
 INTEGER(SP+64)=OP
 INTEGER(SP+68)=X
 *STM_4,14,16(11)
 *L_1,V
 *LM_12,14,0(1)
 *BALR_15,14
%END
%EXTERNALINTEGERFN IOC475`).replace('  X=X&127 %IF EP=3',`  X=X&127 %IF EP=3
  %IF EP=3 %AND INTEGER(OUTSEL)=0 %START
   CALLTTY(2,X)
   %RESULT=0
  %FINISH`);
}
