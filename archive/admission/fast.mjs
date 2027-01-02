import {Admission,job,timed} from '../../docs/781a/admission.js';
import {Channel} from '../rotating/machine.mjs';
import {compileArchive} from '../../docs/imp-self.js';
import {put} from '../../docs/resident.js';
import deck from '../../docs/781a/deck.js';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const fast=readFileSync(new URL('../rotating/fast.imp',import.meta.url),'ascii');
const p=deck.p.replace('%routine move(',fast+'\n%routine move(')
 .replace('*BAL_15,2300(12)',`*BAL_15,2300(12)
 fast %if integer(61000)>1
 integer(61000)=0
 *BAL_15,2340(12)`);
const program=compileArchive(Buffer.from(p.toUpperCase()));
class Ordered extends Admission{
 constructor(jobs){
  super(jobs,{...timed,program});
  this.drums=new Channel(this);
  const submit=this.drums.request.bind(this.drums);
  this.drums.request=(...args)=>{this.issued++;submit(...args)};
  put(this.cpu.memory,this.unit.perm+2340,' BCR 15,15');
 }
 receive(){throw Error('FAST uses the line buffer area. Use a single symbol.')}
 device(off){
  if(off===2340){
   this.sync();
   if(this.fence){
    while(!this.fence.done){this.fences++;this.drums.wait()}
    this.fence=null;
    if(this.drums.active||this.drums.pending.length)this.overlap++;
   }
  }
  super.device(off);
 }
 transfer(req,perform){
  this.sync();
  const {op,p,slot,site,addr}=req,d=this.drums;
  assert.ok(!this.fence&&op<5&&site<=this.real);
  if(op<=3)while(this.busyFrames.has(addr)){this.fences++;d.wait()}
  if(op===1)return perform();
  while(d.active?.site===site||d.pending.some(r=>r.site===site)){this.fences++;d.wait()}
  if(op!==4&&slot!==p+128&&addr!==221184)return super.transfer(req,perform);
  // Let P2 publish the chain before the hardware gate waits on this order.
  const fence=this.fence={done:false};
  d.request(site,op===3?'write':'demand',()=>{perform();fence.done=true});
 }
}
for(const n of [5,25,55]){
 const jobs=Array.from({length:n},()=>job());
 const reference=new Admission(jobs,timed);
 for(let i=1;i<=n;i++)reference.wake(i);
 reference.cycle();
 for(const c of [32,10]){
  for(let i=1;i<=n;i++)reference.symbol(i,c===10?10:c+i);
  reference.cycle();
 }
 const m=new Ordered(Array.from({length:n},()=>job()));
 for(let i=1;i<=n;i++)m.wake(i);
 m.cycle();
 for(const c of [32,10]){
  for(let i=1;i<=n;i++)m.symbol(i,c===10?10:c+i);
  m.cycle();
 }
 for(let i=1;i<=n;i++){
  assert.equal(m.output(i),'1 '+(32+i));
  assert.equal(m.output(i),reference.output(i));
 }
 for(const k of ['turns','refills','drum','p1Ns','instructions'])assert.equal(m.report()[k],reference.report()[k]);
 const {decisions,counts,chain,history}=m.drums;
 assert.ok(decisions>0&&!chain.length&&!m.fence);
 assert.equal(counts.reduce((a,b)=>a+b),history.length);
 console.log(JSON.stringify({...m.report(),decisions,counts,reference:reference.report()}));
}
