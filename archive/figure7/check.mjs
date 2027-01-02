import {Checked,clock,media} from './pool.mjs';
import {live} from '../rotating/live.mjs';
import assert from 'node:assert/strict';
const m=new Checked(media(),clock);
const {cpu}=m,step=cpu.step.bind(cpu);
let hits=0,replacements=0,cold=0;
cpu.step=()=>{
 if(cpu.state===2){
  const pc=cpu.pc-36864;
  if(pc===2612)replacements++;
  if(pc===2632)cold++;
  if(pc===2580&&m.get(cpu.regs[2]+972)===cpu.regs[1])hits++;
 }
 step();
};
await live(m,media,Checked);
console.log(JSON.stringify({hits,replacements,cold,...m.observations}));
assert.ok(hits&&cold);
