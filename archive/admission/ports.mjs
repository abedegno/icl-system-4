// Observe physical addresses after translation without changing the mappings.
import {Session,media,clock} from '../figure7/pool.mjs';
import {program} from '../figure7/trial.mjs';
import assert from 'node:assert/strict';
const m=new Session(media(),clock);
const cpu=m.cpu,step=cpu.step.bind(cpu),paging=cpu.paging;
const touch=paging.touch?.bind(paging);
const ports=Array.from({length:30},(_,i)=>i<10?30+i:44+i);
let mapped=new Set(),read=new Set(),write=new Set(),peak=0;
paging.touch=(at,w)=>{
 touch?.(at,w);
 const f=at>>>12;
 if(ports.includes(f))(w?write:read).add(f);
};
cpu.step=()=>{
 if(cpu.state===2&&cpu.pc===36864+2426){
  let here=0;
  for(let i=0;i<30;i++){
   const frame=m.traceFrame(140+i);
   if(frame===ports[i]){mapped.add(frame);here++}
  }
  peak=Math.max(peak,here);
 }
 step();
};
function snap(stage){
 const sorted=x=>[...x].sort((a,b)=>a-b);
 console.log(JSON.stringify({stage,peak,mapped:sorted(mapped),read:sorted(read),write:sorted(write)}));
 read.clear();write.clear();
}
m.operator('AUTO');m.lines('GUEST1','GUEST4');m.lines('DEMO','DEMO');
snap('login');
for(const line of ['EDIT(S)',...program(50,1),'.'])m.lines(line,line);
snap('edit');
for(const msg of m.lines('IMP(S,O)','IMP(S,O)'))assert.match(msg,/SAVED/);
snap('compile');
for(const msg of m.lines('RUN(O)','RUN(O)'))assert.match(msg,/43\nCOMMAND:/);
snap('run');
assert.equal(peak,30);assert.deepEqual([...mapped].sort((a,b)=>a-b),ports);
