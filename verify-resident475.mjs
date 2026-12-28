import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { baseGLA, commandRegisters, SharedProgram } from './docs/shared-program.js';
import { residentTerminal, examples } from './docs/shared-run.js';
import { timePage } from './docs/core.js';

const {bci}=JSON.parse(readFileSync('docs/shared475.json'));
const site=new SharedProgram(16);
const users=examples.map(({name,source},i)=>
  residentTerminal(site,bci,'GUEST'+(i+1),[[name,'S'+source+'\n']]));
const [a,b]=users;
const login=async t=>{
  await t.line(t.user);
  assert.match(await t.line('DEMO'),/PROCESS STARTED/);
};
for(const t of users) await login(t);
assert.equal(site.readersOf('BASEFILE'),2);
const original=site.basefile.segments[0].slice();
const records=users.map(t=>t.director.process.record);
const count=site.jobs.length;
const table=new DataView(site.cpu.memory.buffer);
const seen=new Set();
let overlap=false;
for(const t of users) {
  t.director.process.trace=pc=>{
    if(pc===230*65536) {
      const pte=table.getUint32(timePage(pc>>>12));
      assert.equal((pte&4095)<<12,site.basefile.frame(0));
      assert.equal(site.cpu.regs[13],baseGLA+8192);
      seen.add(t.user);
    }
    if(pc===44*65536+16 && site.readersOf('#IMP918')===2) overlap=true;
  };
}
const pair=async (x,y)=>Promise.all([a.line(x),b.line(y)]);
const replies=await pair('IMP(SUM,OBJ)','IMP(LETTERS,OBJ)');
assert.ok(replies.every(s=>s.includes('COMPILED SUCCESSFULLY')));
assert.equal(seen.size,2);
assert.ok(overlap);
assert.deepEqual(await pair('RUN(OBJ)','RUN(OBJ)'),[' 55','ABCDEF']);
assert.deepEqual(users.map(t=>t.director.process.record),records);
const editors=new Map();
for(const t of users) t.director.process.trace=pc=>{
  if(pc>>>12===15*16) {
    const frame=(table.getUint32(timePage(pc>>>12))&4095)<<12;
    assert.equal(frame,site.basefile.frame(65536));
    editors.set(t.user,frame);
  }
};
await pair('E(SUM)','E(LETTERS)');
assert.ok(users.every(t=>t.phase==='ecce'));
assert.deepEqual(await pair('%C','%C'),['SUM saved','LETTERS saved']);
assert.equal(editors.size,2);
assert.equal(new Set(editors.values()).size,1);
for(const t of users) t.director.process.trace=undefined;
assert.equal(site.jobs.length,count);
assert.equal(site.basefile.writes,0);
assert.deepEqual(site.basefile.segments[0],original);
console.log('Both terminals reached the same BASEFILE frame',site.basefile.frame(0).toString(16),'and shared IMP. ECCE sessions saved independently.');

function com(t) {
  const bytes=Buffer.alloc(616);
  site.transfer(t.director.process,commandRegisters,bytes);
  return n=>bytes.readUInt32BE(n*4);
}
for(const [i,t] of users.entries()) {
  t.director.saveSource('REG',`%BEGIN
%SYSTEMINTEGERMAPSPEC COMREG(%INTEGER N)
COMREG(25)=${71+i}
PRINTSYMBOL(COMREG(25))
WRITE(COMREG(0),1)
WRITE(COMREG(23),1)
%ENDOFPROGRAM
`);
}
await pair('IMP REG,REGOBJ','IMP REG,REGOBJ');
assert.deepEqual(await pair('RUN REGOBJ','RUN REGOBJ'),['G 204 1','H 204 1']);
assert.deepEqual(users.map(t=>com(t)(25)),[71,72]);
assert.deepEqual(users.map(t=>com(t)(29)),[commandRegisters,commandRegisters]);
for(const [i,t] of users.entries()) {
  t.director.saveSource('DATA',`%EXTERNALINTEGER VALUE=${41+i}
%EXTERNALROUTINE INC
VALUE=VALUE+1
%END
%ENDOFFILE
`);
  t.director.saveSource('READVAL','%BEGIN\n%EXTRINSICINTEGER VALUE\nWRITE(VALUE,1)\n%ENDOFPROGRAM\n');
}
for(const command of ['IMP DATA,DATAO','IMP READVAL,READO'])
  assert.ok((await pair(command,command)).every(s=>s.includes('COMPILED SUCCESSFULLY')));
