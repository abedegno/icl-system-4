import {compileArchive} from '../../docs/imp-self.js';
import {instructionNs} from '../../docs/meter.js';
import assert from 'node:assert/strict';
export function profile(m,p){
 const src=Buffer.from(p.toUpperCase());
 const {bytes,log}=compileArchive(src,0x81807e);
 assert.deepEqual(bytes,compileArchive(src).bytes);
 assert.deepEqual(m.cpu.memory.slice(4096,4096+bytes.length),bytes);
 const names=['MAIN','GATE','KEYS','PERM','P3'],index=new Uint16Array(65536);
 let active=0,last=4096;
 for(const row of log.split('\n')){
  const hit=row.match(/^\s*\d+\s+([0-9A-F]{5})\s+(RT|FN\/MAP|END)\s*(\w*)/);
  if(!hit)continue;
  const at=4096+parseInt(hit[1],16);
  index.fill(active,last,at);last=at;
  active=hit[2]==='END'?0:names.push(hit[3])-1;
 }
 index.fill(3,32768);index.fill(1,36864+2300,36864+2500);index.fill(2,36864+2500,36864+2700);
 const cost=names.map(()=>0),counts=cost.slice();
 const {cpu}=m,step=cpu.step.bind(cpu);
 cpu.step=()=>{
  if(cpu.state!==1){
   const i=cpu.state===3?4:index[cpu.pc];
   counts[i]++;
   cost[i]+=instructionNs(cpu.memory[cpu.pc],cpu.memory[cpu.pc+1]);
  }
  step();
 };
 return ()=>{
  assert.equal(cost.reduce((a,b)=>a+b),m.supervisor);
  return names.map((routine,i)=>({routine,steps:counts[i],ns:cost[i]})).filter(r=>r.steps).sort((a,b)=>b.ns-a.ns);
 };
}
