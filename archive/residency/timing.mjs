// Table 1 covers only these samples. Keep computed estimates separate.
import {instructionNs} from '../../docs/meter.js';
import assert from 'node:assert/strict';
export const samples=[
 ['LR',0x18,0,800],['L',0x58,0,1650],['ST',0x50,0,1250,1470],
 ['STM',0x90,7,6130],['A',0x5a,0,1930],['AR',0x1a,0,1090],
 ['MR',0x1c,0,5450],['MVC',0xd2,15,12090],['BALR',5,0,1790],
 ['BC',0x47,0,1440,1670],['BCR',7,0,1310],['ADR',0x2a,0,3220],['MDR',0x2c,0,11040]
];
export function meter(cpu){
 const classify=new Map();
 for(const [name,op,arg,a,b=a] of samples){
  assert.equal(instructionNs(op,arg),(a+b)/2,name);
  classify.set(op,[name,(b-a)/2]);
 }
 const start=[cpu.store.cycles,cpu.store.overlaps,cpu.store.stalls];
 const buckets={sample:0,midpoint:0,estimate:0,fallback:0};
 const freq=new Float64Array(256),time=new Float64Array(256);
 let spread=0;
 return {
  add(op,arg,ns){
   const item=classify.get(op);
   freq[op]++;time[op]+=ns;
   let k='fallback';
   if(item){
    k=item[1]?'midpoint':'sample';
    spread+=item[1];
   }
   if(op===0x98||(op===0x90&&(((arg&15)-(arg>>4))&15)!==7)||(op===0xd2&&arg!==15))k='estimate';
   buckets[k]+=ns;
  },
  report(){
   const counters=[cpu.store.cycles,cpu.store.overlaps,cpu.store.stalls].map((x,i)=>x-start[i]);
   const operations=Array.from(freq,(n,i)=>[i.toString(16).padStart(2,'0'),n,time[i]]).filter(x=>x[1]).sort((a,b)=>b[2]-a[2]);
   return {buckets,spread,counters,operations};
  }
 };
}
