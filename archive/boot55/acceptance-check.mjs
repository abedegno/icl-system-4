// Compare like-for-like command prefixes at each station. Window boundaries
// are bracketed by successive P2 observations, without interpolation.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const directory=process.argv[2]??new URL('results/acceptance/',import.meta.url);
const load=name=>JSON.parse(readFileSync(typeof directory==='string'?directory+'/'+name+'.json':new URL(name+'.json',directory)));
const round=n=>Number(n.toFixed(4));
function stations(a){
 assert.equal(a.loginTimes.length,32);
 const result=a.loginTimes.map((t,i)=>{
  assert.ok(t>=i*10&&Number.isFinite(t));
  const rows=a.log.filter(r=>r[0]===i);
  let ready=t;
  assert.ok(rows.length);
  for(const [,type,begin,reply,printed] of rows){
   assert.ok(ready<=begin&&begin<=reply&&reply<=printed);
   assert.ok([0,1,2,3].includes(type));
   if(a.adams)assert.ok(begin<2340);
   ready=printed;
  }
  return rows.map(r=>r[1]);
 });
 assert.equal(result.flat().length,a.log.length);
 return result;
}
const maxLag=a=>round(Math.max(...a.loginTimes.map((t,i)=>t-i*10)));
function window(name,reference){
 const a=load(name),jobs=stations(a);
 assert.ok(a.adams&&!!a.runC===(name==='c'));
 jobs.forEach((ids,i)=>assert.deepEqual(ids,reference[i].slice(0,ids.length)));
 assert.deepEqual(a.boundaries.map(b=>b[0]),[480,2340]);
 assert.ok(a.drain>=2340);
 for(const [t,left,right] of a.boundaries){
  assert.ok(left[0]<t&&right[0]>=t);
  assert.ok(right.every((v,i)=>v>=left[i]));
 }
 const [[,lo,hi],[,end,after]]=a.boundaries;
 const bounds=i=>[end[i]-hi[i],after[i]-lo[i]];
 const percent=i=>bounds(i).map(v=>round(v/18.6e9));
 const v=percent(1),s=percent(2);
 const between=a.log.filter(r=>r[3]>=480&&r[3]<2340);
 const [least,most]=bounds(6);
 assert.ok(least<=between.length&&between.length<=most);
 const mix=[0,1,2,3].map(k=>between.filter(r=>r[1]===k).length);
 return {name,seconds:1860,loginsToDrain:a.logins,maxLag:maxLag(a),drain:a.drain,
  replies:between.length,mix,virtual:v,supervisor:s,
  residual:[round(100-v[1]-s[1]),round(100-v[0]-s[0])],
  requests:[3,4,5].map(bounds),lastReply:round(a.log.at(-1)[3])};
}
{
 const full=load('full');
 assert.ok(full.acceptance&&full.stations===32&&full.recursive&&full.withdrawal);
 const reference=stations(full);
 const earlier=JSON.parse(readFileSync(new URL('results/workload/recursive.json',import.meta.url)));
 for(const key of ['seconds','lines','logins','programBytes','totals'])assert.deepEqual(earlier[key],full[key]);
 for(let i=0;i<28;i++){
  const classes=earlier.log.filter(row=>row[0]===i).map(row=>row[1]);
  assert.deepEqual(i<24?reference[i]:reference[i].concat(reference[i+4]),classes);
 }
 const change={virtual:round(full.virtual-earlier.virtual),supervisor:round(full.supervisor-earlier.supervisor),
  run:round((full.byCommand[2]-earlier.byCommand[2])/1e9)};
 // The original ten-second sampler stores the actual observation time.
 const [a,b]=[480,2340].map(t=>full.samples.find(s=>s[0]===t));
 const seconds=b[1]-a[1];
 const pct=k=>round((b[k]-a[k])/(seconds*1e7));
 const interval={from:a[1],to:b[1],virtual:pct(4),supervisor:pct(5),
  replies:full.log.filter(r=>r[3]>=a[1]&&r[3]<b[1]).length};
 assert.equal(full.log.length,1652);
 console.log(JSON.stringify({name:'full',interval,change,maxLag:maxLag(full),lastPrint:full.lastPrint,
  virtual:round(full.virtual*100/full.seconds),supervisor:round(full.supervisor*100/full.seconds)}));
 for(const name of ['window','c'])console.log(JSON.stringify(window(name,reference)));
}
