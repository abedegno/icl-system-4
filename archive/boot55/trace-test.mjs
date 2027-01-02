import {Boot55} from '../../docs/781a/boot55.js';
import {format} from '../../docs/781a/cold.js';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {monitor,encode,decode,names} from './trace-monitor.mjs';
assert.equal(names.filter(Boolean).length,32);
for(const gap of [30,31])assert.throws(()=>encode(gap,1,1,0));
assert.throws(()=>decode(Buffer.from([3,1,2,3])));
assert.throws(()=>decode(Buffer.from([3,2,2,3])));
const read=file=>readFileSync('build/boot55/extra/'+file);
const source=read('p2.imp').toString(),image=read('system.bin');
const m=new Boot55(format(image));
let online=0;
const stop=monitor(m,source,image,()=>online);
const send=line=>m.lines(line)[0];
send('USER01');send('DEMO');online=1;
for(const s of ['EDIT(S)','%BEGIN','%INTEGER I,S','%INTEGERARRAY A(0:16383)','S=0','%CYCLE I=0,1,15',
 'A(I*1024)=I','%REPEAT','%CYCLE I=15,-1,0','S=S+A(I*1024)','%REPEAT','WRITE(S,1)','%ENDOFPROGRAM'])assert.equal(send(s),'>');
assert.match(send('.'),/SAVED/);
for(let i=0;i<2;i++){
 assert.match(send('IMP(S,O)'),/SAVED/);
 assert.equal(send('RUN(O)'),' 120\nCOMMAND:');
}
m.waitUntil(m.drums.now+11e9);

send('LOGOUT');online=0;
const admissions=m.get(65576),faults=m.get(65620);
const trace=stop(),rows=decode(trace),counts={};
let last=0;
for(const [id,,p,owner,t,...args] of rows){
 assert.ok(t>=last);last=t;
 counts[id]=(counts[id]??0)+1;
}
assert.ok(Buffer.concat(rows.map(([id,,p,o,t,...w])=>encode(id,p,o,t,w))).equals(trace));
const user=rows.filter(row=>row[2]===1);
const n=id=>user.filter(row=>row[0]===id).length;
const resident=new Map(),durations=[];
for(const [id,,p,,tick] of rows){
 if(id===3){
  assert.ok(!resident.has(p));
  resident.set(p,tick);
 }
 if(id===12){
  assert.ok(resident.has(p));
  durations.push(tick-resident.get(p));
  resident.delete(p);
 }
}
assert.equal(resident.size,0);
assert.equal(n(3),admissions);
const summary={bytes:trace.length,counts,user:{admissions,faults,disc:n(5),drum:n(6),core:n(8),
 coreLimit:user.filter(r=>r[0]===9&&r[5]===1).length},durations,sample:trace.subarray(0,64).toString('hex')};
assert.equal(faults,n(5)+n(6)+n(8)+summary.user.coreLimit);
assert.equal(counts[24],m.get(56560));
assert.equal(counts[7],(counts[5]??0)+(counts[6]??0));
assert.equal(counts[3],counts[4]);
const loads=rows.filter(r=>r[0]===3);
assert.ok(loads.every(r=>r[5]>=r[6]&&r[6]>=1));
assert.equal(loads.reduce((n,r)=>n+r[6],0),counts[25]);
assert.equal(counts[2],counts[3]);
for(const id of [3,4,7,11,12,19,20,24,26,28,32,33,34])assert.ok(counts[id],names[id]);
const masked=monitor(m,source,image,()=>online,0);
send('USER01');
m.waitUntil(m.drums.now+11e9);
assert.deepEqual([...new Set(decode(masked()).map(row=>row[0]))],[33,32,34]);
// Both stations fault on the same compiler instructions. Distinguish
// an already resident frame from a transfer, then run private data.
const pair=new Boot55(format(image));
let signed=0;
const end=monitor(pair,source,image,()=>signed);
pair.lines('USER01','USER02');
pair.lines('DEMO','DEMO');signed=2;
for(const line of ['EDIT(S)','%BEGIN','%INTEGER I,J','J=0','%CYCLE I=1,1,300000','J=J+1','%REPEAT','WRITE(J,1)','%ENDOFPROGRAM']){
 const replies=pair.lines(line,line.replace('300000','300001'));
 assert.deepEqual(replies.slice(0,2),['>','>']);
}
for(const s of ['.','IMP(S,O)'])assert.deepEqual(pair.lines(s,s).slice(0,2),Array(2).fill('SAVED\nCOMMAND:'));
assert.deepEqual(pair.lines('RUN(O)','RUN(O)').slice(0,2),[' 300000\nCOMMAND:',' 300001\nCOMMAND:']);
const dual=decode(end());
const shared=dual.filter(row=>row[0]===8);
const strobes=dual.filter(row=>row[0]===10);
assert.ok(shared.length&&pair.shared>=2);
assert.ok(strobes.length);
assert.ok(shared.every(row=>row[6]&&row[5]%4096===0));
summary.pair={shared:shared.length,strobes:strobes.length,peak:pair.shared};
console.log(JSON.stringify(summary));
