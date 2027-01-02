import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const read=id=>JSON.parse(readFileSync(new URL('results/'+id+'.json',import.meta.url)));
const range=n=>Array.from({length:n},(_,i)=>i+1);
for(const id of [6,25,55,'blocks','serial','short']){
 const trial=read(id),c=trial.compile;
 assert.deepEqual(trial.answers,range(c.users));
 assert.equal(trial.login.locked,Math.ceil(c.users/14));
 assert.equal(c.locked,0);
 assert.equal(c.requests.reduce((a,b)=>a+b),c.drum);
 assert.equal(trial.profile.reduce((s,r)=>s+r.ns,0),c.p2p3Ns);
 assert.ok(c.refs.every(n=>n>1&&n<=c.peak));
 assert.ok(c.peak<c.users||c.users===6);
}
for(const [control,trial] of [[55,'short'],[6,'blocks'],[6,'serial']]){
 const a=read(control),b=read(trial);
 assert.deepEqual(a.answers,b.answers);
 for(const metric of ['instructions','p1Ns','turns','dispatches','entries'])
  assert.equal(a.compile[metric],b.compile[metric],trial+' '+metric);
}
for(const id of ['driver','stagger','small']){
 const d=read(id);
 const n=id==='driver'?16:32;
 assert.deepEqual(d.answers,range(n));
 assert.equal(d.core,id==='small'?137:201);
 assert.equal(d.real,id==='small'?1024:1536);
 if(n===32)assert.deepEqual(d.log[0].times,range(n).map(x=>(x-1)*10));
 assert.equal(d.log.find(x=>x.prompt==='COMMAND:').delay,n===32?8.4:14.4);
}
console.log('Timing controls and station schedules verified');
