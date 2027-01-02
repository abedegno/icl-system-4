import {readFileSync,existsSync} from 'node:fs';
import assert from 'node:assert/strict';
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8');
const register=read('REGISTER.md');
const rows=[...register.matchAll(/^\| ([A-Z]\d\d) \| (Run|Review|Blocked) \| (.*) \|$/gm)];
const expected=Object.entries({T:10,E:15,V:15,I:10,S:10,F:10,D:8,W:10,A:7,H:5})
 .flatMap(([prefix,n])=>Array.from({length:n},(_,i)=>prefix+String(i+1).padStart(2,'0')));
assert.deepEqual(rows.map(r=>r[1]),expected);
for(const row of rows){
 const matches=[...row[3].matchAll(/\]\(([^)#]+)/g)];
 assert.ok(matches.length,row[1]);
 for(const [,path] of matches)assert.ok(existsSync(new URL(path,import.meta.url)),path);
}
for(const state of ['Run','Review','Blocked'])console.log(state,rows.filter(r=>r[2]===state).length);
const sum=xs=>xs.reduce((a,b)=>a+b,0);
const runs={};
for(const name of ['baseline','resident','harvest','markers','overlap','spread','arithmetic','full']){
 const x=runs[name]=JSON.parse(process.argv.includes('--fresh')?readFileSync('build/residency/'+name+'.json'):read('results/'+name+'.json'));
 assert.deepEqual(x.mix,name==='full'?[329,153,280,890]:[10,5,8,27]);
 assert.equal(sum(x.groups),x.steps);
 assert.equal(sum(x.domains),x.ns[1]);
 assert.equal(sum(x.routines.map(r=>r.ns)),x.ns[2]);
 assert.equal(sum(x.ns)+x.blocked+x.barriers,x.total);
 assert.equal(x.residual,0);
 if(x.byCommand){
  x.ns.forEach((v,i)=>assert.equal(sum(x.byCommand.map(r=>r[i])),v));
  for(const [i,j,count] of x.transitions)assert.ok(i>=1&&i<=20&&j>=1&&j<=20&&count>0);
 }
 if(x.sample){
  assert.ok(x.sample.count>0);
  for(const [min,total,max] of x.sample.rows)assert.ok(min*x.sample.count<=total&&total<=max*x.sample.count);
  assert.equal(x.channel.checks,0);
 }
 if(x.traffic){
  const t=x.traffic;
  assert.equal(sum(t.requests),sum(t.sectors));
  assert.equal(sum(t.requests),sum(t.byDevice));
  assert.equal(sum(t.incoming),x.opcounts[1]+x.opcounts[2]);
  assert.equal(t.requests[1],t.incoming[1]);
 }
 console.log(name,sum(x.mix),x.steps,(x.total/1e9).toFixed(3),(100*x.ns[1]/x.total).toFixed(3)+'% P1',
  x.byCommand?(100*x.byCommand[2][1]/x.ns[1]).toFixed(2)+'% of P1 in RUN':'(aggregate)');
}
for(const x of Object.values(runs)){
 const p=x.profile;
 assert.equal(sum(Object.values(p.causes)),p.returns);
 assert.equal(p.returns,x.routines.find(r=>r.name==='EXECUTE').entries);
 assert.equal(p.causes[0],x.faults);
 assert.ok(p.preempted<=p.empty);
 assert.ok(x.resident?p.flushes<p.returns:p.flushes===p.returns);
 if(x.timing){
  assert.equal(sum(Object.values(x.timing.buckets)),sum(x.ns));
  assert.equal(sum(x.timing.operations.map(a=>a[1])),x.steps);
  assert.equal(sum(x.timing.operations.map(a=>a[2])),sum(x.ns));
 }
}
const {baseline,resident,harvest,markers,spread,overlap,arithmetic,full}=runs;
for(const x of [baseline,harvest,markers,spread,overlap])assert.equal(x.ns[1],resident.ns[1]);
assert.deepEqual(markers.profile,resident.profile);
const {used,replaced,detached,resident:left}=markers.markers;
assert.equal(used+replaced+detached+left,resident.traffic.incoming[1]);
assert.deepEqual(resident.traffic,harvest.traffic);
assert.equal(resident.barriers,harvest.barriers);
assert.equal(resident.blocked,harvest.blocked);
assert.ok(resident.ns[2]<harvest.ns[2]&&harvest.ns[2]<baseline.ns[2]);
assert.ok(arithmetic.ns[1]>resident.ns[1]);
assert.ok(spread.traffic.byDevice.every(n=>n>0));
const earlier=JSON.parse(read('../session/results/full.json'));
assert.deepEqual(earlier.mix,full.mix);
assert.equal(earlier.ns[1],full.ns[1]);
console.log('Elapsed reduction %',100*(1-full.total/earlier.total));
const search=JSON.parse(read('results/search.json'));
assert.equal(search.candidates.length,3);
assert.equal(search.candidates.filter(x=>x.impossible).length,1);
assert.equal(search.candidates.filter(x=>x.boundary?.length===2).length,2);
for(const [name,n] of Object.entries({hardware:34,reg:37,'final-day':20,table:2})){
 const log=read('results/'+name+'.txt');
 assert.equal(log.match(/^ok /gm).length,n);
 assert.ok(log.includes('# fail 0'));
}
