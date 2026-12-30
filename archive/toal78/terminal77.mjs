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
export function withTerminal(s,sim) {
  const a=s.indexOf('%EXTERNALROUTINE RIM475');
  const b=s.indexOf('%EXTERNALROUTINE CON475',a);
  if(a<0||b<a) throw Error('Missing console adapters');
  // An FF byte cannot begin an ASCII line. Advertise the wake-up
  // convention to the console so older disc images can be recognised.
  const input=s.slice(0,a).replace(' *SVC_253\n INTEGER(1320)=0',` INTEGER(1536)=-1
 *SVC_253
 %IF BYTEINTEGER(1536)=255 %START
  INTEGER(1048)=2
  INTEGER(1052)=128
  INTEGER(1056)=BYTEINTEGER(1537)<<16
  BYTEINTEGER(1037)=218
  *BAL_15,256
 %FINISH
 INTEGER(1320)=0`);
  if(input===s.slice(0,a)) throw Error('Missing WAIT475 return');
  if(!sim?.includes('%EXTERNALROUTINE SIM475')) throw Error('Missing SIM2 source');
  const imports=['INPUTMAR','OUTPUTMA','OBEYINT','PROMPT','TESTINT'].map((id,i)=>{
    const p=14418084+i*12;
    return ` I=ENTER(3,"${id}",INTEGER(${p}),INTEGER(${p+4}), %C\n  INTEGER(${p+8}))`;
  }).join('\n');
  const fetch=input.indexOf(' WAIT475("DATA:")\n L=0');
  const end=input.indexOf(' INTEGER(S+16)=P',fetch);
  if(fetch<0 || end<fetch) throw Error('Missing terminal fetch');
  const source=input.slice(0,fetch)+` %IF INTEGER(SD+616)=0 %THEN WAIT475("DATA:") %C
  %ELSE WAIT475(STRING(2459248))
 P=AREA475(INTEGER(INSEL))
 P=170<<16 %IF INTEGER(INSEL)=0
 CALLTTY(1,P)
 L=INTEGER(2459264)-1
 IOERROR(140) %IF L<0
 IOERROR(140) %IF L=4 %AND INTEGER(P)=X'2E454F46'
`+input.slice(end);
  return (source+`%EXTERNALROUTINE RIM475(%INTEGER N,%STRING(15) P)
 INTEGER(SD+616)=0
 CALLTTY(0,ADDR(P))
%END
${sim}`+s.slice(b)).replace(' I=ENTER(3,"S#SIM2"',imports+'\n I=ENTER(3,"S#SIM2"').replace('%ROUTINE FETCH475',`%ROUTINE CALLTTY(%INTEGER OP,X)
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
%ROUTINE FETCH475`).replace('  X=X&127 %IF EP=3',`  X=X&127 %IF EP=3
  %IF INTEGER(OUTSEL)=0 %START
   CALLTTY(2,X)
   %RESULT=0
  %FINISH`);
}
