// Report 4's six streams, on the same 1 MiB 55-station pack. Bound the
// interval by the NIGHT order and return to wait. No input during drain.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {format} from '../../docs/781a/cold.js';
import {Boot55} from '../../docs/781a/boot55.js';
const iterations=Number(process.argv.slice(2).find(s=>!s.startsWith('--'))??0);
assert.ok(Number.isInteger(iterations)&&iterations>=0&&iterations<=10000000);
const source=iterations?['%INTEGER I,S','S=0','%CYCLE I=1,1,'+iterations,' S=S+1','%REPEAT','WRITE(S,1)']:['WRITE(75,1)'];
const m=new Boot55(format(readFileSync('build/boot55/system.bin')));
const owners=Array.from({length:6},(_,i)=>'USER0'+(i+1));
m.lines(...owners);
const send=text=>m.lines(...owners.map(()=>text)).slice(0,6);
for(const text of ['DEMO','EDIT(S)','%BEGIN',...source,'%ENDOFPROGRAM','.','EDIT(J)','IMP(S,O)','RUN(O)','.','DETACH(J)','LOGOUT'])send(text);
const notify=process.argv.includes('--chain')?(await import('./notifications.mjs')).notifications(m):null;
const profile=process.argv.includes('--profile')?(await import('./profile.mjs')).instrument(m):null;
let frames=0,sites=0,peak=0,dispatch=0;
m.observe=proc=>{
 profile?.sample(proc);
 frames=Math.max(frames,m.get(41000));
 sites=Math.max(sites,m.get(40996));
 peak=Math.max(peak,m.get(63364));
 dispatch++;
};
const initial={...m.cost,now:m.drums.now,steps:m.cpu.steps};
m.operator('NIGHT');
m.observe=null;
profile?.stop();
const seconds=(m.drums.now-initial.now)/1e9;
const user=(m.cost.virtual-initial.virtual)/1e9,supervisor=(m.cost.supervisor-initial.supervisor)/1e9;
const result={seconds,steps:m.cpu.steps-initial.steps,user,supervisor,idle:seconds-user-supervisor,
 virtualPercent:100*user/seconds,busyPercent:100*(user+supervisor)/seconds,
 jobsPerSecond:6/seconds,drumTransfers:m.drums.history.length,dispatch,peak,frames,sites};
if(notify)result.notifications=notify();
assert.equal(peak,6);
assert.equal(m.get(63364),0);
assert.ok(result.idle>=0);
m.lines(...owners);send('DEMO');
for(const s of send('LIST(JOBOUT)'))assert.ok(s.endsWith(' '+(iterations||75)+'\nCOMMAND:'),s);
if(profile)Object.assign(result,profile.report(result,iterations));
console.log(JSON.stringify(result,null,2));
