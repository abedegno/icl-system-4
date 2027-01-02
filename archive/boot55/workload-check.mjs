// Reconcile the recursive trial with its control and Report 7 Table 6.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=name=>readFileSync(new URL('results/'+name,import.meta.url),'utf8');
const a=JSON.parse(read('workload/recursive.json'));
const b=JSON.parse(read('categories/withdrawal.json'));
assert.ok(a.withdrawal&&a.recursive&&a.paced&&!a.variant);
for(const key of ['stations','lines','programBytes','out','logins','totals','seconds'])
 assert.deepEqual(a[key],b[key]);
for(let station=0;station<28;station++){
 const script=r=>r.log.filter(row=>row[0]===station).map(row=>row[1]);
 assert.deepEqual(script(a),script(b));
 assert.equal(script(a).filter(type=>type===2).length,10);
}
const skimp=read('workload/skimp.jsonl').trim().split('\n').map(s=>JSON.parse(s));
assert.deepEqual(skimp.map(r=>r.statements),[267,99,184,339,473]);
const sum=xs=>xs.reduce((x,y)=>x+y,0);
const round=x=>Number(x.toFixed(3));
const statements=sum(skimp.map(x=>x.statements)),ns=sum(skimp.map(x=>x.ns));
const historical=51*60;
const gap=historical-a.virtual;
const table6=[8,24,61,7].map((share,i)=>{
 const estimated=historical*share/100,measured=a.byCommand[i]/1e9;
 return {estimated,measured:round(measured),gap:round(estimated-measured)};
});
assert.ok(Math.abs(sum(table6.map(x=>x.gap))-a.byCommand[4]/1e9-gap)<.003);
const runShare=seconds=>round(100*(seconds-a.byCommand[2]/1e9)/gap);
console.log(JSON.stringify({statements,seconds:round(ns/1e9),rate:round(1e9*statements/ns),
 table6,otherSeconds:round(a.byCommand[4]/1e9),gap:round(gap),runShareTable:runShare(table6[2].estimated),
 runShareText:runShare(280*6.6),extraVirtual:round(a.virtual-b.virtual)}));
