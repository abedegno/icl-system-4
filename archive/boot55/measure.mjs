// Report 4's six streams, on the same 1 MiB 55-station pack. Bound the
// interval by the NIGHT order and return to wait. No input during drain.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {format} from '../../docs/781a/cold.js';
import {Boot55} from '../../docs/781a/boot55.js';
const m=new Boot55(format(readFileSync('build/boot55/system.bin')));
const owners=Array.from({length:6},(_,i)=>'USER0'+(i+1));
m.lines(...owners);
const send=text=>m.lines(...owners.map(()=>text)).slice(0,6);
for(const text of ['DEMO','EDIT(S)','%BEGIN','WRITE(75,1)','%ENDOFPROGRAM','.','EDIT(J)','IMP(S,O)','RUN(O)','.','DETACH(J)','LOGOUT'])send(text);
let frames=0,sites=0,peak=0,dispatch=0;
m.observe=()=>{
 frames=Math.max(frames,m.get(41000));
 sites=Math.max(sites,m.get(40996));
 peak=Math.max(peak,m.get(63364));
 dispatch++;
};
const initial={...m.cost,now:m.drums.now,steps:m.cpu.steps};
m.operator('NIGHT');
m.observe=null;
const seconds=(m.drums.now-initial.now)/1e9;
const user=(m.cost.virtual-initial.virtual)/1e9,supervisor=(m.cost.supervisor-initial.supervisor)/1e9;
const result={seconds,steps:m.cpu.steps-initial.steps,user,supervisor,idle:seconds-user-supervisor,
 virtualPercent:100*user/seconds,busyPercent:100*(user+supervisor)/seconds,
 jobsPerSecond:6/seconds,drumTransfers:m.drums.history.length,dispatch,peak,frames,sites};
assert.equal(peak,6);
assert.equal(m.get(63364),0);
assert.ok(result.idle>=0);
m.lines(...owners);send('DEMO');
for(const s of send('LIST(JOBOUT)'))assert.match(s,/ 75\nCOMMAND:$/);
console.log(JSON.stringify(result,null,2));
