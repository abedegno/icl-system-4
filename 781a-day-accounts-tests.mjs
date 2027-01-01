import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Cold,format,pack} from './archive/installation/test-pack.mjs';
import {accounts} from './docs/781a/accounts.js';
import {panel,request} from './docs/781a/unit-record.js';
import {migrate,mountVolumes} from './docs/781a/volumes.js';

const image=readFileSync(pack);
const boot=(tariff=1976,now=()=>Date.UTC(1974,2,5,10))=>new Cold({...format(image),tariff},now);
function op(m,action,hour){
 request(m,{action,hour});
 m.run();
 return panel(m,action);
}
function lines(m,...input){return input.map(line=>m.lines(line)[0]).join('')}
const signin=(m,n=1)=>lines(m,'GUEST'+n,'DEMO');
import {price} from './archive/781a/day/tariff.mjs';
function check(rows){
 for(const r of rows)assert.ok(Math.abs(price(r)-r.cost)<=2,JSON.stringify(r));
}
test('Tariff arithmetic in millipence and September 1976 METER display bounds',()=>{
 const base={ticks:0,turns:0,seconds:0,units:0};
 for(const rate of [0,6,8,10]){
   assert.equal(price({...base,rate}),0);
   assert.equal(price({...base,rate,ticks:7200*131072}),7200*(rate?rate*200:3450));
 }
 for(const [priority,expected] of [[6,44850],[7,17250]])
   assert.equal(price({...base,priority,ticks:10*131072,turns:500,units:300}),expected);
 for(const units of [63,64,65])assert.equal(Math.round(price({...base,rate:6,units})/1000),+(units>=64));
 const meter=(t,ct)=>price({...base,ticks:t*131072,seconds:ct,turns:4282})/1000;
 const bounds=[meter(6.145,21*60),meter(6.16,22*60)];
 assert.ok(bounds[0]<167.5&&bounds[1]>168.5);
 assert.equal(Math.round(meter(6.15,1260)),167);
 assert.equal(Math.round(meter(6.15,1270)),168);
 console.log('METER bounds assuming truncated minutes',bounds);
});
test('Connection clock across a tariff boundary, delayed sample and backwards clock',()=>{
 let t=0;
 const m=boot(1972,()=>Date.UTC(1974,2,5,9,40)+t*1000);
 signin(m);
 for(const [second,hour,count] of [[1199,9,0],[1200,10,1],[1201,10,1],[4800,11,2],[1800,10,2]]){
  t=second;
  op(m,'tick',hour);
  assert.equal(accounts(m).length,count);
 }
 assert.deepEqual(accounts(m).map(r=>[r.rate,r.seconds]),[[10,1200],[10,3600]]);
 lines(m,'STOP');
 assert.equal(accounts(m).at(-1).seconds,0);
 check(accounts(m));
});
test('Concatenation snapshots input, DELETEJOB checks owner and lists, eight owner slots',()=>{
 const m=boot();
 signin(m);
 lines(m,'EDIT(A)','PROJECT(X1)','.','EDIT(B)','FLIST','.','EDIT(C)','FLIST','.');
 assert.match(lines(m,'DETACH(A+Z+C)'),/NOT FOUND/);
 assert.equal(panel(m).jobs.length,0);
 assert.match(lines(m,'DETACH(A+B+C)'),/GUEST101 DETACHED/);
 assert.match(lines(m,'FINDJOB'),/A\+B\+C/);
 for(let i=2;i<=8;i++)assert.match(lines(m,'DETACH(B)'),/DETACHED/);
 assert.match(lines(m,'DETACH(C)'),/QUEUE FULL/);
 lines(m,'STOP');
 signin(m,2);
 assert.match(lines(m,'DELETEJOB(GUEST101)'),/NO SUCH/);
 lines(m,'STOP');
 signin(m);
 assert.match(lines(m,'DELETEJOB(GUEST102,GUEST199,GUEST103)'),/102 DELETED[\s\S]*NO SUCH[\s\S]*103 DELETED/);
 assert.match(lines(m,'DELETEJOB(GUEST104,GUEST105,GUEST106,GUEST107,GUEST108)'),/108 DELETED/);
 lines(m,'DESTROY(A)','DESTROY(B)','DESTROY(C)','LOGOUT');
 assert.equal(op(m,'night').jobs.length,1);
 assert.match(op(m,'print').listing,/PROJECT\(X1\)[\s\S]*FLIST[\s\S]*FLIST/);
});
test('Failed job, reprint, cards, project changes and wrap beyond 56 records',()=>{
 const m=boot();
 signin(m);
 lines(m,'EDIT(J)','PROJECT(A9)','RUN(MISSING)','.','EDIT(C)','ONE','TWO','.','LIST(C,.CP)','DETACH(J)','STOP');
 op(m,'night');
 assert.ok(panel(m).jobs.some(j=>j.rc===12));
 assert.equal(op(m,'punch').cards.length,160);
 op(m,'release');
 for(let i=0;i<2;i++)assert.match(op(m,'print').listing,/RETURN CODE 12/);
 const out=accounts(m).filter(r=>r.kind===2);
 assert.equal(out.length,3);
 assert.equal(out[0].units,2);
 assert.equal(out[1].units,out[2].units);
 assert.equal(out[1].project,'A9');
 check(accounts(m));
 signin(m);
 const prior=accounts(m).length;
 let total=0;
 for(let i=0;i<59;i++){
   lines(m,'PROJECT(A'+i%10+')');
   const r=accounts(m).at(-1);
   assert.equal(r.seq,prior+i+1);
   total+=r.ticks;
 }
 const report=lines(m,'STOP');
 total+=accounts(m).at(-1).ticks;
 assert.ok(Math.abs(total/131072-Number(report.match(/CPU=([0-9.]+)/)[1]))<.05);
 const rows=accounts(m);
 assert.equal(rows.length,56);
 assert.equal(rows[0].seq,prior+5);
 check(rows);
});
test('Storage snapshot defers an active edit, counts one day and follows archive state',()=>{
 let day=0;
 const m=boot(1976,()=>Date.UTC(1974,2,5+day,10));
 for(let i=1;i<=6;i++){
  signin(m,i);
  lines(m,'EDIT(F)','OWNER'+i,'.','CHERISH(F)','STOP');
 }
 signin(m,6);
 lines(m,'EDIT(G)','PENDING');
 day=2;op(m,'tick');
 const rows=()=>accounts(m).filter(r=>r.kind===3);
 assert.equal(rows().length,0);
 lines(m,'.','STOP');
 op(m,'tick');op(m,'tick');
 assert.equal(rows().length,6);
 assert.deepEqual(rows().map(r=>[r.turns,r.units]),Array.from({length:6},(_,i)=>[1,+(i===5)]));
 signin(m,6);lines(m,'ARCHIVE(F)','STOP');
 const reels=migrate(m,2);
 day++;op(m,'tick');
 assert.equal(rows().at(-1).turns,0);
 signin(m,6);
 mountVolumes(m,reels);
 assert.match(lines(m,'RESTORE(F)'),/RESTORED/);
 lines(m,'STOP');
 day++;op(m,'tick');
 assert.equal(rows().at(-1).units,2);
 check(rows());
});
