// 1300px long side, page 36, crop left=140 top=350. Approximate to 1 frame.
import {Admission,job,timed} from '../../docs/781a/admission.js';
import {compiler} from '../../docs/781a/system.js';
import assert from 'node:assert/strict';
const ordinate=y=>Math.round((584-y)*150/558);
const pixels=[[204,224,296,476],[240,50,76,525],[278,394,498,420],[315,159,213,514],[353,108,175,542]];
for(const [x,f,u,n] of pixels){
 const [free,unallocated,users]=[f,u,n].map(ordinate);
 console.log(JSON.stringify({x,users,free,unallocated,occupied:201-free,granted:201-unallocated,unused:free-unallocated}));
}
function sample(m){
 const samples=[];
 const d=m.drums,advance=d.advance.bind(d);
 let next=1e10;
 d.advance=ns=>{
  // Only device clock changes advance time. Observe P2 counters at the
  // next device boundary, including when the CPU is waiting for a drum.
  advance(ns);
  while(d.now>=next){
   const free=201-m.get(41000);
   let unallocated=201,active=0,pending=0;
   for(let i=1;i<=m.jobs.length;i++){
    const p=m.proc(i);
    if(m.get(p)>=2){
     active++;unallocated-=m.get(p+68);
     if(m.get(p+92))pending++;
    }
   }
   assert.ok(0<=unallocated&&unallocated<=free);
   samples.push({second:next/1e9,lagNs:d.now-next,free,unallocated,active,pending});
   next+=1e10;
  }
 };
 return samples;
}
const line=new Admission(Array.from({length:44},()=>job()),timed);
const terminals=sample(line);
for(let i=1;i<=44;i++)line.wake(i);
line.cycle();
for(let i=1;i<=44;i++)line.receive(i,'A');
line.cycle();
for(let i=1;i<=44;i++)assert.equal(line.output(i),'1 65');
console.log(JSON.stringify({terminals}));
const jobs=new Admission(Array.from({length:25},(_,i)=>compiler(`%begin
write(${i+1},1)
%endofprogram`)),timed);
const compilers=sample(jobs);
assert.ok(jobs.run().every(o=>o.sections[0].length));
console.log(JSON.stringify({compilers}));
