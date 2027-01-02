import {Session,media,clock} from '../residency/machine.mjs';
import {compileArchive} from '../../docs/imp-self.js';
import {instructionNs} from '../../docs/meter.js';
import assert from 'node:assert/strict';
export function program(size,cycles){
 // Count each directive, declaration, assignment and loop delimiter once.
 const a=['%BEGIN','%INTEGER I,X','X=0','%CYCLE I=1,1,'+cycles];
 const body=Array(size-7).fill('X=X+1');
 while(body.length)a.push(body.splice(0,10).join(';'));
 a.push('%REPEAT','WRITE(X,1)','%ENDOFPROGRAM');
 assert.equal(a.join(';').split(';').length,size);
 return a;
}
export function meter(m,overlap=false){
 const cpu=m.cpu,step=cpu.step.bind(cpu),ns=[0,0,0,0,0];
 let faults=0,visits=0;
 cpu.step=()=>{
  const before=cpu.steps,state=cpu.state;
  if(state===2&&cpu.pc===36864+2426)visits++;
  step();
  if(cpu.pageFault)faults++;
  if(before!==cpu.steps){
   const cost=instructionNs(cpu.opcode,cpu.operandByte);
   ns[state]+=cost;
   if(overlap&&state!==1)m.drums.advance(cost);
  }
 };
 return fn=>{
  const base=ns.slice(),start=cpu.steps,t=m.drums.now,f=faults,v=visits;
  const output=fn();
  const times=ns.map((x,i)=>x-base[i]);
  const total=m.drums.now-t+(overlap?0:times[2]+times[3]+times[4]);
  const wait=total-times.reduce((a,b)=>a+b);
  assert.ok(wait>=0);
  return {output,times,wait,total,steps:cpu.steps-start,faults:faults-f,visits:visits-v};
 };
}
import {format} from '../../docs/781a/cold.js';
import {readFileSync} from 'node:fs';
export function login(large=false){
 const m=new Session(large?format(readFileSync('build/781a/figure7.bin')):media(),clock);
 m.operator('AUTO');m.lines('GUEST1','GUEST4');m.lines('DEMO','DEMO');
 return m;
}
export function exercise(size,cycles,mode){
 const lines=program(size,cycles);
 const source=Buffer.from(lines.join('\n')+'\n');
 const {steps,sizes}=compileArchive(source);
 const row={size,cycles,bytes:source.length,lines:lines.length,steps,sizes,mode};
 if(mode==='flat')return row;
 const m=login(mode==="large"),record=meter(m,mode==='overlap');
 row.edit=record(()=>{
  for(const cmd of ['EDIT(S)',...lines])assert.match(m.lines(cmd,null)[0],/>$/);
  return m.lines('.',null)[0];
 });
 row.compile=record(()=>m.lines('IMP(S,O)',null)[0]);
 if(row.compile.output.includes('OBJECT TOO LARGE'))return row;
 assert.match(row.compile.output,/SAVED/);
 row.run=record(()=>m.lines('RUN(O)',null)[0]);
 assert.equal(row.run.output,' '+((size-7)*cycles)+'\nCOMMAND:');
 return row;
}
