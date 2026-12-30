import {distribution} from '../newcli/build-share.mjs';
import {adapt} from '../layout/adapt.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
const image=await distribution(image=>{
 adapt(image);
 // Use the already connected SS#STK for commands loaded by LOADCO.
 // The small BCIS bootstrap frame below the protected Director cannot
 // accommodate DCAPA's three final 2048-element arrays.
 const cli=image.files.find(([k])=>k==='BCIS');
 cli[1]=cli[1].replace(' %INTEGER SP\n INTERP=1\n *ST_11,SP',` %INTEGER SP,OLD
 INTERP=1
 *ST_11,OLD
 SP=OLD
 SP=(144<<16)+8192 %IF C>=180<<16`)
   .replace(' STRING(SP+64)=PARM\n *STM_4,14,16(11)',' STRING(SP+64)=PARM\n *L_11,SP\n *STM_4,14,16(11)')
   .replace(' *L_14,C\n *BALR_15,14\n%END',' *L_14,C\n *BALR_15,14\n *L_11,OLD\n%END');
 if(!cli[1].includes('*L_11,OLD'))throw Error('Missing INVOKE frame');
 const loader=image.files.find(([k])=>k==='SRC6');
 const show=readFileSync('examples/desk-services.imp','ascii').toUpperCase().split('%EXTERNALROUTINE SHOW')[1].split('%ENDOFFILE')[0].replaceAll('CUTNUM','FIX475')
   .replace('I,N,J,DIV','I,N,J,DIV,V')
   .replace(' SPACES(WIDTH-1) %IF WIDTH>1', ` %WHILE WIDTH>1 %CYCLE
  V=IOC475(3,32)
  WIDTH=WIDTH-1
 %REPEAT`)
   .replaceAll('PRINTSYMBOL(','V=IOC475(3,').replace('%ELSE SPACE','%ELSE V=IOC475(3,32)');
 loader[1]=loader[1]
 .replace('%OWNSTRING(15) PENDING','%OWNSTRING(15)%ARRAY PENDING(0:2)')
 .replace(' %INTEGER I\n FLAG=1\n %RETURN %UNLESS 1<=LENGTH(S)<=8 %AND N=65536 %AND M=N',` %INTEGER I,J
 FLAG=1
 %RETURN %UNLESS 1<=LENGTH(S)<=8 %AND 16<=N<=65536 %AND M=N
 %CYCLE J=0,1,2
  %EXIT %IF PENDING(J)=""
  %RETURN %IF J=2
 %REPEAT`)
 .replace(' PENDING=S\n CONAD=WRITESEG',' PENDING(J)=S\n CONAD=WRITESEG+(J<<16)')
 .replace(' %CYCLE I=0,4,60\n  INTEGER(CONAD+I)=0\n %REPEAT',' %CYCLE I=0,4,N-4\n  INTEGER(CONAD+I)=0\n %REPEAT\n INTEGER(CONAD)=16\n INTEGER(CONAD+4)=16')
 .replace(' FLAG=0\n %RETURN %UNLESS PENDING=S',` %INTEGER J
 FLAG=0
 %CYCLE J=0,1,2
  %EXIT %IF PENDING(J)=S
  %RETURN %IF J=2
 %REPEAT`)
 .replace('TRANSFER475(WRITESEG,','TRANSFER475(WRITESEG+(J<<16),')
 .replace('PENDING="" %IF FLAG=0','PENDING(J)="" %IF FLAG=0')
 .replace('  %IF PENDING#"" %START\n   CLEARP(PENDING,I)\n   INTEGER(SD+520)=1 %IF I#0\n  %FINISH',`  %CYCLE S=0,1,2
   %IF PENDING(S)#"" %START
    CLEARP(PENDING(S),I)
    INTEGER(SD+520)=1 %IF I#0
   %FINISH
  %REPEAT`)
 .replace('   ->BAD %IF K=12 %AND LOADENTRY',`   %IF K=12 %AND STRING(P+12)="I#SQRT" %THEN STRING(P+12)="ISQRT"
   ->BAD %IF K=12 %AND LOADENTRY`)
 // The trial catalogue has single-segment files. Split long printer
 // listings at a newline and allocate a continuation with suffix 2.
 .replace('  INTEGER(3400)=P+1\n %FINISH %ELSE %START\n  IOERROR(148)',`  INTEGER(3400)=P+1
  %IF X=10 %AND INTEGER(OUTSEL)>0 %AND INTEGER(3404)-P<4096 %START
   L=INTEGER(OUTSEL)
   S=SLOT(L)
   %IF INTEGER(S+12)=2 %AND LENGTH(STRING(S))<8 %START
    INTEGER(S+16)=P+1
    IOFAIL %IF FLUSH475(L)#0
    STRING(S)=STRING(S)."2"
    INTEGER(3400)=AREA475(L)
    INTEGER(S+16)=INTEGER(3400)
   %FINISH
  %FINISH
 %FINISH %ELSE %START
  IOERROR(148)`)
 .replace(' ASSOCIATE(N,F)',' %IF F->T.(",").K %THEN F=T\n ASSOCIATE(N,F)')
 .replace(/%EXTERNALINTEGERFN EXISTP[\s\S]*?(?=%EXTERNALROUTINE DIS475)/,'')
 .replace(/%EXTERNALROUTINE NUM475[\s\S]*?\n%END\n/,'')
 .replace(/%EXTERNALINTEGERFN STATUS16[\s\S]*?(?=%ROUTINE OPENREAD)/,'')
 .replace(/^ I=ENTER\(3,"(EXIST|RENAME|TESTINT|DESTROY|PROMPT|DATE|TIME|MOVE|FROMSTRI|S#READ|SSFAIL|SETSTREA)".*\n/gm,'')
 .replace('%EXTERNALINTEGERFN ROUND16','%EXTERNALROUTINE SHOW'+show+'%EXTERNALINTEGERFN ROUND16')
 .replace(' I=ENTER(3,"S#INT",',' I=ENTER(3,"S#PRINT",V,GP,VECTOR475("SHOW",12))\n I=ENTER(3,"S#INT",');
 writeFileSync('build/toal78/dcap/loader2',loader[1]);
});
writeFileSync('build/toal78/dcap/image.json',JSON.stringify(image));
