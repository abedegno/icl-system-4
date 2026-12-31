// Independent flat control. Probe the buffer before entering the compiler.
// Never change the paged guest or its installed image.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compilerSeed,start,sourceBytes} from './docs/imp-self.js';
import {base,file,gla} from './docs/imp-object.js';
import {listingCall} from './docs/imp-debug.js';
function tail(spot,marker){
 const bytes=sourceBytes(readFileSync('docs/basefs.txt','utf8'));
 const {cpu,v}=start(compilerSeed(),8388608);
 if(spot)cpu.memory.fill(marker,spot,spot+28);
 v.setUint32(3404,8000000);
 v.setUint32(gla+3072+46*4,file);
 v.setUint32(gla+3072+27*4,0x81007e);
 v.setUint32(file,bytes.length+24);
 v.setUint32(file+4,24);
 cpu.memory.set(bytes,file+24);
 while(!cpu.done && cpu.pc!==base+1500 && cpu.steps<5000000){
   if(cpu.pc===base+1512 && listingCall(cpu,v))continue;
   if(cpu.pc===base+1400){
     const p=cpu.regs[11]+64;
     if(v.getUint32(p)===2 && v.getUint32(p+8)===108){
       assert.equal(v.getUint32(p+4),28);
       const at=v.getUint32(p+12);
       return {at,data:Buffer.from(cpu.memory.slice(at,at+28))};
     }
   }
   cpu.step();
 }
 throw Error('Missing GLAP write');
}
const {at}=tail();
const a=tail(at,0x55),b=tail(at,0xaa);
assert.equal(a.at,b.at);
export const residue=Array.from(a.data.keys()).filter(i=>a.data[i]!==b.data[i]).map(i=>108+i);
console.log('BASEFS GLAP bytes retaining the marker',residue);
assert.deepEqual(residue,[132,133,134,135]);
for(const i of residue){
 assert.equal(a.data[i-108],0x55);
 assert.equal(b.data[i-108],0xaa);
}
