import {adapt as design} from '../pdp16/adapt.mjs';

export function adapt(image){
  design(image);
  const loader=image.files.find(([k])=>k==='SRC6');
  // Formatted READ and READSYMBOL must consume the same buffered line.
  loader[1]=loader[1]
    // The local P30 stub in src/load475-port.uc writes exclusively to
    // ROOT+24. Address the selected stream cursor and limit instead.
    .replace("X'00258018'", "X'00000D48'")
    .replace("X'506A07A3'", "X'600407A3'")
    .replace(/%EXTERNALROUTINE NUM475[\s\S]*?\n%END\n/,'')
    .replace('%ROUTINE ANNOUNCE',`%EXTERNALROUTINE NUM475(%INTEGER DEST)
 %INTEGER C,V,NEG
 IOFAIL %UNLESS DEST>>24=1
 C=IOC475(1,0) %UNTIL C>32
 NEG=1
 NEG=-1 %IF C='-'
 C=IOC475(1,0) %IF C='-' %OR C='+'
 IOFAIL %UNLESS '0'<=C<='9'
 V=0
 %CYCLE
  V=V*10+C-48
  C=IOC475(2,0)
  %EXIT %UNLESS '0'<=C<='9'
  C=IOC475(1,0)
 %REPEAT
 INTEGER(DEST&X'FFFFFF')=NEG*V
%END
%ROUTINE ANNOUNCE`)
    .replace('  %CYCLE I=1,1,15\n   S=SLOT(I)',`  %IF PENDING#"" %START
   CLEARP(PENDING,I)
   INTEGER(SD+520)=1 %IF I#0
  %FINISH
  %CYCLE I=1,1,15
   S=SLOT(I)`)
    .replace('74<=N<=77','74<=N<=79')
    .replace(' I=ENTER(3,"SSFAIL",V,GP,VECTOR475("FAIL475",12))',` I=ENTER(3,"SSFAIL",V,GP,VECTOR475("STATUS16",12))
 I=ENTER(3,"SETSTREA",V,GP,VECTOR475("SETSTR16",12))`)
    .replace('%ROUTINE OPENREAD',`! DEFINE fails by leaving the environment in this trial.
%EXTERNALINTEGERFN STATUS16
 %RESULT=INTEGER(SD+520)
%END
! Reconstructed from the single call in REDUCES and its selectors.
%EXTERNALROUTINE SETSTR16(%STRING(63) LIST)
 %STRING(63) A,B,C
 IOFAIL %UNLESS LIST->A.(",").B.(",").C
 DEF475("STREAM01,".A)
 DEF475("STREAM02,".B)
 DEF475("STREAM03,".C)
%END
%ROUTINE OPENREAD`)
    .replace('  %IF C=10 %OR C=12 %THEN COL=0','  %IF C=10 %OR C=12 %OR C=13 %THEN COL=0');
}
