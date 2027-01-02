import {Admission,job} from '../../docs/781a/admission.js';
import {categories,choice} from '../mps74/table.mjs';
import assert from 'node:assert/strict';
const make=(n,c,options={})=>{
 const m=new Admission(Array.from({length:n},()=>job(c)),options);
 for(let i=1;i<=n;i++)m.wake(i);
 return m;
};
const fill=m=>{while(m.admit())m.owners();return m.owners()};
assert.throws(()=>make(56,1),/Descriptor/);
assert.throws(()=>make(1,1,{core:202}),/parameter/);
const m=make(14,2,{minimumFree:0,selective:true});
assert.equal(fill(m),13);
assert.equal(m.state(13).queue,'suspended');
assert.equal(m.state(13).allocation,9);
assert.equal(m.state(14).queue,'waiting');
m.sleep(1);m.drums.drain();
assert.equal(fill(m),13);
assert.equal(m.state(13).allocation,16);
assert.equal(m.state(14).allocation,9);
assert.equal(m.get(60000),0);
assert.equal(m.get(60000+13*4),188416);
const full=make(13,2,{minimumFree:0});
full.set(full.proc(13)+64,1);
assert.equal(fill(full),13);
assert.equal(full.state(13).queue,'normal');
const used=new Set();
for(let id=1;id<=13;id++){
 const n=full.state(id).allocation;
 for(let k=1;k<n;k++){
  const page=full.access(id,64+k,true);
  full.drums.drain();page[88]=id;
 }
 for(const entry of full.pages(id)){
  assert.equal(full.cpu.memory[entry.frame+88],entry.page===32?0:id);
  used.add(entry.frame/4096);
 }
}
assert.deepEqual([...used].sort((a,b)=>a-b),Array.from({length:201},(_,i)=>55+i));
assert.equal(full.get(41000),201);
assert.equal(full.access(13,77),null);
assert.equal(full.state(13).queue,'suspended');
assert.equal(full.access(1,80),null);
full.drums.drain();
assert.equal(full.state(1).category,3);
assert.equal(full.get(60000),0);
for(let i=2;i<=12;i++)full.sleep(i);
full.drums.drain();fill(full);
assert.equal(full.state(13).allocation,16);
const reread=full.access(1,65);full.drums.drain();assert.equal(reread[88],1);
full.drums.drain();
full.sleep(1);full.sleep(13);full.drums.drain();
assert.equal(full.owners(),0);
assert.equal(full.get(41000),0);
console.log('201 distinct frames 55..255, partial 9, suspended and short paths, writeback, readmission, release');
const counts=Array.from({length:5},(_,i)=>[...choice].filter(x=>x===i+1).length);
assert.deepEqual(counts,[39,18,4,2,1]);
for(const [id,,grant] of categories){
 const a=make(15,id);
 const n=fill(a);
 assert.equal(n,Math.floor(200/grant));
 console.log('category',id,'grant',grant,'admitted',n);
}
for(const core of [16,17,32,33,176,201]){
 const a=make(15,2,{core});
 assert.equal(fill(a),Math.floor((core-1)/16));
 console.log('core',core,'admitted',a.peak);
}
const rotate=make(1,1);
fill(rotate);
for(let period=0;period<8;period++){
 rotate.access(1,64+period,true);
 rotate.drums.drain();
 const master=rotate.get(rotate.proc(1)+136);
 assert.equal(rotate.get(master+68),2048+512*(period%4));
 rotate.sleep(1);rotate.drums.drain();rotate.wake(1);fill(rotate);
}
console.log('eight master periods, four history origins');
// Boundary checks. Stop at exhaustion before the next owner's table changes.
const bound=make(2,17);
assert.equal(fill(bound),2);
const other=bound.cpu.memory.slice(190464,192512);
for(let k=1;k<=20;k++){
 bound.access(1,2560-k*16+15);
 bound.drums.drain();
}
assert.equal(bound.get(188416+704),190464);
assert.throws(()=>bound.access(1,80),/MPS stop 73/);
assert.deepEqual(bound.cpu.memory.slice(190464,192512),other);
for(const n of [35,2560]){
 const b=make(1,2);
 fill(b);assert.throws(()=>b.access(1,n),/MPS stop 12/);
}
const stale=make(1,2);
fill(stale);
stale.set(188416+708,0);
assert.throws(()=>stale.owners(),/Invalid root/);
const alias=make(1,2);
fill(alias);
alias.access(1,64);
alias.drums.drain();
alias.set(41060,alias.proc(1));
alias.cpu.scratch[0]=0x9f000000+188416;
alias.audit();
alias.set(188416+768,0x80000001);
assert.throws(()=>alias.audit(),/Stale entry/);
console.log('Last segment, 20 rows, 21st refused, adjacent owner intact, range and corruption caught');
const suspended=make(2,1,{core:60,minimumFree:59});
suspended.set(suspended.proc(2)+64,1);
assert.equal(fill(suspended),2);
assert.equal(suspended.state(2).queue,'suspended');
const priority=make(2,2);
fill(priority);
priority.access(2,65);priority.drums.drain();
assert.equal(priority.dispatch(),2);
const root=priority.get(60004);
priority.charge(2,priority.state(2).slice);
assert.equal(priority.get(60004),root);
assert.equal(priority.dispatch(),1);
const penalized=make(1,2);
penalized.time(361);fill(penalized);
assert.equal(penalized.state(1).queue,'penalized');
console.log('Free threshold, fault return, slice retention, FIFO and six-minute penalty');
