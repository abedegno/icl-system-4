import {scripts} from '../../docs/781a/scripts.js';
import {replay} from '../../docs/781a/admission.js';
import deck from '../../docs/781a/deck.js';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const waves=scripts(),users=waves.flat(),all=users.flatMap(u=>u.commands);
assert.deepEqual(waves.map(w=>w.length),[28,27,27,27,27]);
assert.equal(new Set(users.map(u=>u.id)).size,136);
assert.equal(all.length,1652);
assert.equal(all.filter(r=>r.key==='O').length,890);
assert.deepEqual(scripts(),waves);
assert.notDeepEqual(scripts(782),waves);
const totals=Object.fromEntries(['inLines','outLines','input','output'].map(k=>[k,all.reduce((s,r)=>s+r[k],0)]));
assert.deepEqual(Object.values(totals),[5782,14042,71036,540204]);
for(const u of users){
 let last=0;
 for(const r of u.commands){
  assert.ok(r.at-last>=16.29&&r.duration>=49);
  if(r.cpu)assert.ok(r.cpu<=60*r.minutes);
  last=r.at+r.print;
 }
 assert.ok(last<=u.load+1e-6&&u.load<1440);
}
for(const [i,h] of deck.hist.entries()){
 const values=all.filter(r=>r.key==='ECCRR'[i]).map(r=>r[['minutes','minutes','statements','minutes','cpu'][i]]);
 assert.equal(values.length,h.n);
 let low=0;
 for(const b of h.bins){
  assert.equal(values.filter(x=>x>low&&x<=b.through).length,b.count);
  low=b.through;
 }
 assert.equal(values.filter(x=>x>low).length,h.aboveLast);
}
console.log(JSON.stringify({sha256:createHash('sha256').update(JSON.stringify(waves)).digest('hex'),totals}));
for(const w of waves){
 const result=replay(w);
 assert.ok(result.deviceNs<1440e9);
 console.log(JSON.stringify(result));
}
