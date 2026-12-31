import {DiscMachine} from './archive/toal78/disc.mjs';
import {stage} from './archive/newcli/stage.mjs';
import {source,command} from './archive/newcli/test-disc.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const read=p=>readFileSync(p,'latin1');
const imp=read('archive/impis.txt');
const range=(a,b,s=imp)=>{
  const i=s.indexOf(a),j=s.indexOf(b,i+1);
  assert.ok(i>=0 && j>i,a);
  return s.slice(i,j);
};
const code=range('%TRUSTEDPROGRAM\n%EXTERNALINTEGER MON REP','%EXTRINSICINTEGER MONFRAME')+
  range('%OWNSHORTINTEGER TRAP BLOCK','%EXTERNALROUTINE EXTINIT')+
  read('archive/newcli/coroutine.imp')
    .replace('! INCLUDE INSPECT',()=>read('archive/newcli/line-trap.imp')+'! INCLUDE INSPECT')
    .replace(/ %INTEGER I,N[\s\S]*? ITRAP\(0,N\)/,` %EXTERNALROUTINESPEC WAIT475(%STRING(15) PROMPT)
 %STRING(63) T
 %INTEGER I
 MON LOCK=0
 %IF S="" %START
  WAIT475("MON:")
  I=1536
  %WHILE BYTEINTEGER(I)#10 %CYCLE
   %RETURN %IF LENGTH(S)=63
   S=S.TOSTRING(BYTEINTEGER(I))
   I=I+1
  %REPEAT
  %RETURN %UNLESS S->("$TRAP ").T
  S=T
 %FINISH
 %RETURN %IF SETLINE(S)=0`)
    .replace('! INCLUDE TRAPS',()=>range('%SYSTEMROUTINE ITRAP(','%SYSTEMROUTINE DECODE('))
    .replace('! INCLUDE INSPECT',()=>range('%ROUTINE INSPECT\n','! Native branch',read('archive/newcli/monitor.imp'))
      .replace('TOP<220<<16','TOP<230<<16').replace('R=INTEGER(2458116)',`%SYSTEMROUTINESPEC PDIAG(%INTEGER A,B,C)
 %INTEGER LEVEL,LOC,CALLER,OLDLOC
 %INTEGERARRAY HOLD,INFO,GLOBAL(1:8)
 LEVEL=0
 R=MONFRAME
 G=MONINFO
 LOC=INTEGER(MONINFO+20)
FRAME:`)
      .replace('G=INTEGER(R+52)','')
      .replace('SHORTINTEGER(G+20)','LOC>>16')
      .replace(' W=1',` %IF T->("'").T.("'") %THEN W=3 %AND ->FIND
 W=1`)
      .replace(' W=0',` %IF S->("PRINTSTRING(MON_").ID.(")") %THEN W=2 %AND ->FIND
 W=0`)
      .replace(' ! Only a direct',()=>read('archive/newcli/frame-string.imp')+' ! Only a direct')
      .replace(' W=0',()=>read('archive/newcli/frame-control.imp')+' W=0'));

const external=process.argv.includes('--external');
const cold=d=>new DiscMachine(d,{wide:true,libraries:true});
const s=cold(readFileSync('build/late-sysgen/pair.disc')),u=await s.login('GUEST2');
source(u,'CORO',['! FRAME TEST']);
if(external){
 source(u,'APPL',['%EXTERNALROUTINE OUTER','%INTEGER A','%EXTERNALROUTINESPEC INNER','A=11','INNER','WRITE(A,1)','NEWLINE','%END','%ENDOFFILE']);
 source(u,'SUBR',['! separately compiled','! called from OUTER','%EXTERNALROUTINE INNER','%STRING(12) B',"B='BLUE'","%CONTROL X'FFFFFF3F'",'PRINTSTRING(B)',"%CONTROL X'FFFFFF1F'",'%END','%ENDOFFILE']);
}else source(u,'APPL',read('examples/imp8-frames.imp').trimEnd().split('\n'));
function finish(m,t){
 command(t,'QUIT');
 m.close('GUEST2');
 return Buffer.from(m.image());
}
const raw=finish(s,u);
stage(raw,'CORO',()=>code,1);
const m=cold(raw),owner=await m.login('GUEST2');
command(owner,'USERLIB(DEBUG)','USERLIB DEBUG\n');
command(owner,'PERMITLIB(DEBUG,GUEST1,RS)');
command(owner,'PARM(NODIAG)');
command(owner,'IMP(CORO,COROO)','Compiled COROO\n');
command(owner,'PARM(MON)');
if(external)command(owner,'IMP(SUBR,SUBRO)','Compiled SUBRO\n');
command(owner,'IMP(APPL,APPLO)','Compiled APPLO\n');
command(owner,'PARM');
command(owner,'USERLIB(SS#LIB)','USERLIB \n');
const result=finish(m,owner),machine=cold(result);
const a=await machine.login('GUEST1'),b=await machine.login('GUEST2');
for(const t of [a,b]){
 command(t,'USERLIB(LOCAL)','USERLIB LOCAL\n');
 command(t,'APPENDLIB(GUEST2.DEBUG)');
 assert.equal(t.enter('BREAKIN').prompt,'MON:');
 command(t,'$TRAP 7, 1','BLUE 11\n');
 assert.equal(t.enter('BREAKIN').prompt,'MON:');
 command(t,'$TRAP 7, 3','BREAK 7\n');
 command(t,'PRINTSTRING(MON_B)','BLUE');
 command(t,'$MONITOR',/INNER[\s\S]*OUTER/);
 command(t,'$UP');
 command(t,'WRITE(MON_A,3)','  11\n');
}
command(a,'MON_A=88');
command(b,'WRITE(MON_A,3)','  11\n');
command(a,'$DOWN');
command(a,"MON_B='GREEN'",'Unavailable\n');
command(a,"MON_B='RED'");
command(a,'$MONITOR',/INNER[\s\S]*B = 'RED'[\s\S]*OUTER[\s\S]*A = 88/);
command(a,'$RESUME','RED 88\n');
command(b,'$RESUME','BLUE 11\n');
if(!external)writeFileSync('build/late-sysgen/public.disc',result);
console.log('Independent IMPMON stacks, PDIAG, bounded string update and resume passed');
