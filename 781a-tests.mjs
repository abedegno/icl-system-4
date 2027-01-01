import test from 'node:test';
import assert from 'node:assert/strict';
import {compile918} from './docs/imp-self.js';
import {System781A,application} from './archive/781a/system.mjs';
import {Drums} from './archive/781a/drums.mjs';
import {trial,movement} from './archive/781a/demo.mjs';

test('sector order, FIFO ties, separate phases and one shared selector',()=>{
  const d=new Drums([0,1000000,7000000]);
  const done=[];
  for(const [site,type] of [[1,'write'],[5,'prepage'],[9,'demand'],[13,'demand'],
    [4,'demand'],[515,'write'],[1028,'prepage']]){
    d.request(site,type,()=>done.push(site));
  }
  d.advance(4999999);
  assert.deepEqual(done,[]);
  d.wait();
  assert.deepEqual(done,[9]);
  d.drain();
  assert.deepEqual(done,[9,1028,4,13,515,5,1]);
  for(const [i,e] of d.history.entries()){
    assert.equal(e.end-e.begin,5000000);
    assert.equal((e.begin+d.phases[e.drum])%20000000,e.sector*5000000);
    if(i)assert.ok(e.begin>=d.history[i-1].end);
  }
});

test('two IMP 9/18 compilations overlap batch execution and resume after page turns',()=>{
  const {machine:m,programs:n,total,waiting,symbol,count}=trial();
  assert.equal(m.cpu.memory.length,1048576);
  assert.equal(m.get(41012),201);
  assert.equal(m.real,1536);
  assert.deepEqual([total,waiting,symbol,count],[' 55',null,' 65',' 500000']);
  assert.deepEqual(m.dispatches.slice(0,3).map(r=>r.id),[1,2,3]);
  assert.ok(m.dispatches.some(r=>r.id===3&&r.pending>0));
  assert.deepEqual(new Set(m.dispatches.map(r=>r.queue)),new Set([2,3,4]));
  for(const id of [1,2,3]){
    const {dispatches,faults,clocks,ticks}=m.statistics(id);
    assert.equal(dispatches,faults+clocks+1);
    assert.ok(faults>0);
    assert.equal(ticks,Math.floor(m.meters[id-1].ns*131072/1e9));
    assert.equal(m.state(id).core,0);
    assert.equal(m.state(id).queue,'sleep');
  }
  assert.ok(m.statistics(3).clocks>=10);
  assert.equal(m.busyFrames.size,0);
  assert.ok(m.drums.history.some(e=>e.kind==='demand'));
  assert.ok(n.drums.history.some(e=>e.kind==='prepage'));
  assert.equal(n.statistics(2).admissions,2);
  assert.throws(()=>n.input(2,66),/No terminal wait/);
  const a=m.matrix(),b=n.matrix();
  assert.deepEqual([a[0][16],a[16][16],a[0][10],a[10][10]],[2,2,1,1]);
  assert.equal(a.flat().reduce((x,y)=>x+y),6);
  assert.deepEqual([b[0][13],b[13][13]],[2,1]);
  assert.equal(movement(a).split('\n').length,45);
});

test('a reduced configuration forces overflow and P2 migrates live private pages back',()=>{
  const obj=compile918(`%begin
%integer i,k
%cycle i=1,1,42
integer(500000+4096*i)=i
%repeat
readsymbol(k)
write(integer(500000+4096*42)+k,1)
%endofprogram
`);
  const m=new System781A(Array.from({length:11},()=>application(obj,{category:17})),{drums:1});
  assert.deepEqual(m.run(),Array(11).fill(null));
  const all=()=>m.workloads.flatMap((_,i)=>m.pages(i+1));
  const overflow=all().filter(x=>x.site>512);
  assert.equal(overflow.length,5);
  assert.ok(m.pages(11).some(x=>x.site>512&&x.page===64+Math.floor(500000/4096)+42));
  m.pressure(3);
  assert.equal(m.input(1,1)[0],' 43');
  assert.equal(m.transfers.filter(t=>t.op===5).length,5);
  assert.ok(all().every(x=>x.site<=512));
  assert.equal(m.input(11,2)[10],' 44');
  assert.equal(m.busyFrames.size,0);
});

