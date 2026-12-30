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
export function withTerminal(s,sim,run) {
  const r=s.indexOf('%EXTERNALROUTINE RUN475');
  const login=s.indexOf('%EXTERNALROUTINE LOGIN475',r);
  if(r<0 || login<0 || !run) throw Error('Missing foreground runner');
  s=s.slice(0,r)+run+s.slice(login);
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
  // No command-line stream list is passed to the internal pack/link
  // jobs. Only the 1977 IOS R owns ordinary foreground streams.
  function omit(code,from,to,replacement='') {
    const i=code.indexOf(from),j=code.indexOf(to,i+from.length);
    if(i<0 || j<0) throw Error('Missing SRC6 boundary '+from);
    return code.slice(0,i)+replacement+code.slice(j);
  }
  let source=omit(input,'! The later IO listing','%EXTERNALROUTINE DEF475');
  source=omit(source,'! A P1 terminal wait','%ROUTINE OUT475');
  source=omit(source,'! One reconstructed record','%EXTERNALINTEGERFN IOC475');
  source=omit(source,' %IF INTEGER(SD+544)#0','  IOERROR(152) %IF X>1 %AND');
  source=omit(source,' %IF EP=1 %OR EP=2 %START\n  S=SLOT',' P=INTEGER(3400)');
  // JIOCP has already applied margins to every output record.
  source=omit(source,' Q=W+5\n LEFT=INTEGER(S+24)',' BYTEINTEGER(W+4)=83',
    ' Q=INTEGER(S+16)-P\n TRANSFER475(P,W+5,Q)\n INTEGER(W)=Q+1\n');
  source=source.replace('FULL: F=FCALL(S,170,0)\n','')
    .replace('S,P,Q,W,C,RIGHT,LEFT,COL,F','S,P,Q,W,F')
    .replace(',LINEBUF=11075584','');
  const tail=omit(s.slice(b),'%ROUTINE STREAMS(', '%STRINGFN FAULTMESSAGE')
    .replace(' STREAMS(STR)\n SELECT INPUT(1); SELECT OUTPUT(1)\n','')
    .replace(' CLOSE\n UNLOAD(LOADNO)',' UNLOAD(LOADNO)')
    .replace(' I=ENTER(3,"S#READ",V,GP,VECTOR475("NUM475",12))\n','');
  return (source+`%EXTERNALROUTINE RIM475(%INTEGER N,%STRING(15) P)
 %CONSTINTEGER LINK=14418184
 INTEGER(SD+596)=0
 ! BCIS calls RIM with DATA: immediately before dispatch (line 272).
 ! Restore the private IOCP before either E or R gains control.
 %IF P="DATA:" %START
  TRANSFER475(INTEGER(LINK+44),INTEGER(LINK+4),INTEGER(LINK+48))
  TRANSFER475(FIND(3,"S#SIM2")+4,INTEGER(LINK+36),12)
  TRANSFER475(FIND(3,"S#SIGNAL")+4,INTEGER(LINK+40),12)
 %FINISH
 INTEGER(SD+616)=0
 CALLTTY(0,ADDR(P))
%END
${sim}`+tail).replace(' I=ENTER(3,"S#SIM2"',imports+'\n I=ENTER(3,"S#SIM2"').replace('%ROUTINE OUT475',`%ROUTINE CALLTTY(%INTEGER OP,X)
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
%ROUTINE OUT475`).replace('  X=X&127 %IF EP=3',`  X=X&127 %IF EP=3
  %IF INTEGER(OUTSEL)=0 %START
   CALLTTY(2,X)
   %RESULT=0
  %FINISH`);
}
