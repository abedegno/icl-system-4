import {Native} from '../native/machine.mjs';
import {Drums} from '../../docs/781a/drums.js';
import {format} from '../../docs/781a/cold.js';
import {readFileSync} from 'node:fs';
export const media=()=>format(readFileSync('build/781a/rotating.bin'));
export const clock=()=>Date.UTC(1974,2,5,12);
const q=61000;
// The gate presents outstanding transfers to P2 in submission order.
// A chain already started is immutable. New requests replace only the tail.
export class Channel extends Drums {
 chain=[];
 snapshot=[];
 cursor=0;
 decisions=0;
 counts=[0,0,0];
 constructor(machine){
  super();
  this.m=machine;
 }
 request(...args){
  super.request(...args);
  this.counts[this.pending.at(-1).priority]++;
  this.snapshot=this.pending.filter(r=>!this.chain.includes(r));
  this.cursor=0;
  if(this.snapshot.length<2)return;
  if(this.snapshot.length>181)throw Error('Command area exhausted');
  this.m.set(q,this.snapshot.length);
  this.snapshot.forEach(({drum,sector,priority},i)=>{
   this.m.set(q+4+4*i,256*drum+16*sector+priority);
   this.m.set(q+804+4*i,0);
  });
 }
 select(){
  if(!this.pending.length)return;
  // Under overlapping processor/device clocks an enqueue can still be
  // in P2. The selector cannot consume an unpublished command vector.
  if(!this.chain.length&&this.m.get(q)>1)return;
  if(!this.chain.length){
   if(this.snapshot.length===1)this.chain.push(this.snapshot[0]);
   else{
    const size=this.m.get(q+804+4*this.cursor)>>>24;
    if(size<1||size>8||this.cursor+size>this.snapshot.length)throw Error('Bad guest chain');
    this.decisions++;
    for(let i=0;i<size;i++){
     const n=this.m.get(q+804+4*this.cursor++)&0xffffff;
     const r=this.snapshot[n-1];
     if(!this.pending.includes(r)||this.chain.includes(r))throw Error('Bad guest descriptor');
     this.chain.push(r);
    }
   }
  }
  const r=this.chain.shift();
  this.pending.splice(this.pending.indexOf(r),1);
  const wait=((5000000*r.sector-this.phases[r.drum]-this.now)%20000000+20000000)%20000000;
  const begin=this.now+wait;
  this.active={...r,begin,end:begin+5000000};
 }
}
export class Rotating extends Native {
 // Device indication at an instruction boundary. Use the experimental
 // channel 2 entry shared with tape. Do not reinitialise either console.
 indicate(station,bytes){
  if(this.cpu.state!==1||!(this.cpu.scratch[32]&16)||this.cpu.testPending)throw Error('Masked');
  const b=53248+512*station,k=this.get(b+280);
  if(![0,1].includes(station)||!(bytes instanceof Uint8Array)||bytes.length+k>128)
   throw RangeError('Transfer');
  bytes.forEach((byte,i)=>this.cpu.memory[b+16+((this.get(b+4)+k+i)&127)]=byte);
  this.set(b+280,k+bytes.length);
  this.set(62900,1);
  this.cpu.channelInterrupt();
 }
 slices(...args){
  if(!(this.drums instanceof Channel))this.drums=new Channel(this);
  return super.slices(...args);
 }
}
