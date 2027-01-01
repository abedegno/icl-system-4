import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Cold,format} from './docs/781a/cold.js';
import {cards,reader,punch,request,panel} from './docs/781a/unit-record.js';

const fresh=()=>new Cold(format(readFileSync(new URL('docs/781a/system.bin',import.meta.url))));
const deck=(body='WRITE(73,1)',name='GUEST1')=>
  "//"+name+" JOB 'EDINBURGH'\n// EXEC IMP\n//SYSIN DD *\n%BEGIN\n"+body+"\n%ENDOFPROGRAM\n//\n";
function send(m,action,options={}){
  request(m,{action,...options});
  m.run();
  return panel(m,action);
}
test('P2 interleaves three IMP 9/18 compilations using one shared entry page',()=>{
  const m=fresh();
  m.lines('GUEST1','GUEST2');
  m.lines('DEMO','DEMO');
  for(const s of ['EDIT(S)','%BEGIN','WRITE(42,1)','%ENDOFPROGRAM','.'])m.lines(s,s.replace('42','55'));
  const result=send(m,'read',{text:deck(),lines:['IMP(S,O)','IMP(S,O)']});
  assert.equal(result.jobs[0].rc,0);
  assert.deepEqual(m.output,['SAVED\nCOMMAND:','SAVED\nCOMMAND:']);
  const t=m.trace.filter(x=>x.domain===2);
  const all=[1,2,7].map(id=>t.filter(x=>x.id===id));
  assert.ok(all.every(a=>a.length>1));
  assert.ok(Math.max(...all.map(a=>t.indexOf(a[0])))<Math.min(...all.map(a=>t.indexOf(a.at(-1)))));
  const shared=t.find(x=>x.compilerRefs===3&&x.compiler);
  assert.ok(shared&&all.every(a=>a.some(x=>x.compiler===shared.compiler)));
  const writers=all.map(a=>a.find(x=>x.compilerRefs===3&&x.compiler===shared.compiler&&x.gla));
  assert.ok(writers.every(x=>x&&x.compilerKey===3));
  assert.equal(new Set(writers.map(x=>x.gla)).size,3);
  assert.equal(m.get(65536+6*2176+8),1);
  assert.equal([...m.privatePages.keys()].some(k=>k>=2000000+7*4096),false);
  assert.deepEqual(m.lines('RUN(O)','RUN(O)'),[' 42\nCOMMAND:',' 55\nCOMMAND:']);
  const lp=send(m,'print').listing;
  assert.match(lp,/GUEST1 EDINBURGH.*RECEIVED.*PRINTED/);
  assert.match(lp,/RELEASE 9 VERSION 18/);
  assert.match(lp,/\n 73\n/);
  assert.doesNotMatch(lp,/WRITE\((42|55)/);
});
test('Persistent DEMONS queue, delivery, night shift and offline printer retry',()=>{
  let m=fresh();
  send(m,'hold');
  send(m,'read',{text:deck().replace("JOB '","JOB (PRTY=LOW),'")});
  send(m,'read',{bytes:punch(deck('WRITE(91,1)','GUEST2'))});
  assert.deepEqual(panel(m).jobs.map(j=>j.state),[4,1]);
  m=new Cold(structuredClone(m.media));
  assert.equal(panel(m).held,true);
  assert.deepEqual(send(m,'start').jobs.map(j=>j.state),[4,3]);
  send(m,'offline');
  assert.equal(send(m,'print').reply,'PRINTER OFF LINE');
  send(m,'online');
  assert.match(send(m,'print').listing,/\n 91\n/);
  assert.equal(reader(send(m,'punch').tape),'%BEGIN\nWRITE(91,1)\n%ENDOFPROGRAM\n');
  send(m,'release');
  send(m,'night');
  assert.match(send(m,'print').listing,/\n 73\n/);
  assert.deepEqual(send(m,'release').jobs,[]);
});
test('Malformed JCL, spool exhaustion, cancellation and batch failure isolation',()=>{
  const m=fresh();
  for(const text of [deck().replace('//SYSIN DD *','//SYSIN DD DSN=GUEST1.S'),deck().slice(0,-3),deck().replace('IMP','FORTE')])
    assert.equal(send(m,'read',{text}).reply,'INVALID JOB');
  send(m,'hold');
  for(const body of ['WRITE(88,1)','%BOGUS','%INTEGER I\nREAD(I)','WRITE(71,1)'])send(m,'read',{text:deck(body)});
  assert.equal(send(m,'read',{text:deck()}).reply,'QUEUE FULL');
  send(m,'cancel');
  const jobs=send(m,'start').jobs;
  assert.deepEqual(jobs.map(j=>j.rc),[8,12,0]);
  assert.match(send(m,'print').listing,/COMPILATION FAILED/);
  assert.deepEqual(m.lines('GUEST1','GUEST2'),['PASSWORD:','PASSWORD:']);
});
test('Character devices preserve data fields and detect bad tape parity',()=>{
  assert.equal(cards('//'.padEnd(72)+'12345678\n'+'X'.repeat(80)),'//\n'+'X'.repeat(80)+'\n');
  assert.throws(()=>cards('A'.repeat(81)));
  assert.deepEqual([...punch('A\n')],[65,141,10]);
  assert.equal(reader(Uint8Array.of(0,65,255,66,160,141,10,193)),'AB\n\x1a');
  assert.equal(reader(punch('A\r\nB\n\rC\x7f')),'A\nB\nC\x1a');
});
test('SYSIN records after the program reach IOCP without consuming a console',()=>{
  const m=fresh();
  const program='%INTEGER I\nREADSYMBOL(I)\nWRITE(I,1)\nREADSYMBOL(I)\nREADSYMBOL(I)\nWRITE(I,1)';
  const text=deck(program).replace('\n//\n','\nA\nB\n//\n');
  m.lines('GUEST1','GUEST2');
  assert.equal(send(m,'read',{text}).jobs[0].rc,0);
  assert.deepEqual(m.output,['','']);
  assert.match(send(m,'print').listing,/\n 65 66\n/);
  assert.ok(m.lines('DEMO','DEMO').every(s=>s.endsWith('COMMAND:')));
  send(m,'release');
  assert.equal(send(m,'read',{text:deck(program)}).jobs[0].rc,12);
  assert.match(send(m,'print').listing,/SYSIN EXHAUSTED/);
});
test('Card rubout, compile-only step and LP form throws',()=>{
  const m=fresh();
  const text=deck('! COMMENT\n'.repeat(62)+'WRITE(74"3,1)').replace('EXEC IMP',"EXEC IMP,PARM='NORUN'");
  assert.equal(send(m,'read',{text}).jobs[0].rc,0);
  assert.ok(m.trace.some(x=>x.id===7&&x.domain===2));
  assert.ok(!m.trace.some(x=>x.id===7&&x.domain===3));
  assert.match(send(m,'print').listing,/\f[\s\S]*WRITE\(73,1\)/);
  assert.match(reader(send(m,'punch').tape),/WRITE\(73,1\)/);
});
test('Restart reports an interrupted step once and refuses damaged extents',()=>{
  const m=fresh();
  send(m,'hold');
  send(m,'read',{text:deck()});
  const disc=structuredClone(m.media);
  // Simulate a checkpoint taken after dispatch and before output commit.
  const descriptor=new DataView(disc.files.get(301).buffer);
  descriptor.setUint32(0,2);
  const restarted=new Cold(disc);
  assert.deepEqual(panel(restarted).jobs.map(j=>[j.state,j.rc]),[[3,12]]);
  assert.ok(!restarted.trace.some(x=>x.id===7));
  assert.match(send(restarted,'print').listing,/RETURN CODE 12/);
  descriptor.setUint32(8,4097);
  assert.throws(()=>new Cold(disc),/DEMONS stop 3/);
});
