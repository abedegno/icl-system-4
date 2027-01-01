import {readFileSync} from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {Cold,format} from './docs/781a/cold.js';
import {accounts} from './docs/781a/accounts.js';
import {panel,request} from './docs/781a/unit-record.js';

const image=readFileSync(new URL('docs/781a/six.bin',import.meta.url));
const boot=tariff=>new Cold({...format(image),tariff});
function command(m,action,hour){
  request(m,{action,hour});
  m.run();
  return panel(m,action);
}
function login(m,i){
  assert.deepEqual(m.lines('GUEST'+i,'GUEST'+(i+1)),['PASSWORD:','PASSWORD:']);
  assert.ok(m.lines('DEMO','DEMO').every(x=>x.endsWith('COMMAND:')));
}
test('Six owner jobs overlap on one 4/75, keep six different objects and survive IPL',()=>{
  let m=boot(1976);
  for(let i=1;i<=6;i+=2){
    login(m,i);
    for(const line of ['EDIT(S)','%BEGIN','%INTEGER X','X=0',...Array(8).fill('X=X+1'),'WRITE(X+@,1)','%ENDOFPROGRAM','.','EDIT(J)','PROJECT(A9)','IMP(S,O)','RUN(O)','.','DETACH(J,,@)','LOGOUT']){
      const result=m.lines(line.replace('@',String(7-i)),line.replace('@',String(6-i)));
      if(line.startsWith('DETACH'))assert.ok(result.every(s=>s.includes('DETACHED')));
    }
  }
  assert.deepEqual(panel(m).jobs.map(j=>j.state),Array(6).fill(6));
  m=new Cold(structuredClone(m.media));
  const result=command(m,'night');
  assert.deepEqual(result.jobs.map(j=>[j.state,j.rc]),Array(6).fill([3,0]));
  const windows=[];
  for(let i=1;i<=6;i++){
    const work=m.trace.map((t,k)=>t.id===i&&t.ownerJob&&t.domain===2?k:-1).filter(k=>k>=0);
    assert.ok(work.length>1);
    windows.push([work[0],work.at(-1)]);
    const d=new DataView(m.media.files.get(317+4*(8-i)).buffer);
    assert.equal(d.getUint32(192),7-i);
  }
  console.log('Compiler dispatch ranges',windows);
  assert.ok(Math.max(...windows.map(w=>w[0]))<Math.min(...windows.map(w=>w[1])));
  const rows=accounts(m).filter(r=>r.project==='A9');
  assert.equal(rows.length,6);
  for(const r of rows){
    assert.equal(r.serial,r.owner);
    assert.equal(r.seconds,0);
    assert.ok(r.ticks>0&&r.turns>0);
    assert.ok(Math.abs(r.cost-3450*(r.ticks/131072+r.turns/250))<2);
  }
  m=new Cold(structuredClone(m.media));
  assert.deepEqual(accounts(m).filter(r=>r.project==='A9'),rows);
  for(let i=1;i<=6;i+=2){
    login(m,i);
    assert.deepEqual(m.lines('RUN(O)','RUN(O)'),[15-i,14-i].map(n=>' '+n+'\nCOMMAND:'));
    m.lines('LOGOUT','LOGOUT');
  }
});
test('1972 rate bands, deferred work, checkpoint, STOP and file page-days',()=>{
  const m=boot(1972);
  for(const [h,r] of [[0,6],[7,6],[8,8],[9,8],[10,10],[17,10],[18,8],[23,8],[12,10]]){
    command(m,'tick',h);
    assert.equal(m.get(164656),r);
  }
  m.lines('GUEST1');m.lines('DEMO');
  assert.match(m.lines('METER')[0],/R=1.0/);
  for(const s of ['EDIT(J)','FLIST','.','CHERISH(J)'])m.lines(s);
  assert.match(m.lines('DETACH(J,LOW)')[0],/LOW UNAVAILABLE/);
  assert.match(m.lines('DETACH(J)')[0],/DETACHED/);
  m.set(122880+188,Math.floor(Date.now()/1000)-1200);
  command(m,'tick',12);
  assert.equal(accounts(m).length,1);
  assert.ok(accounts(m)[0].seconds>=1200);
  assert.match(m.lines('STOP')[0],/CPU=.*\nFILE PAGES=1\nR=1.0/);
  assert.equal(panel(m).jobs[0].state,6);
  command(m,'tick',18);
  assert.equal(panel(m).jobs[0].state,3);
  const r=accounts(m).at(-1);
  assert.equal(r.rate,8);
  assert.equal(r.seconds,0);
  assert.ok(Math.abs(r.cost-1600*(r.ticks/131072+r.turns/256))<2);
  command(m,'print');
  const out=accounts(m).at(-1);
  assert.ok(out.units>0);
  assert.equal(out.cost,Math.round(out.units*1000/128));
  request(m,{action:'tick'});
  m.set(164648,m.get(164648)+1);
  m.run();
  const daily=accounts(m).filter(r=>r.kind===3);
  assert.equal(daily.length,6);
  assert.equal(daily[0].cost,150);
});
test('1976 LOW discounts computation only and PROJECT splits the charges',()=>{
  const m=boot(1976);
  for(const s of ['GUEST1','DEMO','EDIT(J)','PROJECT(Z3)','FLIST','.','DETACH(J,LOW)','LOGOUT'])m.lines(s);
  command(m,'night');
  const r=accounts(m).at(-1);
  assert.equal(r.project,'Z3');
  assert.equal(r.priority,7);
  assert.ok(Math.abs(r.cost-1150*(r.ticks/131072+r.turns/250))<2);
  command(m,'print');
  const out=accounts(m).at(-1);
  assert.equal(out.kind,2);
  assert.equal(out.project,'Z3');
  assert.equal(out.cost,Math.round(out.units*3450/300));
});
