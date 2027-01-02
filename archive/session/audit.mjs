import {readFileSync,existsSync} from 'node:fs';
import assert from 'node:assert/strict';
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8');
const register=read('REGISTER.md');
const rows=[...register.matchAll(/^\| ([A-Z]\d\d) \| (Run|Review|Blocked) \| (.*) \|$/gm)];
const expected=Object.entries({P:15,S:12,F:12,R:10,D:10,C:10,J:8,G:8,W:8,A:7})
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
for(const name of ['control','group','overlap','final','stripe','loop','full']){
 const x=runs[name]=JSON.parse(read('results/'+name+'.json'));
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
const {control,group,final,stripe}=runs;
assert.equal(control.ns[1],group.ns[1]);
assert.equal(control.barriers,group.barriers);
assert.equal(control.faults,final.faults);
assert.equal(stripe.ns[1],final.ns[1]);
assert.deepEqual(stripe.traffic.requests,final.traffic.requests);
const {used,replaced,detached,resident}=final.markers;
assert.equal(used+replaced+detached+resident,final.traffic.incoming[1]);
const full=runs.full;
console.log('Full run P1 share excluding all waits',(100*full.ns[1]/sum(full.ns)).toFixed(2)+'%');
console.log('Reduction',((1-final.total/control.total)*100).toFixed(2)+'%');
