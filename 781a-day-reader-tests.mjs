import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {Cold,format} from './docs/781a/cold.js';
import {accounts} from './docs/781a/accounts.js';
import {panel,request,punch} from './docs/781a/unit-record.js';
const fresh=()=>new Cold({...format(readFileSync('build/781a/day.bin')),tariff:1972},()=>Date.UTC(1974,2,5,12));
const deck="//GUEST6AB  JOB  (C=12,LINES=5,T=5),'ROOM 42'\n// EXEC IMP\n//STREAM99 DD SYSOUT=A\n//SYSIN DD *\n%BEGIN\nWRITE(61,1)\n%ENDOFPROGRAM\n//\n";
const owner="//GUEST6XY JOB (L=5,T=5,PA=BATCH)\n// EXEC IMP,PARM=NORUN\n//OBJECT DD DSN=GUEST6.O,DISP=(NEW,KEEP)\n//SYSIN DD DSN=GUEST6.S,DISP=SHR\n//\n";
function op(m,action,params={}){request(m,{action,...params});m.run();return panel(m,action)}
function lines(m,...values){return values.map(v=>m.lines(v)[0]).join('')}
test('Malformed controls leave directory and queues intact',()=>{
 const m=fresh();
 op(m,'hold');
 const before=structuredClone(m.media.files.get(2));
 for(const [text,n] of [[deck.replace('LINES=5','L=11'),1],[deck.replace('C=12','T=3'),1],
 [deck.replace('GUEST6AB','GUEST6ABC'),1],[deck.replace('IMP','FORTE'),2],
 [deck.replace('SYSOUT=A','SYSOUT=Z'),3],[deck.replace('SYSIN','SYSOUT'),4],
 [deck.replace('//\n','//X\n'),8],[owner.replace('BATCH','WRONG'),1],
 [owner.replace('GUEST6.O','GUEST1.O'),3],[owner.replace('SHR','DELETE'),4]]){
  const r=op(m,'read',{text});
  assert.equal(r.reply,'INVALID JOB',text);
  assert.equal(m.get(164680),n,text);
  assert.equal(r.jobs.length,0);
 }
 assert.deepEqual(m.media.files.get(2),before);
});
test('Cards, tape and foreground DETACH deliver the same source. Reader charges once',()=>{
 const m=fresh();
 op(m,'hold');
 op(m,'read',{text:deck});
 op(m,'read',{bytes:punch(deck)});
 assert.match(lines(m,'GUEST6','DEMO','EDIT(J)',...deck.trimEnd().split('\n'),'.','DETACH(J)'),/JOB QUEUED/);
 const count=Buffer.byteLength('%BEGIN\nWRITE(61,1)\n%ENDOFPROGRAM\n');
 for(const page of [301,305,309]){
  const d=new DataView(m.media.files.get(page).buffer);
  assert.deepEqual([212,216,220].map(i=>d.getUint32(i)),[12,5,5]);
  assert.equal(d.getUint32(8),count);
  assert.deepEqual(m.media.files.get(page+1).slice(0,count),m.media.files.get(302).slice(0,count));
 }
 const result=op(m,'start');
 assert.equal(result.jobs.length,3);
 assert.ok(result.jobs.every(j=>j.rc===0&&j.state===3&&j.title==='ROOM 42'));
 for(let i=0;i<3;i++){
  assert.match(op(m,'print').listing,/\n 61\n/);
  op(m,'release');
 }
 const rows=accounts(m);
 assert.equal(rows.length,3);
 assert.equal(rows[0].units-rows[1].units,8);
 for(const r of rows){
  assert.ok(r.kind===4&&r.owner===6&&r.ticks>0&&r.turns>0&&r.units>0,JSON.stringify(r));
  assert.ok(Math.abs(r.cost-2000*(r.ticks/131072+r.turns/256)-1000*r.units/128)<2);
 }
 assert.doesNotMatch(lines(m,'FLIST'),/\bO\b/);
});
test('Permanent object waits for owner logout. An occupied name is protected',()=>{
 const m=fresh();
 lines(m,'GUEST6','DEMO','EDIT(S)','%BEGIN','WRITE(47,1)','%ENDOFPROGRAM','.','DELIVER(ROOM6)');
 const result=op(m,'read',{text:owner});
 assert.equal(result.jobs[0].title,'ROOM6');
 assert.equal(result.jobs[0].state,6);
 assert.equal(op(m,'night').jobs[0].state,6);
 lines(m,'DETACH','GUEST6','DEMO');
 assert.equal(panel(m).jobs[0].state,6);
 lines(m,'LOGOUT');
 assert.ok(m.trace.some(t=>t.ownerJob&&t.domain===2&&t.id===6));
 assert.match(lines(m,'GUEST6','DEMO','RUN(O)'),/ 47\n/);
 lines(m,'LOGOUT');
 assert.equal(op(m,'read',{text:owner.replace('6XY','6ZZ')}).jobs.at(-1).rc,16);
 const run="//GUEST6JC JOB (PA=BATCH)\n// EXEC SIMRUN\n//LINKIN DD DSN=GUEST6.O,DISP=(OLD,KEEP)\n//\n";
 assert.equal(op(m,'read',{text:run}).jobs.at(-1).rc,0);
 op(m,'release');op(m,'release');
 assert.match(op(m,'print').listing,/ 47\n/);
});
test('Burns FILE example with substituted local account, alongside two IMP compilations',()=>{
 const m=fresh();
 const text="//GUEST6FF JOB (PA=BATCH)\n// EXEC FILE\n//PROG1 DD *,NOIDENT,QUOTES,TRAIL\nTEXT OF PROG1\n//PROG2 DD *\nTEXT OF PROG2\n//\n";
 assert.equal(op(m,'read',{text}).jobs[0].state,6);
 for(const cmd of ['GUEST1','DEMO','EDIT(S)','%BEGIN','WRITE(72,1)','%ENDOFPROGRAM','.'])m.lines(cmd,cmd.replace('GUEST1','GUEST2'));
 const result=op(m,'night',{lines:['IMP(S,O)','IMP(S,O)']});
 assert.equal(result.jobs[0].rc,0);
 assert.ok(m.trace.some(t=>t.ownerJob&&t.id===6));
 assert.deepEqual(m.output,['SAVED\nCOMMAND:','SAVED\nCOMMAND:']);
 assert.deepEqual(m.lines('RUN(O)','RUN(O)'),[' 72\nCOMMAND:',' 72\nCOMMAND:']);
 m.lines('LOGOUT','LOGOUT');
 lines(m,'GUEST6','DEMO');
 assert.equal(lines(m,'LIST(PROG1)'),'TEXT OF PROG1'.padEnd(72)+'\nCOMMAND:');
 assert.equal(lines(m,'LIST(PROG2)'),'TEXT OF PROG2\nCOMMAND:');
 assert.match(op(m,'print').listing,/NEW\(PROG1\)[\s\S]*NEW\(PROG2\)/);
});
test('Conditional SIMRUN depends on successful IMP step',()=>{
 for(const fail of [true,false]){
  const m=fresh();
  lines(m,'GUEST6','DEMO','EDIT(S)','%BEGIN',fail?'XX BAD':'WRITE(71,1)','%ENDOFPROGRAM','.','STOP');
  op(m,'night');
  const text=owner.slice(0,-3)+'// EXEC SIMRUN,COND=(0,NE)\n//LINKIN DD DSN=GUEST6.O,DISP=(OLD,KEEP)\n//\n';
  const r=op(m,'read',{text});
  assert.equal(r.jobs[0].rc,fail?8:0);
  const listing=op(m,'print').listing;
  if(fail)assert.doesNotMatch(listing,/RUN\(O\)/);
  else assert.match(listing,/RUN\(O\)[\s\S]* 71\n/);
 }
});
test('Owner scheduling, ties, LOW pending and transition across midnight',()=>{
 const m=new Cold(format(readFileSync('build/781a/day.bin')));
 for(let i=1;i<=3;i++){
  lines(m,'GUEST'+i,'DEMO','EDIT(J)','FLIST','.');
  if(i===1)lines(m,'DETACH(J,LOW,1)','DETACH(J,,9)');
  else lines(m,'DETACH(J,,1)');
  if(i!==3)lines(m,'LOGOUT');
 }
 op(m,'night');
 assert.ok(m.trace.some(t=>t.ownerJob&&t.id===2));
 assert.equal(panel(m).jobs[0].state,7);
 assert.equal(panel(m).jobs.at(-1).state,6);
 lines(m,'LOGOUT');
 assert.ok(panel(m).jobs.every(r=>r.state===3));
 const order=[1,2,3,4].map(i=>new DataView(m.media.files.get(317+4*(8-i)).buffer).getUint32(192));
 assert.deepEqual(order,[4,2,1,3]);
 const b=fresh();
 lines(b,'GUEST1','DEMO','EDIT(J)','FLIST','.','DETACH(J)','STOP');
 op(b,'tick',{hour:23});
 assert.equal(panel(b).jobs[0].state,3);
 op(b,'tick',{hour:0});
 assert.equal(b.get(164656),6);
 assert.equal(accounts(b).filter(r=>r.serial===1).length,1);
});
test('A band change leaves both interactive masters attached. Equal limits use submission order',()=>{
 const a=fresh();
 a.lines('GUEST6','GUEST1');a.lines('DEMO','DEMO');
 const slots=()=>[55496,55416].map(at=>a.get(at));
 const before=slots();
 assert.ok(before.every(Boolean));
 for(const hour of [17,18,23,0,8,10]){
   op(a,'tick',{hour});
   assert.deepEqual(slots(),before);
   assert.ok(a.lines('METER','METER').every(s=>s.includes('CPU=')));
 }
 const m=new Cold(format(readFileSync('build/781a/day.bin')));
 for(const id of [6,2,1])lines(m,'GUEST'+id,'DEMO','EDIT(J)','FLIST','.','DETACH(J,,2)','STOP');
 op(m,'night');
 assert.deepEqual([345,341,337].map(n=>new DataView(m.media.files.get(n).buffer).getUint32(192)),[1,2,3]);
});