test('a terminal wait survives the two-minute checkpoint with no drum pages retained',()=>{
  const obj=compile918(`%begin
%integer i,j
i=77
readsymbol(j)
write(i+j,1)
%endofprogram
`);
  const m=new System781A([application(obj)],{pressure:3});
  assert.deepEqual(m.run(),[null]);
  assert.ok(m.pages(1).length>0);
  m.idle(120);
  assert.equal(m.pages(1).length,0);
  assert.equal(m.state(1).reductions,1);
  assert.deepEqual(m.input(1,2),[' 79']);
});

import {Stations} from './docs/781a/stations.js';
import {samples} from './docs/781a-samples.js';

test('the Pages pair shares P2 and survives private replacement and a runaway job',()=>{
  const pair=new Stations(samples),m=pair.machine;
  const results=()=>pair.snapshot().stations;
  assert.ok(results().every(s=>s.waiting&&!s.error));
  assert.deepEqual(m.dispatches.slice(0,2).map(x=>x.id),[1,2]);
  pair.send(['123','ABC']);
  assert.deepEqual(results().map(s=>s.output),[' 6\n',' 65 66 67\n']);
  const before=m.statistics(1);
  pair.reload(2,'%begin\n%integer i\ni=0\n%cycle\ni=i+1\n%repeat\n%endofprogram');
  assert.match(results()[1].error,/execution limit/);
  assert.deepEqual(m.statistics(1),before);
  pair.send(['4',null]);
  assert.equal(results()[0].output,' 10\n');
  pair.reload(2,samples[1]);
  pair.send([null,'X']);
  assert.equal(results()[1].output,' 88\n');
  assert.equal(m,pair.machine);
});

import {Installation} from './docs/781a/installation.js';

test('resident Director, shared compiler, private file indexes and cold reload',()=>{
  const m=new Installation();
  const pair=line=>m.lines(line,line);
  assert.deepEqual(m.lines('GUEST2','GUEST1'),['SYSTEM NAME:','SYSTEM NAME:']);
  assert.deepEqual(m.lines('GUEST1','GUEST2'),['COMMAND:','COMMAND:']);
  for(const line of ['EDIT(S)','%begin','%integer i','readsymbol(i)'])
    assert.deepEqual(pair(line),['>','>']);
  m.lines('write(i,1)','write(i+1,1)');
  pair('%endofprogram');
  const saved=['SAVED\nCOMMAND:','SAVED\nCOMMAND:'];
  assert.deepEqual(pair('.'),saved);
  assert.deepEqual(pair('IMP(S,O)'),saved);
  const shared=m.dispatches.filter(d=>d.domain===2&&d.references===2&&d.gla);
  const a=shared.find(d=>d.id===1),b=shared.find(d=>d.id===2);
  assert.ok(a&&b&&a.frame&&a.frame===b.frame);
  assert.notEqual(a.gla,b.gla);
  assert.equal(a.key,3);
  assert.equal(b.key,3);
  for(const id of [1,2]){
    const master=new DataView(m.jobs[id-1].get(32).buffer);
    assert.equal(master.getInt32(656),1);
    assert.equal(m.get(m.proc(id)+120),1);
    assert.equal(m.state(id).core,0);
  }
  assert.equal(m.get(41004),0);
  assert.equal(m.get(44212),0);
  const areas=[m.files(1),m.files(2)];
  for(const bytes of areas){
    const v=new DataView(bytes.buffer);
    assert.equal(v.getInt32(16),2);
    const descriptors=Array.from({length:128},(_,i)=>128+24*i).filter(p=>bytes[p]);
    assert.equal(descriptors.length,2);
    for(const p of descriptors){
      const off=(v.getUint16(p+22)-255)*4096;
      assert.equal(v.getUint16(p+18),1);
      assert.equal(v.getUint32(off+4),16);
      assert.ok(v.getUint32(off)>16&&v.getUint32(off)<=4096);
    }
  }
  const cold=new Installation(areas);
  cold.lines('GUEST1','GUEST2');
  assert.deepEqual(cold.lines('RUN(O)','RUN(O)'),['','']);
  assert.equal(cold.dispatches.some(d=>d.domain===2),false);
  assert.deepEqual(cold.lines('A',null),[' 65\nCOMMAND:','']);
  assert.deepEqual(cold.lines(null,'A'),['',' 66\nCOMMAND:']);
  assert.deepEqual(cold.lines('LOGOUT','LIST(S)'),['SYSTEM NAME:',
    '%BEGIN\n%INTEGER I\nREADSYMBOL(I)\nWRITE(I+1,1)\n%ENDOFPROGRAM\nCOMMAND:']);
});
