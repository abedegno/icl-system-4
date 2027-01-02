// Verify the reply logs independently of the guest and compare like units.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const load=n=>JSON.parse(readFileSync(new URL('./results/april/'+n+'.json',import.meta.url)));
const f=x=>+x.toFixed(3);
for(const n of [28,45,50]){
 const a=load(n);
 assert.equal(a.n,n);
 assert.equal(a.lines,165+33*12);
 assert.ok(a.duration>=a.window&&a.virtual+a.supervisor<=a.duration+.005);
 const last=Array(n).fill(0);
 const bins=[[],[],[],[]];
 for(const [i,k,start,end] of a.log){
  assert.ok(i>=0&&i<n&&start>=last[i]&&end>=start&&end<=a.duration);
  last[i]=end;
  bins[k].push(end-start);
 }
 assert.deepEqual(bins.map(b=>b.length),[33,15,28,89]);
 assert.ok(last.every(t=>t>0));
 const mean=b=>b.reduce((a,t)=>a+t,0)/b.length;
 const target=n===28?42.5:58;
 console.log(JSON.stringify({stations:n,seconds:f(a.duration),lastReply:f(Math.max(...last)),
  virtualPercent:f(100*a.virtual/a.duration),differencePoints:f(100*a.virtual/a.duration-target),
  supervisorPercent:f(100*a.supervisor/a.duration),busyPercent:f(100*(a.virtual+a.supervisor)/a.duration),
  drumPerSecond:f(a.drum/a.duration),commandsPerMinute:f(60*a.log.length/a.duration),
  virtualPerCommand:f(a.virtual/a.log.length),outputPerCommand:f(a.charsOut/a.log.length),
  meanElapsed:bins.map(b=>f(mean(b)))}));
}
