import {SharedProgram,programBase,compilerBase} from './docs/shared-program.js';
import {Terminal} from './docs/terminal.js';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {runReaders,compilerMachine,compilePair,examples,logins} from './docs/shared-run.js';
const {bci}=JSON.parse(readFileSync('docs/shared475.json'));
const site=new SharedProgram(8);
const m=new Terminal(undefined,false,site,'MANAGR');
for(const c of ['MANAGR','DEMO'])await m.line(c);
const sources={
 COUNT:`%BEGIN
%DYNAMICROUTINESPEC STEP
%PRINTTEXT 'START '
STEP
STEP
%ENDOFPROGRAM`,
 STEP:`%EXTERNALROUTINE STEP
%EXTERNALROUTINESPEC ADD
%INTEGER I
ADD
%CYCLE I=1,1,20000
%REPEAT
%END
%ENDOFFILE`,
 ADD:`%EXTERNALROUTINE ADD
%OWNINTEGER A=48
A=A+1
PRINTSYMBOL(A)
%END
%ENDOFFILE`,
 ALT:`%EXTERNALROUTINE ADD
%PRINTTEXT 'X'
%END
%ENDOFFILE`
};
for(const [key,src] of Object.entries(sources)){
 await m.line('NEW '+key);
 for(const l of src.split('\n')) await m.line(l);
 await m.line('.END');
 assert.match(await m.line('IMP '+key+','+key+'O'),/COMPILED SUCCESSFULLY/);
}
for(const c of ['USERLIB(MATH)','INSERTFILE(ADDO)','USERLIB(BASELIB)','INSERTFILE(STEPO)','APPENDLIB(MATH)','USERLIB(OTHER)','INSERTFILE(ALTO)'])console.log(c,await m.line(c));
site.mount('COUNTO','STEPO','ADDO','ALTO','BASELIB','MATH','OTHER');
const users=logins(site,bci);
const before=site.store.segments.map(s=>s.slice());
const peaks=new Map();
const trial=await runReaders({site,users,listing:''},async()=>{
  for(const key of ['COUNTO','STEPO','ADDO','BASELIB','MATH'])
    peaks.set(key,Math.max(peaks.get(key)??0,site.readersOf(key)));
});
assert.equal(trial.remaining,0);
assert.equal(trial.reads,5);
assert.equal(trial.writes,0);
assert.deepEqual([...peaks.values()],[2,2,2,2,2]);
const [a,b]=trial.rows;
assert.ok(a.physical && b.physical && a.physical!==b.physical);
for(const offset of [0,65536,131072]) {
  const page=(programBase+offset)>>>12;
  assert.ok(a.pages.get(page));
  assert.equal(a.pages.get(page),b.pages.get(page));
  assert.equal(a.pages.get(page),site.store.frame(offset));
}
assert.deepEqual(trial.rows.map(r=>r.output),['START 12','START 12']);
users[0].interpret('USERLIB OTHER');
assert.equal(users[0].interpret('R(COUNTO)').message,'START XX');
assert.equal(users[1].interpret('R(COUNTO)').message,'START 12');
assert.equal(users[1].interpret('RR(MISSING)').message,'Cannot load MISSING');
assert.equal(site.readers,0);
assert.deepEqual(site.store.segments,before);
console.log('First-call STEP, static ADD, private counters and USERLIB precedence passed.');

// Hold segment 44 in the first process only. The guest must choose 45
// for COUNTO and use the same file page as at 44 in the other process.
function connect(d,service,name,seg) {
  const block=new Uint8Array(32);
  const v=new DataView(block.buffer);
  v.setUint16(0,service);
  block[12]=name.length;
  block.set(new TextEncoder().encode(name),13);
  v.setUint16(28,seg);
  v.setUint16(30,6);
  const reply=d.exchangeBlock(block);
  return [reply.getUint32(12),reply.getUint32(16)];
}
users[0].interpret('USERLIB');
assert.equal(connect(users[0],169,'MANAGR.ALTO',44)[0],0);
assert.equal(connect(users[0],169,'MANAGR.COUNTO',44)[0],6);
const relocated=await runReaders({site,users,listing:''});
assert.equal(relocated.remaining,1);
assert.equal(relocated.rows[0].pages.get(45*16),relocated.rows[1].pages.get(44*16));
assert.deepEqual(relocated.rows.map(row=>row.output),['START 12','START 12']);
assert.deepEqual(connect(users[0],170,'MANAGR.ALTO',0),[0,44]);
assert.equal(site.readers,0);

const machine=compilerMachine(bci);
const original=machine.site.store.segments.map(s=>s.slice());
let checked=false;
const result=await compilePair(machine,examples,async n=>{
  if(n!==2 || checked) return;
  const jobs=machine.site.jobs.filter(j=>j.guestCompiler);
  assert.equal(jobs.length,2);
  for(const job of jobs) {
    assert.ok(job.memory.subarray(compilerBase,compilerBase+131072).every(x=>!x));
    assert.equal(new DataView(job.memory.buffer).getUint32(12816),compilerBase+16);
  }
  checked=true;
});
assert.ok(checked);
console.log('Concurrent IMP 9/18',result);
const [one,two]=result.rows;
assert.ok(one.code && one.code===two.code);
assert.ok(one.physical && two.physical && one.physical!==two.physical);
assert.equal(result.peak,2);
assert.ok(result.turns>2 && one.overlap && two.overlap);
assert.equal(result.remaining,0);
assert.equal(result.writes,0);
assert.equal(one.output.trim(),'55');
assert.equal(two.output,'ABCDEF');
assert.deepEqual(machine.users.map(d=>d.files()),[['SUM','SUMO'],['LETTERS','LETTERSO']]);
assert.deepEqual(machine.site.store.segments,original);

const errors=compilerMachine(bci);
await assert.rejects(compilePair(errors,[
  {name:'BAD',source:'%BEGIN\nBADTOKEN\n%ENDOFPROGRAM'},examples[1]
]),/FAULT 16.*BADTOKEN/);
assert.equal(errors.site.readers,0);
assert.deepEqual(errors.users.map(d=>d.files()),[['BAD'],['LETTERS','LETTERSO']]);
assert.equal(errors.site.store.writes,0);
console.log('A rejected compilation left the second object intact.');
