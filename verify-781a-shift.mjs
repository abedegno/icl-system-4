import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {Cold,format} from './docs/781a/cold.js';
import {accounts} from './docs/781a/accounts.js';
import {panel,request} from './docs/781a/unit-record.js';
import {startBackup,finishBackup} from './docs/781a/online.js';
import {recoverFiles} from './docs/781a/volumes.js';
import {price} from './archive/781a/day/tariff.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
function catalogue(media){
 return Array.from({length:6},(_,i)=>{
  const base=Math.floor(i/3)*40960+i%3*12288;
  const b=media.files.get(base+2),v=new DataView(b.buffer,b.byteOffset);
  const files={};
  for(let p=128;p<3200;p+=24)if(b[p]){
   const name=Buffer.from(b.slice(p+1,p+1+b[p])).toString('ascii');
   if(!['S','O'].includes(name))continue;
   const count=v.getUint16(p+18);
   assert.equal(count,1);
   files[name]=[b[p+9],b[p+10],b[p+13]&1,count,hash(media.files.get(base+v.getUint16(p+22)))];
  }
  return files;
 });
}
export function shift(media){
 let now=Date.UTC(1974,2,5,10);
 const clock=()=>now;
 media.tariff=1976;
 const generated=new DataView(media.rdu.buffer,media.rdu.byteOffset).getUint32(1804)===93000;
 class Machine extends Cold {
  page(n,write){
   if(generated&&!write&&((83128<=n&&n<=83154)||(82640<=n&&n<=82645)||[82656,84448,84449,84451].includes(n)))
    throw Error('Unexpected packaged page '+n);
   return super.page(n,write);
  }
 }
 const original=structuredClone(media);
 const m=new Machine(media,clock),rdu=media.rdu,identity=hash(rdu),cpu=m.cpu;
 const say=(...lines)=>m.lines(...lines);
 const both=(...cmd)=>cmd.forEach(s=>say(s,s));
 function pair(i){say('GUEST'+i,'GUEST'+(i+3));assert.ok(say('DEMO','DEMO').every(t=>t.endsWith('COMMAND:')))}
 function op(action,text){request(m,{action,text});m.run();return panel(m,action)}
 const tapes=[];
 function dump(i,week){
  startBackup(m,week,week?1:2,[],i);
  m.run();
  const drives=finishBackup(m);
  if(week)tapes[i]=[[],[]];
  drives.forEach((d,k)=>tapes[i][k].unshift(d.records));
 }
 op('day');
 for(let i=1;i<=3;i++){
  pair(i);
  both('EDIT(S)','%BEGIN');
  say('WRITE('+i+',1)','WRITE('+(i+3)+',1)');
  both('%ENDOFPROGRAM','.','CHERISH(S)','PERMIT(S,R)','EDIT(J)','PROJECT(A9)','IMP(S,O)','RUN(O)','.','DETACH(J)');
  if(i===1){
   const r=op('read',"//GUEST1AB JOB 'REPORT'\n// EXEC IMP\n//SYSIN DD *\n%BEGIN\nWRITE(73,1)\n%ENDOFPROGRAM\n//\n");
   assert.ok(r.jobs.some(j=>j.state===3&&j.rc===0));
   assert.match(op('print').listing,/\n 73\n/);
   op('release');
  }
  now+=600000;
  dump(i-1,true);
  both('STOP');
 }
 assert.equal(panel(m).jobs.filter(j=>j.state===6).length,6);
 const safe=structuredClone(media);
 now=Date.UTC(1974,2,5,21);
 request(m,{action:'night'});
 let cut;
 for(const _ of m.slices(20000)){
  if(!cut&&m.trace.some(t=>t.ownerJob&&t.domain===2))cut=structuredClone(media);
 }
 assert.ok(cut);
 assert.equal(m.cpu,cpu);
 assert.equal(m.media.rdu,rdu);
 assert.equal(hash(rdu),identity);
 const jobs=panel(m).jobs;
 assert.equal(jobs.length,6);
 assert.ok(jobs.every(j=>j.state===3&&j.rc===0));
 const peak=Math.max(...m.trace.map(t=>t.resident));
 const raw=new Machine(cut,clock);
 const interrupted=panel(raw).jobs.map(j=>[j.state,j.rc]);
 console.log('Interrupted IPL',interrupted,'charges',accounts(raw).length);
 assert.ok(interrupted.some(([s,r])=>s===3&&r===12));
 const replay=new Machine(safe,clock);
 request(replay,{action:'night'});replay.run();
 assert.deepEqual(panel(replay).jobs,jobs);
 assert.deepEqual(catalogue(replay.media),catalogue(media));
 const charges=h=>accounts(h).filter(r=>r.serial&&r.kind===1);
 assert.deepEqual(charges(replay).map(r=>[r.owner,r.project,r.serial]).sort(),charges(m).map(r=>[r.owner,r.project,r.serial]).sort());
 console.log('CPU and turn charges on replay and control',...[replay,m].map(h=>charges(h).reduce((a,r)=>a+r.cost,0)));
 for(let i=0;i<6;i++){
  const job=panel(m).jobs[0];
  const listing=op('print').listing;
  assert.match(listing,/RETURN CODE 0/);
  console.log(job.name,listing.trim());
  op('release');
 }
 for(let i=1;i<=3;i++){
  pair(i);
  assert.deepEqual(say('RUN(O)','RUN(O)'),[i,i+3].map(n=>' '+n+'\nCOMMAND:'));
  both('CHERISH(O)','STOP');
  dump(i-1,false);
 }
 now=Date.UTC(1974,2,6,9);
 op('day');op('tick');
 const totals={};
 const rows=accounts(m);
 for(const r of rows){
  assert.ok(Math.abs(price(r)-r.cost)<=2,JSON.stringify(r));
  const key=[r.kind,r.owner,r.project].join('/');
  totals[key]=(totals[key]??0)+r.cost;
 }
 for(const [kind,count] of [[2,6],[3,6],[4,1]])assert.equal(rows.filter(r=>r.kind===kind).length,count);
 assert.equal(rows.filter(r=>r.project==='A9'&&r.kind===1).length,6);
 console.log(JSON.stringify({identity,peak,steps:cpu.steps,tariff:1976,units:'millipence',totals,rows}));
 let blank=original;
 for(let i=0;i<3;i++)blank=recoverFiles(blank,tapes[i],2,i).media;
 const actual=catalogue(blank);
 assert.ok(actual.every(o=>o.O&&o.S&&o.S[0]===1));
 assert.deepEqual(actual,catalogue(media));
 console.log('Restored file hashes and access',JSON.stringify(actual));
 const next=new Machine(blank,clock);
 next.lines('GUEST1','GUEST6');next.lines('DEMO','DEMO');
 assert.deepEqual(next.lines('RUN(O)','RUN(O)'),[' 1\nCOMMAND:',' 6\nCOMMAND:']);
 return m;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)shift(format(readFileSync('build/781a/day.bin')));
