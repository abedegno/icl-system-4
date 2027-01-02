import {trial,Admission,job,timed} from '../../docs/781a/admission.js';
import assert from 'node:assert/strict';
import {Drums} from '../../docs/781a/drums.js';
const d=new Drums(),order=[];
for(const kind of ['write','prepage','demand'])d.request(1,kind,()=>order.push(kind));
d.drain();
assert.deepEqual(order,['demand','prepage','write']);
assert.equal(d.now,45000000);
const probe=new Admission([job()]);
assert.throws(()=>probe.receive(1,'A'),/protocol/);
probe.wake(1);probe.cycle();
for(const s of ['\x80','a'.repeat(80),'\n'])assert.throws(()=>probe.receive(1,s),/protocol/);
const runs=[
 ['reference',{}],['p2',{overlap:true}],['refill',{overlap:true,refill:true}],
 ['selective',timed],['phase',{...timed,phases:[5000000,11300000,18700000]}],
 ['tight',{...timed,core:176}],['wide',{...timed,category:1}],
 ['short',timed,2],['low',timed,24],['high',timed,30],['scripts',timed,32],
 ['elbow',timed,45],['upper',timed,48],['fifty',timed,50],['maximum',timed,55]
];
let reference;
for(const [name,config,n=25] of runs){
 const lines=Array.from({length:n},(_,i)=>String.fromCharCode(33+i));
 const {outputs,...r}=trial(lines,config);
 assert.equal(new Set(outputs).size,n);
 assert.equal(r.peak,Math.min(n,Math.floor(((config.core??201)-1)/(config.category===1?42:16))));
 assert.equal(r.peak,r.roots);
 assert.equal(r.turns,6*n);
 assert.equal(r.translationNs,4630*r.refills+5000*r.turns);
 if(n===25){
  reference??=r;
  for(const k of ['instructions','turns','refills','p1Ns','drum'])assert.equal(r[k],reference[k],k);
 }
 if(name==='selective')assert.ok(r.overlap>0);
 console.log(JSON.stringify({name,...r}));
}