assert.deepEqual(await pair('RUN READO','RUN READO'),[' 41',' 42']);
for(const [line,weight,message] of [
  ['N=10//N',104,'Integer divide fault'],
  ['N=INTEGER(8523776)',92,'Invalid address'],
  ['%CYCLE N=1,1,500000\n%REPEAT',128,'Operator interrupt']
]) {
  a.director.saveSource('TRAP','%BEGIN\n%INTEGER N\nN=0\n'+line+'\nWRITE(N,1)\n%ENDOFPROGRAM\n');
  assert.match(await a.line('IMP TRAP,FAULT'),/COMPILED SUCCESSFULLY/);
  const task=pair('RUN FAULT','RUN OBJ');
  if(weight===128) {
    for(let i=0;!site.interrupt(a.director.process);i++) {
      assert.ok(i<500);
      await new Promise(resolve=>setTimeout(resolve,0));
    }
  }
  assert.deepEqual(await task,[message,'ABCDEF']);
  assert.equal(com(a)(128),weight);
  assert.equal(com(b)(128),0);
  assert.equal(com(a)(36),0);
  assert.equal(await a.line('RUN OBJ'),' 55');
}
a.director.saveSource('HALT','%EXTERNALROUTINE HALT(%STRING(63) S)\nPRINTSYMBOL(65)\n%STOP\n%END\n%ENDOFFILE\n');
await a.line('IMP HALT,HALTO');
assert.equal(await a.line('RR(HALT)'),'A');
assert.equal(com(a)(36),0);
assert.equal(site.jobs.length,count);
assert.deepEqual(users.map(t=>t.director.process.record),records);
console.log('Private COMREG, Director 218 fault returns and operator interrupt passed.');

for(const line of ['NEW ARRAY','%BEGIN','%INTEGER N','N=40000','%INTEGERARRAY A(1:N)',
  'A(N)=65','PRINTSYMBOL(A(N))','%ENDOFPROGRAM','.END','IMP ARRAY,LARGE']) await a.line(line);
assert.equal(await a.line('RUN LARGE'),'Array allocation failed');
assert.equal(await a.line('RUN OBJ'),' 55');
for(const value of [1,9,23]) await assert.rejects(a.line('OPTION(STACK='+value+')'),/Invalid arguments/);
await a.line('OPTION(STACK=4)');
assert.equal(await a.line('OPTION(?)'),'STACK=2');
const saved=a.snapshot();
await a.line('LOGOFF');
assert.equal(site.readersOf('BASEFILE'),1);
assert.equal(a.snapshot(),saved);
await login(a);
assert.equal(await a.line('OPTION(?)'),'STACK=4');
assert.equal(await a.line('RUN LARGE'),'A');
assert.equal(await b.line('OPTION(?)'),'STACK=2');
assert.equal(await b.line('RUN OBJ'),'ABCDEF');
assert.equal(site.readersOf('BASEFILE'),2);
assert.equal(site.basefile.writes,0);
const cold=new SharedProgram(16);
const restored=residentTerminal(cold,bci,'GUEST1',JSON.parse(saved).slice(0,-1));
await login(restored);
assert.equal(await restored.line('RUN LARGE'),'A');
assert.equal(await restored.line('OPTION(?)'),'STACK=4');
assert.ok(!JSON.parse(saved).some(([name])=>name.startsWith('SS#')));
console.log('Stack limit, P13 return, deferred OPTION, private catalogue and cold login passed.');

const single=residentTerminal(cold,bci,'GUEST2',JSON.parse(readFileSync('docs/load475.json')).slice(0,-1));
await login(single);
const initial=cold.jobs.length;
await single.line('USERLIB(MINE)');
await single.line('IMP GREET,GOBJ');
await single.line('IMP TEST,TOBJ');
assert.equal(await single.line('RR(SAY)'),'HELLO');
assert.equal(await single.line('R(TOBJ)'),'BEFORE HELLOHELLO');
assert.equal(cold.jobs.length,initial);
await single.line('USERLIB(EMPTY)');
assert.equal(await single.line('RR(SAY)'),'Cannot load SAY');
await single.line('APPENDLIB(MINE)');
assert.equal(await single.line('RR(SAY)'),'HELLO');
await single.line('LOGOFF');
await login(single);
await single.line('USERLIB(EMPTY)');
assert.equal(await single.line('RR(SAY)'),'HELLO');
console.log('Single terminal example compiled, resolved and ran without child jobs.');
