// Two March interpreters, two private II#CODE files, one P2 run queue.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {SharedProgram,commandRegisters} from './docs/shared-program.js';
import {residentTerminal} from './docs/shared-run.js';
const {bci}=JSON.parse(readFileSync('docs/shared475.json'));
const site=new SharedProgram(16);
const users=['GUEST1','GUEST2'].map(name=>residentTerminal(site,bci,name));
const [a,b]=users;
const records=users.map(t=>t.director.process.record);
const jobs=site.jobs.length;
const pair=(x,y=x)=>Promise.all([a.line(x),b.line(y)]);
await pair('GUEST1','GUEST2');
await pair('DEMO');
for(const banner of await pair('IMPI')) assert.match(banner,/version 8\.5/);
for(const t of users) {
  assert.equal(t.last.activityOwner,t.director.process);
  assert.equal(t.last.memory,t.director.process.memory);
  assert.equal(t.last.record,t.director.process.record);
  assert.ok(t.last.faults>0);
}
await pair('%INTEGER N');
await pair('N=0','N=17');
assert.deepEqual(await pair('N=1//N','WRITE(N,1)'),['MDIAG unavailable\n',' 17']);
assert.match(await a.line('$CANCEL'),/CANCEL/);
assert.match(await a.line('$RESTART'),/version 8\.5/);
assert.match(await a.line('%ENDOFPROGRAM'),/#CLOSE#/);
assert.equal(await b.line('WRITE(N+1,1)'),' 18');
console.log('Separate IMPI globals survived a processor fault and restart in the other login.');

// Follow the recovery sequence in March SINT, lines 1216–1221.
const program=`%BEGIN
%SYSTEMROUTINESPEC SIGNAL(%INTEGER EP,P,X,%INTEGERNAME F)
%EXTERNALROUTINESPEC DEFINE(%STRING(63) S)
%SYSTEMINTEGERFNSPEC IOCP(%INTEGER EP,X)
%INTEGERARRAY SAVE(0:11)
%INTEGER A,F,N,W,X
A=ADDR(SAVE(0))
*L_1,A
*LA_15,<TRAP>
*STM_4,15,0(1)
SIGNAL(0,A,0,F)
DEFINE("STREAM02,.TT")
SELECT INPUT(2)
READ(N)
%IF N=1 %THEN SIGNAL(2,240,12,F)
%IF N=2 %THEN SIGNAL(3,104,1,F)
%IF N=3 %THEN SELECT INPUT(8)
%IF N=4 %THEN SIGNAL(5,A,0,F)
%IF N=5 %THEN SIGNAL(2,244,0,F)
%IF N=6 %START
 %CYCLE X=1,1,7
  SIGNAL(0,A,0,F)
 %REPEAT
 WRITE(F,1)
 SIGNAL(6,ADDR(W),0,F)
 WRITE(W,1)
 SIGNAL(1,1,0,F)
 ->EXIT
%FINISH
%IF N=8 %START
 DEFINE("STREAM03,SUBIN")
 SELECT INPUT(3)
 READ SYMBOL(N)
%FINISH
%IF N=9 %THEN N=IOCP(22,0)
WRITE(42//N,1)
->EXIT
TRAP: *ST_2,W
*ST_3,X
SIGNAL(4,0,0,F) %IF W=244
WRITE(W,1)
WRITE(X,1)
EXIT: PRINT SYMBOL('!')
%ENDOFPROGRAM
`;
a.director.write('SUBIN','SA\x1A\n');
a.director.saveSource('TRAP',program);
const [reply,other]=await pair('IMP TRAP,OBJ','WRITE(2*N,1)');
assert.match(reply,/COMPILED SUCCESSFULLY/);
assert.equal(other,' 34');
for(const [input,out] of [
  ['0',' 104 0!'],['1',' 240 12!'],['2','Integer divide fault'],
  ['3',' 152 0!'],['4',' 0 0!'],['5','Program fault'],['6',' 1 8!'],
  ['.EOF',' 140 0!'],['7',' 6!'],['8',' 144 0!'],['9',' 148 0!']
]){
  assert.equal(await a.line('RUN OBJ'),'');
  assert.equal(a.phase,'data');
  assert.equal(a.prompt,'DATA:');
  assert.equal(await a.line(input),out,input);
  assert.equal(a.phase,'command');
  const dump=new Uint8Array(104);
  site.transfer(a.director.process,commandRegisters+512,dump);
  if(input==='0') {
    assert.equal(new DataView(dump.buffer).getUint32(0),104);
    assert.ok(dump.slice(4,8).some(Boolean));
    assert.ok(dump.slice(8,72).some(Boolean));
  }
}
assert.deepEqual(await pair('IMPI','WRITE(N,1)').then(([banner,n])=>[/version 8\.5/.test(banner),n]),[true,' 17']);
await pair('%ENDOFPROGRAM');
assert.equal(await a.line('RUN OBJ'),'');
assert.equal(await a.line('2'),'Integer divide fault');
assert.match(await a.line('IMPI(/DECLS)'),/version 8\.5/);
let output='';
for(const line of readFileSync('examples/imp8-sendto.in','ascii').trimEnd().split('\n'))
  output+=await a.line(line);
assert.match(output,/2 procedures output to file DECLS[\s\S]*DECLS saved/);
assert.ok(!b.director.files().includes('DECLS'));
assert.match(await a.line('IMPIP(DECLS)'),/RT\/FN\/MAP ADD[\s\S]*RT\/FN\/MAP TWICE/);
await a.line('N=20');
await a.line('TWICE');
assert.equal(await a.line('WRITE(N,1)'),' 22');
await a.line('%ENDOFPROGRAM');
assert.equal(site.readersOf('BASEFILE'),2);
assert.equal(site.jobs.length,jobs);
assert.deepEqual(users.map(t=>t.director.process.record),records);
console.log('Director 218 EP 0–6, eight levels, terminal input and command recovery passed.');
