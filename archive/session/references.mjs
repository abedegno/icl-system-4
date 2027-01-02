// Observe the marker word immediately after the last key BAL in EXECUTE.
// Grouped keys collapse accesses to the same physical frame by different users.
import assert from 'node:assert/strict';
export function references(bytes,m){
 const returns=[];
 for(let i=0;i+4<=bytes.length;i+=2)
  if(bytes.readUInt32BE(i)===0x45f0c9c4)returns.push(4096+i+4);
 assert.equal(returns.length,m.traceFrame?3:2);
 const frames=new Map(),pc=returns.at(-1);
 let used=0,replaced=0,observations=0;
 return {
  order(){
   const f=m.get(41036);
   if(frames.delete(f))replaced++;
   if(m.get(41064))frames.set(f,m.get(41032));
  },
  inspect(at){
   if(at!==pc)return;
   observations++;
   if((m.get(2024)&12)&&frames.delete(m.get(2020)))used++;
  },
  report(){
   assert.ok(observations>0);
   let resident=0;
   for(const [frame,slot] of frames)if(m.get(slot+8)===frame)resident++;
   return {pc,observations,used,replaced,detached:frames.size-resident,resident};
  }
 };
}
