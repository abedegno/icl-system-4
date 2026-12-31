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
