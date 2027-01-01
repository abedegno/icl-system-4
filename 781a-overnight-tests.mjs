import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Cold,format} from './docs/781a/cold.js';
import {panel,request,reader} from './docs/781a/unit-record.js';

const image=readFileSync(new URL('docs/781a/system.bin',import.meta.url));
const fresh=()=>new Cold(format(image));
const both=s=>[s,s];
function login(m){
  assert.deepEqual(m.lines('GUEST1','GUEST2'),both('PASSWORD:'));
  assert.ok(m.lines(...both('DEMO')).every(t=>t.endsWith('COMMAND:')));
}
function edit(m,file,...lines){
  for(const s of ['EDIT('+file+')',...lines,'.'])
    m.lines(s,s.replace('42','55'));
}
function op(m,action){
  request(m,{action});
  m.run();
  return panel(m,action);
}
test('Night shift resumes two snapshots after IPL in their own processes',()=>{
  let m=fresh();
  login(m);
  edit(m,'S','%BEGIN','WRITE(42,1)','%ENDOFPROGRAM');
  edit(m,'J','IMP(S,OBJ,.LP)','RUN(OBJ)');
  const receipts=m.lines(...both('DETACH(J,,3,REPORT)'));
  assert.match(receipts[0],/^GUEST1\d\d DETACHED/);
  assert.match(receipts[1],/^GUEST2\d\d DETACHED/);
  assert.deepEqual(m.lines(...both('FINDJOB')),receipts.map(s=>s.replace('DETACHED','J STANDARD 3 MIN')));
  m.lines(...both('DESTROY(J)'));
  assert.deepEqual(m.lines(...both('FLIST')),both('S\nCOMMAND:'));
  m.lines(...both('LOGOUT'));
  assert.ok(!m.trace.some(t=>t.domain===2));
  assert.deepEqual(panel(m).jobs.map(j=>j.state),[6,6]);
  m=new Cold(structuredClone(m.media));
  assert.deepEqual(op(m,'night').jobs.map(j=>[j.state,j.rc]),[[3,0],[3,0]]);
  const dispatches=m.trace.filter(t=>t.domain===2);
  assert.deepEqual(new Set(dispatches.map(t=>t.id)),new Set([1,2]));
  assert.ok(dispatches.some(t=>t.compilerRefs===2&&t.compilerKey===3));
  assert.deepEqual(m.output,['','']);
  assert.match(op(m,'print').listing,/RELEASE 9 VERSION 18/);
  m=new Cold(structuredClone(m.media));
  login(m);
  assert.deepEqual(m.lines(...both('RUN(OBJ)')),[' 42\nCOMMAND:',' 55\nCOMMAND:']);
  const reports=m.lines(...both('LIST(REPORT)'));
  assert.match(reports[0],/COMMAND:RUN\(OBJ\)\n 42/);
  assert.match(reports[1],/COMMAND:RUN\(OBJ\)\n 55/);
});
test('NOW requires logout, even with both stations on one account. A station disconnect is insufficient',()=>{
  const m=fresh();
  login(m);
  edit(m,'S','%BEGIN','WRITE(42,1)','%ENDOFPROGRAM');
  edit(m,'J','IMP(S,O)');
  m.lines('DETACH(J,NOW,1)');
  m.lines('DETACH');
  assert.equal(panel(m).jobs[0].state,5);
  assert.ok(!m.trace.some(t=>t.domain===2));
  m.lines('GUEST1');
  m.lines('DEMO');
  m.lines('LOGOUT','IMP(S,O)');
  assert.deepEqual(new Set(m.trace.filter(t=>t.domain===2).map(t=>t.id)),new Set([1,2]));
  assert.match(m.output[1],/SAVED/);
  assert.equal(m.lines(null,'RUN(O)')[1],' 55\nCOMMAND:');
  m.lines('GUEST1');
  m.lines('DEMO');
  assert.equal(m.lines('RUN(O)')[0],' 42\nCOMMAND:');
});
test('FINDJOB and DELETEJOB are owner restricted. Shortest jobs precede equal-time arrivals and LOW',()=>{
  const m=fresh();
  login(m);
  edit(m,'J','FLIST');
  for(const cmd of ['DETACH(J,NOW,0)','DETACH(J,,121)','DETACH(J,FAST)','DETACH(J,,ABC)'])
    assert.match(m.lines(cmd)[0],/INVALID COMMAND/);
  const name=m.lines('DETACH(J,LOW,1)')[0].slice(0,8);
  assert.match(m.lines(null,'DELETEJOB('+name+')')[1],/NO SUCH JOB/);
  assert.match(m.lines('FINDJOB('+name+')')[0],/J LOW 1 MIN/);
  assert.match(m.lines('DELETEJOB('+name+')')[0],/DELETED/);
  assert.deepEqual(panel(m).jobs,[]);
  for(const cmd of ['DETACH(J,LOW,1)','DETACH(J,,3)','DETACH(J,,2)','DETACH(J,,2)'])
    assert.match(m.lines(cmd)[0],/DETACHED/);
  op(m,'hold');
  m.lines('LOGOUT');
  op(m,'night');
  assert.deepEqual(panel(m).jobs.map(j=>j.state),[7,6,6,6]);
  request(m,{action:'start'});
  const order=[];
  for(const _ of m.slices(500)){
    const addr=m.get(122880+76);
    if(m.get(122884)===1&&addr!==order.at(-1))order.push(addr);
  }
  assert.deepEqual(order,[413696,397312,430080,446464]);
  assert.deepEqual(panel(m).jobs.map(j=>j.state),[3,3,3,3]);
});
test('A compiler error ends the job before a stale object can run. A later job can read command data',()=>{
  const m=fresh();
  login(m);
  edit(m,'S','%BEGIN','%INTEGER X','READSYMBOL(X)','WRITE(X,1)','%ENDOFPROGRAM');
  edit(m,'BAD','%BEGIN','%BOGUS','%ENDOFPROGRAM');
  edit(m,'J','IMP(S,O)','RUN(O)','A');
  edit(m,'K','IMP(BAD,O)','RUN(O)','B');
  m.lines('DETACH(J,NOW)');
  m.lines('DETACH(K,NOW)');
  m.lines('LOGOUT');
  assert.deepEqual(panel(m).jobs.map(j=>j.rc),[0,8]);
  assert.match(op(m,'print').listing,/\n 65\n/);
  op(m,'release');
  const failed=op(m,'print').listing;
  assert.match(failed,/COMPILATION FAILED/);
  assert.doesNotMatch(failed,/COMMAND:RUN/);
});
test('LIST copies, SEND relinquishes on acceptance, DELIVER persists, card punch splits records',()=>{
  let m=fresh();
  login(m);
  const line='X'.repeat(81);
  edit(m,'T',line);
  m.lines('DELIVER(ALISON_HOUSE)');
  m=new Cold(structuredClone(m.media));
  login(m);
  m.lines('LIST(T,.PP)');
  assert.match(m.lines('LIST(T)')[0],/XXX/);
  m.lines('SEND(T,.CP)');
  assert.match(m.lines('LIST(T)')[0],/FILE NOT FOUND/);
  assert.equal(panel(m).jobs[0].title,'ALISON_HOUSE');
  assert.equal(reader(op(m,'punch').tape),line+'\n');
  op(m,'release');
  assert.equal(new TextDecoder().decode(op(m,'punch').cards),line.padEnd(160));
  edit(m,'X','KEEP');
  for(let i=0;i<3;i++)m.lines('LIST(X,.LP)');
  assert.match(m.lines('SEND(X,.PP)')[0],/QUEUE FULL/);
  assert.match(m.lines('LIST(X)')[0],/KEEP/);
});
test('A metered CPU limit retires the owner without committing an unfinished object',()=>{
  const m=fresh();
  login(m);
  edit(m,'S','%BEGIN','WRITE(42,1)','%ENDOFPROGRAM');
  edit(m,'J','IMP(S,O)');
  m.lines('DETACH(J,NOW,1)');
  m.input(['LOGOUT',null]);
  let injected=false;
  for(const _ of m.slices(2048)){
    const t=m.trace.at(-1);
    if(!injected&&t?.ownerJob&&t.id===1&&t.domain===2){
      // Advance only P1's elapsed CPU ticks to the one-minute boundary.
      m.set(65536+76,60*131072);
      injected=true;
    }
  }
  assert.ok(injected);
  assert.equal(panel(m).jobs[0].rc,12);
  assert.equal(m.lines('GUEST1')[0],'PASSWORD:');
  assert.match(m.lines('DEMO')[0],/COMMAND:/);
  assert.doesNotMatch(m.lines('FLIST')[0],/^O$/m);
});
