import {boot,source,command,save} from './archive/newcli/test-disc.mjs';
import {readFileSync} from 'node:fs';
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
    .replace('! INCLUDE TRAPS',()=>range('%SYSTEMROUTINE ITRAP(','%SYSTEMROUTINE DECODE('))
    .replace('! INCLUDE INSPECT',()=>range('%ROUTINE INSPECT\n','! Native branch',read('archive/newcli/monitor.imp'))
      .replace('TOP<220<<16','TOP<230<<16').replace('R=INTEGER(2458116)','R=MONFRAME'));
const s=boot(),u=await s.login('GUEST1');
command(u,'USERLIB(DEBUG)','USERLIB DEBUG\n');
source(u,'CORO',code.trimEnd().split('\n'));
command(u,'PERMITLIB(DEBUG,GUEST2,RS)');
command(u,'PARM(NODIAG)');
command(u,'IMP(CORO,COROO)','Compiled COROO\n');
source(u,'APPL',['%EXTERNALROUTINE OUTER','%INTEGER A','A=11',"%CONTROL X'FFFFFF3F'",'WRITE(A,1)',"%CONTROL X'FFFFFF1F'",'NEWLINE','%END','%ENDOFFILE']);
command(u,'PARM(MON)');
command(u,'IMP(APPL,APPLO)','Compiled APPLO\n');
command(u,'PARM');
const disc=save(s,u),m=boot(disc);
const a=await m.login('GUEST1'),b=await m.login('GUEST2');
for(const t of [a,b]){
  command(t,'USERLIB(PRIVATE)','USERLIB PRIVATE\n');
  command(t,'APPENDLIB(GUEST1.DEBUG)');
  command(t,'BREAKIN(6)',' 11\n');
  const stop=t.enter('BREAKIN(5)');
  assert.equal(stop.message,'BREAK 5\n');
  assert.equal(stop.prompt,'MON:');
  command(t,'WRITE(MON_A,3)','  11\n');
}
command(a,'MON_A=88');
command(b,'WRITE(MON_A,3)','  11\n');
command(b,'MON_A=-3');
command(a,'$RESUME',' 88\n');
command(b,'$RESUME','-3\n');
for(const t of [a,b])command(t,'BREAKIN(6)',' 11\n');
console.log('IMPIS ITRAP, IMPMON and UNTRAP passed with two independent private stacks');
