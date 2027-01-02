// CSR 12-77 behaviour at the script/terminal boundary. No PDP instruction model.
import {Admission,timed} from '../../docs/781a/admission.js';
import {application} from '../../docs/781a/system.js';
import {compile918} from '../../docs/imp-self.js';
import assert from 'node:assert/strict';
const object=compile918(`%begin
%integer i,x
%cycle i=1,1,3
 readsymbol(x)
 write(x,1)
 newline
%repeat
%endofprogram`);
const source=application(object);
const sparse=[...source.pages].filter(([,p])=>p.some(Boolean));
for(const n of [32,48]){
 const stations=Array.from({length:n},(_,i)=>({
   task:1+(i>>4),unit:i%16,id:i+1,ready:0,history:[],script:[33+i,80+i,79-i]
 }));
 const m=new Admission(stations.map(()=>({category:2,pages:new Map(sparse.map(([k,v])=>[k,v.slice()]))})),timed);
 for(const s of stations)m.wake(s.id);
 m.cycle();
 for(const s of stations)s.ready=m.drums.now;
 const log=[];
 for(let round=0;round<3;round++){
  // Barrier is local to this test. Charge one input character at 2.5 cps.
  const input=Math.max(...stations.map(s=>s.ready))+(round===0?0:12e9)+4e8;
  m.drums.advance(input-m.drums.now);m.time(Math.floor(input/1e9));
  for(const s of stations){
   assert.ok(input>=s.ready+4e8);
   m.symbol(s.id,s.script[round]);
  }
  m.cycle();
  for(const s of stations){
   const reason=round===2?2:1;
   const actual=m.output(s.id,reason).split(/\s+/).map(Number);
   assert.deepEqual(actual,s.script.slice(0,round+1));
   const reply=actual.at(-1);
   const chars=String(reply).length+2; // leading space and newline
   s.ready=m.drums.now+chars*1e8;
   log.push({task:s.task,unit:s.unit,input,reply,observed:m.drums.now,printed:s.ready});
  }
 }
 assert.equal(new Set(log.map(r=>r.task+'/'+r.unit)).size,n);
 console.log(JSON.stringify({...m.report(),messages:log.length,first:log[0],last:log.at(-1)}));
}
