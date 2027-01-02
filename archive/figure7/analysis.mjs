import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {report} from './figure.mjs';
import {budget} from './layout.mjs';
const read=n=>readFileSync(new URL('results/'+n,import.meta.url),'utf8');
const json=n=>JSON.parse(read(n+'.json'));
const lines=n=>read(n+'.jsonl').trim().split('\n').map(s=>JSON.parse(s));
const sum=a=>a.reduce((x,y)=>x+y,0);
assert.deepEqual(json('figure'),report);
const sensitivity=report.histograms.map(h=>{
 const lower=sum(h.bins.map((b,i)=>b.count*(i?h.bins[i-1].through:0)))+h.aboveLast*h.bins.at(-1).through;
 const upper=h.aboveLast?null:sum(h.bins.map(b=>b.count*b.through));
 return [h.name,lower/h.n,upper===null?null:upper/h.n];
});
const scale=lines('scale'),large=lines('large'),demand=lines('demand');
assert.equal(scale.length,8);assert.equal(large.length,3);assert.equal(demand.length,6);
for(const row of large){
 const ref=scale.find(x=>x.size===row.size);
 assert.deepEqual(row.sizes,ref.sizes);assert.equal(row.steps,ref.steps);
 assert.equal(row.run.output,' '+(row.size-7)*row.cycles+'\nCOMMAND:');
}
assert.match(scale[5].compile.output,/TOO LARGE/);
const experiments={};
for(const name of ['mix','advance','fixed','tail']){
 const r=experiments[name]=json(name);
 assert.equal(sum(r.cpu)+r.wait,r.total);
 assert.equal(sum(r.times),r.cpu[1]);
 assert.deepEqual(r.counts,[10,5,8,27]);
 assert.equal(r.share,100*r.cpu[1]/r.total);
}
const {fixed,tail,mix,advance}=experiments;
assert.deepEqual(fixed.conversions,tail.conversions);
assert.deepEqual(fixed.times,tail.times);
assert.deepEqual(mix.times,advance.times);
assert.equal(fixed.wait,tail.wait);
assert.equal(sum(tail.pairs.flat().map(a=>a[0]))/5,275);
const timing=r=>{
 const {loads,turns}=r.conversions;
 // Conditional serial replacement of a hit by a refill. No charge to
 // the guest clock. Do not equate JS proxy calls to hardware demands.
 return {loads,turns,refillDeltaNs:loads*(4750-120),turnNs:turns*5000};
};
const fast=lines('fast');
assert.equal(fast.length,5);
for(const x of fast){
 assert.equal(x.trial.times[1],fast[0].trial.times[1]);
 assert.equal(x.completed,x.issued);assert.equal(sum(x.unit),x.issued);
 assert.equal(sum(x.priority),x.issued);assert.equal(sum(x.sectors),x.issued);
 assert.equal(x.trial.wait,x.drained+x.waiting);
 assert.equal(x.ops['8'][0],x.ops['9'][0]);
 assert.equal(x.ops['82'][0],x.pre*2);
}
assert.ok(fast.at(-1).unit.every(n=>n>0));
const observed=JSON.parse(read('pool.txt').trim().split('\n').at(-1));
assert.equal(observed.dispatches,observed.refresh+observed.unchanged+observed.added);
const hits=json('recovery').hits;
assert.equal(Object.keys(hits).filter(n=>hits[n]['S#READ counted ascii']).length,2);
assert.ok(Object.values(hits).every(rec=>Object.keys(rec).every(s=>!/(direct|offsets)$/.test(s))));
assert.equal(read('read.txt').match(/RETURN CODE 0/g).length,5);
for(const [suite,n] of [['guest',34],['pool-tests',7]]){
 const text=read(suite+'.txt');
 assert.equal(text.match(/^ok /gm).length,n);
 assert.ok(text.includes('# fail 0'));
}
console.log(JSON.stringify({budget,sensitivity,timing:timing(tail),phases:fast.map(r=>r.trial.total),loopSeconds:demand.map(r=>r.run.times[1]/1e9)},null,2));
