import test from 'node:test';
import assert from 'node:assert/strict';
import {MPS} from './archive/mps74/machine.mjs';
import {categories,choice} from './archive/mps74/table.mjs';

const open=(m,id=1)=>{m.wake(id);assert.equal(m.admit(),id);};
const pages=m=>m.pages(1).map(entry=>entry.page).sort((a,b)=>a-b);
function exhaust(m,id){
  while(m.state(id).ticks>0){
    const {ticks,strobe,slice}=m.state(id);
    m.charge(id,Math.min(ticks,strobe,slice));
  }
}
test('P2 admits in printed CHOICE order and preserves the core constraint',()=>{
  assert.equal(categories.length,20);
  assert.equal(choice.length,64);
  const m=new MPS([{category:5},{category:7},{category:11}]);
  for(const i of [1,2,3])m.wake(i);
  assert.deepEqual([m.admit(),m.admit(),m.admit()],[2,1,3]);
  assert.equal(m.cpu.state,2);
  assert.equal(m.cpu.paged,false);
  const a=new MPS([{},{}],{core:84});
  open(a);a.wake(2);
  assert.equal(a.admit(),0);
  a.shared(1);
  assert.equal(a.admit(),2);
});
test('partial prepage permits a short job, holds a long one and completes on release',()=>{
  for(const short of [true,false]){
    const m=new MPS([{}, {short}],{core:60,minimumFree:2});
    open(m);open(m,2);
    assert.equal(m.state(2).allocation,18);
    assert.equal(m.state(2).queue,short?'normal':'suspended');
    m.sleep(1);m.admit();
    assert.equal(m.state(2).allocation,42);
    assert.equal(m.dispatch(),2);
  }
});
test('NCY1, time expiry, size reduction and sleep use separate columns',()=>{
  const m=new MPS([{category:5},{category:2},{category:1},{}]);
  for(let i=1;i<=4;i++)open(m,i);
  for(let i=0;i<15;i++)assert.ok(m.access(1,i));
  assert.equal(m.access(1,15),null);
  exhaust(m,2);exhaust(m,3);m.sleep(4);
  assert.deepEqual([1,2,3,4].map(i=>m.state(i).transition),[1,2,3,4]);
  assert.deepEqual([1,2,3,4].map(i=>m.state(i).category),[8,2,11,14]);
});
test('CPU dispatch distinguishes fault return, full slice and penalty',()=>{
  const m=new MPS([{batch:true},{},{}]);
  open(m);open(m,2);open(m,3);
  assert.equal(m.dispatch(),2);
  m.access(3,8);
  assert.equal(m.dispatch(),3);
  m.charge(3,13107);
  assert.equal(m.dispatch(),2);
  m.sleep(2);m.sleep(3);
  assert.equal(m.dispatch(),1);
});
test('batch and six-minute penalties yield only to competitors of the same priority',()=>{
  for(const batch of [true,false]){
    const m=new MPS([{batch},{},{},{}]);
    m.wake(1);if(!batch)m.time(361);
    for(const i of [2,3,4])m.wake(i);
    assert.equal(m.admit(),2);
    assert.equal(m.state(1).queue,'waiting');
  }
  const m=new MPS([{batch:true}]);open(m);
  assert.equal(m.state(1).queue,'penalized');
});
test('disc checkpoint and three active sets across four completed periods',()=>{
  for(const pressure of [1,2,3]){
    const m=new MPS([{}],{pressure});
    for(const used of [[1,2],[1],[1],[3]]){
      open(m);
      for(const n of used)m.access(1,n,true)[79]=n+60;
      m.sleep(1);
    }
    assert.equal(m.jobs[0].get(2)[79],0);
    m.time(119);assert.equal(m.state(1).reductions,0);
    m.time(120);
    for(const n of [1,2,3])assert.equal(m.jobs[0].get(n)[79],n+60);
    assert.deepEqual(pages(m),[null,[1,2,3,32],[1,3,32],[]][pressure]);
    open(m);assert.equal(m.access(1,2)[79],62);
  }
});
test('ASPERD recomputation and immediate disconnection',()=>{
  const m=new MPS([{category:18}],{pressure:3});
  open(m);m.access(1,99,true)[100]=14;m.disconnect(1,99);
  assert.equal(m.jobs[0].get(99)[100],14);
  assert.deepEqual(pages(m),[32]);
  const n=new MPS([{category:2}]);
  for(let i=0;i<20;i++){open(n);n.sleep(1);}
  assert.equal(n.state(1).reductions,1);
});
test('a full real drum spills onto the pack and reclaims a real site',()=>{
  const m=new MPS(Array.from({length:10},()=>({category:17})),{drums:1,pressure:3});
  for(let i=1;i<=10;i++){
    open(m,i);
    for(let j=100;j<151;j++)m.access(i,j,true)[42]=j;
    m.sleep(i);
  }
  assert.equal(m.pages(10).filter(x=>x.site>512).length,8);
  m.disconnect(1,100);m.migrate();
  assert.ok(m.pages(10).every(x=>x.site<=512));
  open(m,10);
  assert.equal(m.access(10,150)[42],150);
  assert.deepEqual(m.transfers.slice(0,8).filter(t=>t.op===3).map(t=>t.record),[0,2,4,6]);
});
test('all twenty CAT TAB records supply the printed clocks and sleep destinations',()=>{
  assert.deepEqual([1,2,3,4,5].map(q=>choice.filter(n=>n===q).length),[39,18,4,2,1]);
  for(const row of categories){
    const m=new MPS([{category:row[0]}]);
    open(m);
    const {ticks,strobe,allocation}=m.state(1);
    assert.deepEqual([ticks,strobe,allocation],[row[10],row[11],row[2]]);
    m.sleep(1);
    assert.equal(m.state(1).category,row[9]);
  }
});
test('ASMIN reserves the last drum pages for admitted processors',()=>{
  const m=new MPS(Array.from({length:9},()=>({category:2})),{drums:1,pseudo:0});
  for(let i=1;i<=8;i++)open(m,i);
  m.wake(9);
  assert.equal(m.admit(),0);
  m.sleep(1);
  assert.equal(m.admit(),0); // one retained master still occupies the drum
  m.pressure(3);m.time(120);
  assert.equal(m.admit(),9);
});
test('ASMAX invokes reduction before allocating an 81st active page',()=>{
  const m=new MPS([{}],{pressure:3});
  open(m);
  for(let i=100;i<141;i++)m.access(1,i,true)[4]=i;
  for(let j=0;j<2;j++){
    const n=m.state(1).strobe;
    let left=n;
    while(left){
      const q=Math.min(left,m.state(1).slice);
      m.charge(1,q);left-=q;
    }
  }
  assert.equal(m.state(1).core,1);
  for(let i=141;i<179;i++)m.access(1,i,true)[4]=i;
  assert.equal(m.state(1).active,80);
  assert.ok(m.access(1,179));
  assert.equal(m.state(1).reductions,1);
  assert.equal(m.state(1).active,2);
  for(let i=100;i<179;i++)assert.equal(m.jobs[0].get(i)[4],i);
});
test('a prepage with no access does not extend the recorded working set',()=>{
  const m=new MPS([{}]);open(m);
  m.access(1,4095,true)[15]=37;m.sleep(1);
  for(let j=0;j<4;j++){
    open(m);
    assert.equal(m.state(1).core,2);
    m.sleep(1);
  }
  m.time(120);
  assert.deepEqual(pages(m),[32]);
  assert.equal(m.jobs[0].get(4095)[15],37);
});
test('three returns to the tail, then admission despite ordinary competition',()=>{
  const m=new MPS([{batch:true},{},{},{},{}]);
  // Keep a normal competitor behind the batch entry each time it comes up.
  m.wake(1);m.wake(2);
  for(let i=2;i<=4;i++){
    assert.equal(m.admit(),i);
    m.sleep(i);
    m.wake(i+1);
  }
  assert.equal(m.admit(),1);
  assert.equal(m.state(1).queue,'penalized');
});
test('a low priority cap preserves room for interactive work',()=>{
  const m=new MPS([{category:7},{category:7},{category:5}],{lowLimit:1});
  open(m);m.wake(2);
  assert.equal(m.admit(),0);
  open(m,3);
  m.sleep(1);
  assert.equal(m.admit(),2);
});
test('NCY2 applies when the measured set has not fallen below the smaller limit',()=>{
  const m=new MPS([{category:3}]);open(m);
  for(let p=0;p<15;p++)m.access(1,p);
  exhaust(m,1);
  assert.equal(m.state(1).category,3);
  assert.equal(m.state(1).transition,2);
});
