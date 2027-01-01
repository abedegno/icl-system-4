import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Cold,format,pack,recoverFiles} from './archive/installation/test-pack.mjs';
import {request,panel} from './docs/781a/unit-record.js';
import {station} from './docs/781a/station.js';
import {startBackup,finishBackup} from './docs/781a/online.js';
import {tapeBytes,tapeRecords} from './docs/tape.js';
import {migrate,mountVolumes} from './docs/781a/volumes.js';
const fresh=()=>format(readFileSync(pack));
const desc=n=>65536+(n-1)*2176;
function pair(m,a,b){
  assert.deepEqual(m.lines('GUEST'+a,'GUEST'+b),['PASSWORD:','PASSWORD:']);
  assert.ok(m.lines('DEMO','DEMO').every(x=>x.endsWith('COMMAND:')));
}
function both(m,...lines){for(const l of lines)m.lines(l,l)}
function op(m,action,text){
  request(m,{action,text});
  m.run();
  return panel(m,action);
}
const deck=n=>"//GUEST6 JOB 'EDINBURGH'\n// EXEC IMP\n//SYSIN DD *\n%BEGIN\nWRITE("+n+",1)\n%ENDOFPROGRAM\n//\n";
test('Eleven descriptors, master exhaustion and last-slot retirement',()=>{
 const m=new Cold(fresh());
 assert.equal(m.day,true);
 assert.equal(m.get(40960+24),desc(11));
 for(let id=1;id<=11;id++)assert.equal(m.get(desc(id)+124),id);
 assert.ok(desc(12)<=22*4096);
 assert.throws(()=>m.page(2000000+12*4096,false),/workspace/);
 // Occupy every master slot without manufacturing 63 running processes.
 for(let i=1;i<=63;i++)m.set(55800+4*i,desc(1));
 m.lines('GUEST6');
 assert.match(m.lines('DEMO')[0],/NO MASTER SLOT/);
 assert.equal(station(m,0).owner,0);
 m.set(55800+4*63,0);
 m.lines('GUEST6');
 assert.match(m.lines('DEMO')[0],/COMMAND:/);
 assert.equal(m.get(55800+4*63),desc(6));
 m.lines('LOGOUT');
 assert.equal(m.get(55800+4*63),0);
 for(let i=1;i<=62;i++)m.set(55800+4*i,0);
 for(const n of [37,89]){
  assert.equal(op(m,'read',deck(n)).jobs[0].rc,0);
  const t=m.trace.filter(t=>t.id===11&&t.domain===2);
  assert.ok(t.some(t=>t.compilerKey===3));
  assert.equal(m.get(desc(11)+96),0);
  assert.ok(![...m.privatePages.keys()].some(k=>k>=2000000+11*4096));
  assert.match(op(m,'print').listing,new RegExp('\\n '+n+'\\n'));
  op(m,'release');
 }
});
test('Both quadrants keep six private directories across weekly and incremental restores',()=>{
 let m=new Cold(fresh());
 const stacks=[];
 for(let i=0;i<3;i++){
   pair(m,i+1,i+4);
   both(m,'EDIT(F)');
   m.lines('OWNER'+(i+1),'OWNER'+(i+4));
   both(m,'.','CHERISH(F)','EDIT(S)','%BEGIN','WRITE(7,1)','%ENDOFPROGRAM','.');
   startBackup(m,true,1,['IMP(S,O)','IMP(S,O)'],i);
   m.run();
   assert.ok(m.trace.some(t=>t.id===8)&&m.trace.some(t=>t.id===9));
   assert.ok(m.output.every(x=>x.includes('SAVED')));
   const weekly=finishBackup(m);
   assert.match(m.lines('LIST(GUEST4.F)')[0],/NOT FOUND|INVALID/);
   both(m,'EDIT(T)','INCREMENT','.','CHERISH(T)');
   startBackup(m,false,2,['LIST(F)','LIST(F)'],i);
   m.run();
   assert.equal(m.output[1],'OWNER'+(i+4)+'\nCOMMAND:');
   stacks.push(finishBackup(m).map((d,k)=>[d,weekly[k]].map(r=>tapeRecords(tapeBytes(r.records)))));
   both(m,'LOGOUT');
 }
 assert.ok(m.channel.interrupts);
 assert.throws(()=>recoverFiles(fresh(),stacks[2],2,0));
 let blank=fresh();
 for(let i=0;i<3;i++)blank=recoverFiles(blank,stacks[i],2,i).media;
 m=new Cold(blank);
 for(let i=0;i<3;i++){
   pair(m,i+1,i+4);
   assert.deepEqual(m.lines('LIST(F)','LIST(F)'),[i+1,i+4].map(n=>'OWNER'+n+'\nCOMMAND:'));
   assert.deepEqual(m.lines('LIST(T)','LIST(T)'),Array(2).fill('INCREMENT\nCOMMAND:'));
   both(m,'LOGOUT');
 }
});
test('Index contention keeps private writes and explicit read grants separate',()=>{
 const m=new Cold(fresh());
 pair(m,6,1);
 for(const line of ['EDIT(T)','PRIVATE','.','PERMIT(T,GUEST1)','CHERISH(T)'])m.lines(line);
 assert.equal(m.lines(null,'LIST(GUEST6.T)')[1],'PRIVATE\nCOMMAND:');
 assert.match(m.lines(null,'EDIT(GUEST6.T)')[1],/INVALID/);
 m.lines('EDIT(T)');m.lines('NEW');
 startBackup(m,true,1,['.','LIST(GUEST6.T)'],2);
 const lock=56200+64*6;
 let contention=false,cancelled=false;
 for(const step of m.slices(100)){
   const next=m.get(lock+4);
   if(next&&m.get(next+96)===15&&!cancelled&&m.get(lock)){
     contention=true;
     // Inject an already retired descriptor before the real claimant.
     // No fictitious operator command is exposed in the installation.
     if(!m.get(lock+8)&&m.get(desc(11))===0){
       m.set(lock+8,next);m.set(lock+4,desc(11));
       cancelled=true;
     }
   }
 }
 finishBackup(m);
 assert.ok(contention);
 assert.ok(cancelled);
 assert.match(m.output[0],/SAVED/);
 assert.match(m.output[1],/PRIVATE|NEW/);
 assert.equal(m.lines(null,'LIST(GUEST6.T)')[1],'NEW\nCOMMAND:');
 m.lines('PERMIT(T,RW)');
 assert.match(m.lines(null,'LIST(GUEST6.T)')[1],/NOT FOUND/);
 both(m,'LOGOUT');
 for(let i=0;i<44;i+=4)assert.equal(m.get(lock+i),0);
});
test('Reader and six owners use the same machine with separate object lifetimes',()=>{
 const m=new Cold(fresh());
 const disc=m.media.rdu;
 for(let i=1;i<=3;i++){
   pair(m,i,i+3);
   both(m,'EDIT(S)','%BEGIN');
   m.lines('WRITE('+i+',1)','WRITE('+(i+3)+',1)');
   both(m,'%ENDOFPROGRAM','.','EDIT(J)','IMP(S,O)','RUN(O)','.','DETACH(J)','LOGOUT');
 }
 op(m,'hold');
 op(m,'read',deck(88));
 op(m,'night');
 const result=op(m,'start');
 assert.equal(result.jobs.length,7);
 assert.ok(result.jobs.every(j=>j.state===3&&j.rc===0));
 assert.deepEqual(new Set(m.trace.filter(t=>t.domain===2).map(t=>t.id)),new Set([1,2,3,4,5,6,11]));
 assert.ok(m.trace.some(t=>t.id===7));
 assert.equal(m.media.rdu,disc);
 for(let i=1;i<=3;i++){
   pair(m,i,i+3);
   assert.deepEqual(m.lines('RUN(O)','RUN(O)'),[i,i+3].map(n=>' '+n+'\nCOMMAND:'));
   both(m,'LOGOUT');
 }
});
test('VOLUMES retrieves two owners from the last pair while both stations operate',()=>{
 const m=new Cold(fresh());
 pair(m,3,6);
 both(m,'EDIT(F)');
 m.lines('THREE','SIX');
 both(m,'.','ARCHIVE(F)');
 const reels=migrate(m,2);
 assert.deepEqual(reels.map(r=>r.q),[2,2,5,5]);
 mountVolumes(m,reels);
 assert.deepEqual(m.lines('RESTORE(F)','RESTORE(F)'),Array(2).fill('COMMAND:\nF RESTORED\n'));
 assert.ok(m.trace.some(t=>t.id===10));
 assert.deepEqual(m.lines('LIST(F)','LIST(F)'),['THREE\nCOMMAND:','SIX\nCOMMAND:']);
});
