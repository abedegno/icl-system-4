import {readFileSync} from 'node:fs';
function replaceRange(s,start,end,body){
  const i=s.indexOf(start),j=s.indexOf(end,i+1);
  if(i<0||j<0) throw Error('Missing boundary '+start);
  return s.slice(0,i)+body+s.slice(j);
}
export function adapt(image) {
  const loader=image.files.find(([k])=>k==='SRC6');
  let s=replaceRange(loader[1],'%EXTERNALROUTINE CON475','%EXTERNALROUTINE DIS475',
    readFileSync('archive/pdp16/services.imp','ascii'));
  // This small trial BASEFILE has no room for the maintenance commands.
  s=replaceRange(s,'%ROUTINE COMBINE475','! Locate a resident symbol','');
  s=s.replace(/^ I=ENTER\(3,"(MODIFY|LINK|S#OUTFIL)".*\n/gm,'');
  const entries={'S#OUTFIL':'OUTFILEP','S#CLEARU':'CLEARP',EXIST:'EXISTP',RENAME:'RENP',
    'S#INT':'ROUND16',TESTINT:'TESTINTP',DESTROY:'DESTP',PROMPT:'PROMPTP',DATE:'DATEP',TIME:'TIMEP',MOVE:'MOVEP',FROMSTRI:'FROMP'};
  s=s.replace(' I=ENTER(3,"CPUTIME"',Object.entries(entries).map(([k,v])=>
    ' I=ENTER(3,"'+k+'",V,GP,VECTOR475("'+v+'",12))\n').join('')+' I=ENTER(3,"CPUTIME"');
  s=replaceRange(s,'%EXTERNALROUTINE DEF475','%ROUTINE OPENREAD',`! Virtual stream numbers used by the design suite.
%INTEGERFN PORT16(%INTEGER N)
 %RESULT=N-34 %IF 40<=N<=41
 %RESULT=N-66 %IF 74<=N<=77
 %RESULT=N
%END
%EXTERNALROUTINE DEF475(%STRING(63) D)
 %INTEGER A,B,N
 %STRING(63) K,F,T
 IOFAIL %UNLESS D->K.(",").F
 IOFAIL %UNLESS LENGTH(K)=4 %OR LENGTH(K)=8
 N=LENGTH(K)
 A=CHARNO(K,N-1)-48
 B=CHARNO(K,N)-48
 LENGTH(K)=N-2
 IOFAIL %UNLESS K="ST" %OR K="STREAM"
 IOFAIL %UNLESS 0<=A<=9 %AND 0<=B<=9
 N=PORT16(10*A+B)
 %IF F->T.("+.TT") %START
  F=T
  IOFAIL %UNLESS 1<=N<=15
  BYTEINTEGER(SLOT(N)+10)=1
 %FINISH
 ASSOCIATE(N,F)
%END
`);
  s=s.replace('  IOERROR(152) %UNLESS 0<=X<=15\n  L=X','  L=X\n  X=PORT16(X)\n  IOERROR(152) %UNLESS 0<=X<=15')
    .replace(' %INTEGER S\n IOFAIL %UNLESS 1<=N<=15\n S=SLOT(N)',' %INTEGER S\n N=PORT16(N)\n IOFAIL %UNLESS 1<=N<=15\n S=SLOT(N)')
    .replace(' IOFAIL %UNLESS 1<=N<=15 %AND 1<=L<=R',' N=PORT16(N)\n IOFAIL %UNLESS 1<=N<=15 %AND 1<=L<=R')
    .replace(' WAIT475("DATA:")',' WAIT475(STRING(SD+640))')
    .replace(' %RETURN %IF INTEGER(S+12)=1\n IOFAIL %UNLESS INTEGER(S+12)=3',` %IF INTEGER(S+12)=1 %AND BYTEINTEGER(S+10)=1 %AND %C
  INTEGER(S+16)>=INTEGER(S+20) %THEN INTEGER(S+12)=3
 %RETURN %IF INTEGER(S+12)=1
 IOFAIL %UNLESS INTEGER(S+12)=3`)
    .replace(' INTEGER(COM+60)=SD',' STRING(SD+640)="DATA:"\n INTEGER(COM+60)=SD')
    .replace("%OR '0'<=C<='9'", "%OR '0'<=C<='9' %OR C=35");
  loader[1]=s.replace('%EXTERNALROUTINE FAIL475',`! Same convention as tty77.imp NEAREST.
%EXTERNALINTEGERFN ROUND16(%LONGREAL X)
 %RESULT=FIX475(X-0.5) %IF X<0
 %RESULT=FIX475(X+0.5)
%END
%EXTERNALROUTINE FAIL475`).replace('! PSRM 1.1.2 and 9.1.1.',`%EXTERNALROUTINE ENDCMD
 FIN475(0)
 IOFAIL %IF INTEGER(SD+520)#0
 INIT475
%END
! PSRM 1.1.2 and 9.1.1.`);
  const cli=image.files.find(([k])=>k==='BCIS');
  cli[1]=cli[1].replace('  ID="LINK475" %IF VERB="LINK"\n','')
    .replace('%ROUTINE LOADCO\n','%ROUTINE LOADCO\n %EXTERNALROUTINESPEC ENDCMD\n')
    .replace(' UNLOAD(LOADNO)',' ENDCMD\n UNLOAD(LOADNO)');
}
