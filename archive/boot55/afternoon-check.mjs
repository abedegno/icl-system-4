// Independently check the command, output, timing and category totals.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {transitions} from './report7.mjs';
import {categories} from '../mps74/table.mjs';
const sum=a=>a.reduce((s,x)=>s+x,0);
const mean=a=>sum(a)/a.length;
const round=n=>+n.toFixed(3);
// The Report 4 graph splits into two components. Find all possible
// successors of a freshly logged-in station without assuming frequencies.
const reachable=new Set([1]);
for(const i of reachable){
 for(const j of categories[i-1].slice(6,10))if(j)reachable.add(j);
}
const missing=categories.map(row=>row[0]).filter(i=>!reachable.has(i));
assert.deepEqual(missing,[2,3,4]);
for(const file of process.argv.slice(2)){
 const a=JSON.parse(readFileSync(file)),stations=a.stations??28;
 assert.equal(a.logins,136);
 assert.equal(a.lines,1652+12*329+3*136);
 assert.equal(a.programBytes,280*1233);
 assert.ok(a.seconds>=7200&&a.lastPrint<=a.seconds);
 assert.ok(a.virtual+a.supervisor<=a.seconds+.005);
 const rows=[[],[],[],[]],available=Array(stations).fill(0);
 for(const [i,type,first,reply,printed] of a.log){
  assert.ok(i>=0&&i<stations&&available[i]<=first&&first<=reply&&reply<=printed);
  available[i]=printed;
  rows[type].push([reply-first,printed-first]);
 }
 assert.deepEqual(rows.map(r=>r.length),[329,153,280,890]);
 assert.ok(available.every(t=>t>0));
 const tx=a.transitions;
 assert.equal(tx.length,400);
 const matrix=categories.map(([k])=>tx.slice((k-1)*20,k*20));
 const total=sum(tx);
 assert.equal(tx[13],136);
 const executive=sum(missing.map(i=>sum(matrix[i-1])));
 if(a.demons)assert.ok(matrix[1][1]>0);
 else assert.equal(executive,0);
 assert.ok(total>0);
 for(const [i,row] of matrix.entries())row.forEach((count,j)=>{
  if(count)assert.ok(categories[i].slice(6,10).includes(j+1),'Unexpected transition '+(i+1)+' to '+(j+1));
 });
 const percent=x=>round(100*x/a.seconds);
 const late=a.samples.filter(([t,now])=>now-t>=10);
 const byClass=rows.map(r=>[0,1].map(k=>round(mean(r.map(row=>row[k])))));
 const graph=a.demons?{executive,executivePercent:round(100*executive/total),
  repeat2:matrix[1][1],repeat17:matrix[16][16],requests:a.requests}:
  {missing,unreachableShare:round(sum(missing.map(i=>transitions[i-1])))};
 const result={file,stations,...graph,seconds:round(a.seconds),lastPrint:round(a.lastPrint),
  printedByTwoHours:a.log.filter(r=>r[4]<=7200).length,
  user:percent(a.virtual),supervisor:percent(a.supervisor),residual:percent(a.seconds-a.virtual-a.supervisor),
  drumRequestsPerSecond:round(sum(a.requests)/a.seconds),cpuPerCommand:round(a.virtual/1652),
  elapsedToReplyAndPrint:byClass,samples:a.samples.length,late:late.length,
  transitions:total,diagonalPercent:round(100*sum(matrix.map((row,i)=>row[i]))/total),
  byCategory:matrix.map((r,i)=>[i+1,round(sum(r)*100/total),transitions[i]])};
 if(a.samples[0]?.length===11)result.meanWaiting=Array.from({length:5},(_,k)=>round(mean(a.samples.map(row=>row[6+k]))));
 if(a.recursive){
  for(const counters of [a.roles,a.byCommand]){
   assert.equal(counters.length,5);
   assert.ok(counters.every(t=>Number.isFinite(t)&&t>0));
   assert.equal(sum(counters)/1e9,a.virtual);
  }
  result.roleSeconds=a.roles.map(t=>round(t/1e9));
  result.commandSeconds=a.byCommand.map(t=>round(t/1e9));
  result.commandMeans=rows.map((r,i)=>round(a.byCommand[i]/1e9/r.length));
  result.calls=sum(a.log.filter(r=>r[1]===2).map(([station])=>{
   const n=1+(station>=28?station-4:station)%6;
   return (128*4**n-120*2**n+9*n+37)/3;
  }));
  assert.ok(Number.isInteger(result.calls));
 }
 console.log(JSON.stringify(result));
}
