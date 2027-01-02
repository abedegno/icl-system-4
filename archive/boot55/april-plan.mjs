// One feasible allocation of the published marginal distributions.
// This produces a reference schedule. No durations are fed to the CPU.
import assert from 'node:assert/strict';
import {histograms} from '../figure7/figure.mjs';
const sum=a=>a.reduce((s,v)=>s+v,0);
let seed=19740422;
function shuffle(a){
 for(let i=a.length-1;i>0;i--){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const j=Math.floor((i+1)*seed/4294967296);
  [a[i],a[j]]=[a[j],a[i]];
 }
 return a;
}
// Preserve integer totals by differencing rounded cumulative values.
function divide(total,weights){
 const all=sum(weights);
 let prev=0,weight=0;
 return weights.map(w=>{
  weight+=w;
  const end=Math.round(total*weight/all),value=end-prev;
  prev=end;
  return value;
 });
}
function spread(name,mean,scale,open){
 const h=histograms.find(h=>h.name===name);
 const bins=h.bins.slice();
 if(h.aboveLast)bins.push({through:open,count:h.aboveLast});
 let low=0;
 const ranges=[];
 for(const {through,count} of bins){
  const hi=through*scale;
  for(let i=0;i<count;i++)ranges.push([low+1,hi,(i+.5)/count]);
  low=hi;
 }
 const target=Math.round(mean*h.n*scale);
 const base=sum(ranges.map(r=>r[0]));
 const span=sum(ranges.map(([a,b])=>b-a));
 const fraction=(target-base)/span;
 assert.ok(fraction>0&&fraction<1);
 const weights=ranges.map(([a,b,x])=>(b-a)*(fraction+(2*x-1)*Math.min(fraction,1-fraction)));
 const values=divide(target-base,weights).map((v,i)=>v+ranges[i][0]).sort((a,b)=>a-b);
 assert.equal(sum(values),target);
 values.forEach((v,i)=>assert.ok(v>=ranges[i][0]&&v<=ranges[i][1]));
 return values;
}
const edit=spread('editMinutes',3.5,60,30);
const compile=spread('compileMinutes',67/60,60);
const sizes=spread('statements',275,1);
const run=spread('runMinutes',158/60,60);
const cpu=spread('runCPUSeconds',6.6,1000);
const other=Array(890).fill(10);
const jobs=[];
for(const [type,times,characters] of [['edit',edit,329*288],['compile',compile,153*100],
 ['run',run,280*1233],['other',other,1652*327-329*288-153*100-280*1233]]){
 const available=times.map((t,i)=>t-(type==='run'?cpu[i]/1000:0));
 const out=divide(characters,available);
 // Use the reported per-class means where available. Give each command
 // at least one input and output line and distribute the residual.
 const count=times.length;
 const input=type==='edit'?329*140:type==='run'?280*31:type==='compile'?153*12:1652*43-329*140-280*31-153*12;
 const inputs=divide(input,available.map(()=>1));
 const inLines=divide((type==='edit'?329*11:type==='run'?280*3:type==='compile'?153:1652*3.5-329*11-280*3-153)-count,inputs);
 const outLines=divide((type==='edit'?329*12:type==='run'?280*27:type==='compile'?153*3:1652*8.5-329*12-280*27-153*3)-count,out);
 times.forEach((seconds,i)=>{
  assert.ok(out[i]>=0&&out[i]<=available[i]*10);
  const job={type,seconds,out:out[i],input:inputs[i],inputLines:1+inLines[i],outputLines:1+outLines[i]};
  assert.ok(job.out>=job.outputLines&&job.input>=job.inputLines);
  if(type==='compile')job.statements=sizes[i];
  if(type==='run')job.cpuMs=cpu[i];
  jobs.push(job);
 });
}
assert.equal(jobs.length,1652);
for(const [key,average] of Object.entries({input:43,out:327,inputLines:3.5,outputLines:8.5})){
 assert.equal(sum(jobs.map(j=>j[key])),1652*average);
}
// Estimated time outside commands fills the balance of each station's
// two hours. Session boundaries and station assignments are conjectural.
const stations=Array.from({length:28},(_,i)=>({station:i+1,busy:0,commands:[]}));
for(const job of shuffle(jobs)){
 const u=stations.reduce((a,b)=>b.busy<a.busy?b:a);
 u.commands.push(job);
 u.busy+=job.seconds;
}
let sessions=0;
for(const u of stations){
 const count=u.station<=24?5:4;
 const gaps=divide(7200-u.busy,Array(u.commands.length).fill(1));
 assert.ok(Math.min(...gaps)>=0);
 let t=0;
 u.commands.forEach((job,i)=>{
  job.session=sessions+1+Math.floor(i*count/u.commands.length);
  job.at=t+gaps[i];
  t=job.at+job.seconds;
 });
 assert.equal(t,7200);
 sessions+=count;
}
assert.equal(new Set(jobs.map(j=>j.session)).size,136);
const busy=sum(stations.map(u=>u.busy));
const summary={sessions,commands:jobs.length,stations:stations.length,commandSeconds:busy,
 activeTerminals:busy/7200,unassignedSeconds:28*7200-busy,runCpuSeconds:sum(cpu)/1000,
 runOutputSeconds:280*1233/10,editTailMinutes:sum(edit.slice(-28))/28/60,
 meanStatements:sum(sizes)/153,shortRuns:run.filter(x=>x<=60).length};
console.log(JSON.stringify(process.argv.includes('--full')?{summary,stations}:summary,null,2));
