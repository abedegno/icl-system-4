import {SharedProgram,programBase,compilerBase} from './docs/shared-program.js';
import {residentTerminal} from './docs/shared-run.js';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {runReaders,compilerMachine,compilePair,examples,logins} from './docs/shared-run.js';
const {bci}=JSON.parse(readFileSync('docs/shared475.json'));
const site=new SharedProgram(8);
const m=residentTerminal(site,bci,'MANAGR');
const managerJobs=site.jobs.length;
for(const c of ['MANAGR','DEMO'])await m.line(c);
await m.line("PARM(NOENTRIES)");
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
assert.equal(site.jobs.length,managerJobs);
site.publish(m.director.process,'COUNTO','STEPO','ADDO','ALTO','BASELIB','MATH','OTHER');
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
users[0].interpret('APPENDLIB(OTHER)');
assert.equal(users[0].interpret('R(COUNTO)').message,'START XX');
users[0].interpret('REMOVELIB(OTHER)');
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
const initial=machine.users.map(d=>[d.process.id,d.process.record]);
const admissionCount=machine.site.jobs.length;
let checked=false;
const result=await compilePair(machine,examples,async n=>{
  if(n!==2 || checked) return;
  const jobs=machine.site.jobs.filter(j=>j.record);
  assert.equal(jobs.length,2);
  for(const job of jobs) {
    assert.ok(job.memory.subarray(compilerBase,compilerBase+131072).every(x=>!x));
    assert.ok(job.resident && !job.parent && !job.activity && !job.guestCompiler);
  }
  checked=true;
});
assert.ok(checked);
assert.equal(machine.site.jobs.length,admissionCount);
assert.deepEqual(machine.users.map(d=>[d.process.id,d.process.record]),initial);
assert.deepEqual(result.rows.map(r=>r.id),initial.map(([id])=>id));
for(const row of result.rows) {
  assert.equal(row.globals,132*65536);
  assert.ok(row.stack>=144*65536 && row.stack<146*65536);
}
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
const ordinary=d=>d.files().filter(name=>!name.startsWith('SS#'));
for(const d of machine.users) {
  assert.deepEqual(d.files().filter(name=>name.startsWith('SS#')),['SS#BGLA','SS#GLA','SS#LIB','SS#LIST','SS#STK']);
  assert.match(d.interpret('LIST SS#LIST').message,/COMPILER RELEASE 9 VERSION 18/);
}
assert.deepEqual(machine.users.map(ordinary),[['SUM','SUMO'],['LETTERS','LETTERSO']]);
assert.deepEqual(machine.site.store.segments,original);

const errors=compilerMachine(bci);
await assert.rejects(compilePair(errors,[
  {name:'BAD',source:'%BEGIN\nBADTOKEN\n%ENDOFPROGRAM'},examples[1]
]),/FAULT 16.*BADTOKEN/);
assert.equal(errors.site.readers,0);
assert.deepEqual(errors.users.map(ordinary),[['BAD'],['LETTERS','LETTERSO']]);
assert.equal(errors.site.store.writes,0);
assert.match(errors.users[0].interpret('LIST SS#LIST').message,/FAULT 16.*BADTOKEN/);
assert.doesNotMatch(errors.users[1].interpret('LIST SS#LIST').message,/FAULT 16/);
assert.equal(errors.users[1].interpret('RUN(LETTERSO)').message,'ABCDEF');
console.log('A rejected compilation left the second object intact.');

const [first,second]=machine.users;
function fileRequest(d,op,key,pages=0){
  const data=new Uint8Array(32);
  const v=new DataView(data.buffer);
  v.setUint16(0,op);
  data[12]=key.length;
  data.set(new TextEncoder().encode(key),13);
  v.setUint32(24,pages);
  const reply=d.exchangeBlock(data);
  return [12,16,20,24].map(i=>reply.getUint32(i));
}
assert.deepEqual(fileRequest(first,172,'SS#BGLA'),[0,131,16,3]);
assert.deepEqual(fileRequest(first,172,'SS#LIB'),[0,130,1,2]);
assert.deepEqual(fileRequest(first,172,'SS#GLA'),[0,132,16,3]);
assert.deepEqual(fileRequest(first,172,'SS#STK'),[0,144,32,3]);
assert.equal(fileRequest(first,165,'SS#GLA',1)[0],1);
assert.deepEqual(fileRequest(first,165,'SS#GLA',176).slice(0,2),[0,192]);
assert.equal(fileRequest(first,165,'SS#GLA',16)[0],7);
assert.deepEqual(fileRequest(first,172,'SS#GLA'),[0,132,192,3]);
assert.deepEqual(fileRequest(second,172,'SS#GLA'),[0,132,16,3]);
assert.equal(fileRequest(first,165,'SS#STK',96)[0],0);
assert.equal(fileRequest(first,165,'SS#STK',16)[0],7);
assert.deepEqual(fileRequest(second,172,'SS#STK'),[0,144,32,3]);

// Reuse one login across successive compilations. In particular the
// P20 table address from a prior invocation must not survive on entry.
first.saveSource('SUB',"%EXTERNALROUTINE SAY\n%PRINTTEXT 'HI'\n%END\n%ENDOFFILE\n");
first.saveSource('TEST','%BEGIN\n%EXTERNALROUTINESPEC SAY\nSAY\n%ENDOFPROGRAM\n');
first.saveSource('FAULT','%BEGIN\nBADTOKEN\n%ENDOFPROGRAM\n');
const command=line=>first.interpret(line).message;
command('IMP(SUB,SUBO)');
command('IMP(TEST,TESTO)');
assert.equal(command('RUN TESTO'),'HI');
command('REMOVEFILE(SUBO)');
assert.match(command('RUN TESTO'),/Illegal call on routine SAY/);
command('INSERTFILE(SUBO)');
assert.equal(command('RUN TESTO'),'HI');
command('PARM(NOENTRIES,NOLIST)');
command('IMP SUB,SUBO');
assert.doesNotMatch(command('LIST SS#LIST'),/%EXTERNALROUTINE/);
assert.match(command('RUN TESTO'),/Illegal call on routine SAY/);
command('PARM');
command('IMP SUB,SUBO');
assert.equal(command('RUN TESTO'),'HI');
command('IMP FAULT,SUBO');
assert.throws(()=>first.compilerReport(),/FAULT 16/);
assert.match(command('RUN TESTO'),/Illegal call on routine SAY/);
command('IMP SUM,SUMO,MYLIST');
assert.match(command('LIST MYLIST'),/COMPILER RELEASE 9 VERSION 18/);
assert.equal(command('RUN SUMO').trim(),'55');
assert.equal(machine.site.jobs.length,admissionCount);
assert.equal(machine.site.readers,0);
console.log('Resident IMP and RUN, private file growth, PARM, SS#LIST and index updates passed.');
