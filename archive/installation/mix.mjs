// Report 7 table 6. Counts only. Local sequence, programs and think times.
import {Rotating,media,clock} from './machine.mjs';
import {instructionNs} from '../../docs/meter.js';
import assert from 'node:assert/strict';
const m=new Rotating(media(),clock);
assert.equal(m.operator('AUTO'),'AUTO');
m.lines('GUEST1','GUEST4');m.lines('DEMO','DEMO');
const weights=[329,153,280,890],n=Number(process.argv[2]||50);
assert.ok(Number.isInteger(n)&&n>=32&&n<=1652);
const quota=weights.map(w=>n*w/1652),remaining=quota.map(Math.floor);
for(const i of [0,1,2,3].sort((i,j)=>quota[j]%1-quota[i]%1).slice(0,n-remaining.reduce((a,b)=>a+b)))remaining[i]++;
const rows=weights.map(()=>[0,0,0]);
const ns=[0,0,0,0,0],{cpu}=m,stepCPU=cpu.step.bind(cpu);
const first=cpu.steps,begin=m.drums.now;
let faults=0;
cpu.step=()=>{
 const state=cpu.state,previous=cpu.steps;
 stepCPU();
 if(cpu.pageFault)faults++;
 if(cpu.steps!==previous)ns[state]+=instructionNs(cpu.opcode,cpu.operandByte);
};
let next=0;
while(remaining.some(Boolean)){
 const t=next++%4;
 if(!remaining[t])continue;
 const paired=remaining[t]>=2,step=m.cpu.steps,ns=m.drums.now;
 for(const line of [['EDIT(S)','%BEGIN','WRITE(37,1)','%ENDOFPROGRAM','.'],['IMP(S,O)'],['RUN(O)'],['FLIST']][t]){
  const result=m.lines(line,paired?line.replace('37','61'):null);
  if(t===2)assert.deepEqual(result,[' 37\nCOMMAND:',paired?' 61\nCOMMAND:':'']);
  if(t===1)for(const out of result.slice(0,paired?2:1))assert.match(out,/SAVED/);
 }
 const k=paired?2:1;
 remaining[t]-=k;
 rows[t][0]+=k;rows[t][1]+=m.cpu.steps-step;rows[t][2]+=m.drums.now-ns;
}
console.log('Edit, IMP, RUN, FLIST. Commands, processor steps, virtual drum elapsed ns',rows);
console.log('FAST decisions',m.drums.decisions,'priorities',m.drums.counts);

assert.equal(rows.reduce((sum,[count])=>sum+count,0),n);
assert.equal(rows.reduce((sum,[,steps])=>sum+steps,0),cpu.steps-first);
const total=m.drums.now-begin+ns[2]+ns[3]+ns[4];
console.log({ns,total,waitAndResidual:total-ns.reduce((a,b)=>a+b),faults});
console.log('P2 completion counters including login',m.get(62912),m.get(62916));
