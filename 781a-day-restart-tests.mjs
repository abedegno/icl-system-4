import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Cold,format,pack,recoverFiles} from './archive/installation/test-pack.mjs';
import {request,panel} from './docs/781a/unit-record.js';
import {accounts} from './docs/781a/accounts.js';
import {startBackup,finishBackup} from './docs/781a/online.js';
import {migrate,mountVolumes} from './docs/781a/volumes.js';
const image=readFileSync(pack);
const boot=media=>new Cold(media??format(image),()=>Date.UTC(1974,2,5,10));
function lines(m,...cmd){return cmd.map(s=>m.lines(s)[0]).join('')}
const word=(m,n,k=0)=>new DataView(m.media.files.get(n).buffer).getUint32(k);
test('Power cuts at actual page writes, including a failed submission write',()=>{
 const m=boot(),cuts=new Map();
 const snap=label=>{if(!cuts.has(label))cuts.set(label,structuredClone(m.media))};
 lines(m,'GUEST1','DEMO','EDIT(S)','%BEGIN','WRITE(1,1)','%ENDOFPROGRAM','.','IMP(S,O)','EDIT(S)','%BEGIN','WRITE(2,1)','%ENDOFPROGRAM','.','EDIT(J)','IMP(S,O)','RUN(O)','.');
 snap('before submission');
 const io=m.io.bind(m);
 let phase='submit';
 m.io=()=>{
  const page=m.get(40960+112),save=m.get(40960+64)===4;
  if(save&&page===345&&phase==='submit')snap('before descriptor');
  if(save&&page===300)snap(phase+' before journal');
  io();
  if(!save)return;
  m.drainOutput?.(); // Snapshot after the final channel word.
  if(page===345)snap(phase+' state '+word(m,page));
  if(page===300)snap(phase+' journal '+word(m,300,24));
  if(phase==='night'&&page>=720&&page<12288)snap('object '+page);
 };
 lines(m,'DETACH(J)');
 phase='stop';lines(m,'STOP');
 snap('queued');
 phase='night';request(m,{action:'night'});m.run();
 snap('completed');
 phase='issue';request(m,{action:'print'});m.run();
 snap('issued');
 phase='release';request(m,{action:'release'});m.run();
 snap('released');
 const report={};
 for(const [label,media] of cuts){
  const next=boot(structuredClone(media));
  const jobs=panel(next).jobs;
  const charges=accounts(next).filter(r=>r.serial===1);
  const value=lines(next,'GUEST1','DEMO','RUN(O)').match(/ ([12])\nCOMMAND:/)?.[1];
  report[label]=[jobs[0]?.state??0,jobs[0]?.rc??0,value,charges.filter(r=>r.kind===1).length,charges.filter(r=>r.kind===2).length];
 }
 console.log(JSON.stringify(report));
 assert.deepEqual(report['before submission'],[0,0,'1',0,0]);
 assert.deepEqual(report.queued,[6,0,'1',0,0]);
 assert.deepEqual(report['night state 2'],[3,12,'1',0,0]);
 assert.deepEqual(report['object 721'],[3,12,'2',0,0]);
 assert.deepEqual(report['night state 3'],[3,0,'2',0,0]);
 assert.deepEqual(report['issue before journal'],report.completed);
 assert.deepEqual(report.completed,[3,0,'2',1,0]);
 assert.deepEqual(report.issued,[3,0,'2',1,1]);
 assert.deepEqual(report.released,[0,0,'2',1,1]);
 const bad=boot(cuts.get('before submission'));
 lines(bad,'GUEST1','DEMO');
 const write=bad.io.bind(bad);
 bad.io=()=>{
   if(bad.get(41024)===4&&bad.get(41072)===345)throw Error('Injected write loss');
   write();
 };
 assert.throws(()=>bad.lines('DETACH(J)'),/Injected write loss/);
 assert.equal(panel(boot(bad.media)).jobs.length,0);
 const retry=boot(cuts.get('issued'));
 request(retry,{action:'print'});retry.run();
 assert.equal(accounts(retry).filter(r=>r.kind===2).length,2);
});
test('Reject failed mounts and interrupted chapters while preserving the good weekly copy',()=>{
 const m=boot();
 m.lines('GUEST1','GUEST4');m.lines('DEMO','DEMO');
 for(const s of ['EDIT(F)','WEEK','.','CHERISH(F)'])m.lines(s,s);
 startBackup(m,true,1);m.run();
 const week=finishBackup(m).map(d=>d.records);
 const good=structuredClone(week);
 lines(m,'EDIT(F)','CHANGED','.');
 startBackup(m,false,2,[null,'LIST(F)']);
 let partial;
 for(const _ of m.slices(1000)){
   if(!partial&&m.backupDrives[0].records.length>=4){
     partial=structuredClone(m.backupDrives[0].records);
     m.backupDrives[0].unloaded=true;
   }
 }
 assert.ok(partial);
 assert.throws(()=>finishBackup(m),/Tape check/);
 assert.equal(m.output[1],'WEEK\nCOMMAND:');
 assert.throws(()=>startBackup(m,false,3),/Weekly/);
 assert.throws(()=>recoverFiles(format(image),[[partial,week[0]],null],2),/RECOVER/);
 assert.deepEqual(week,good);
 const r=recoverFiles(format(image),week.map(w=>[w]),1);
 assert.match(lines(r,'GUEST1','DEMO','LIST(F)'),/WEEK/);
 m.lines('ARCHIVE(F)','ARCHIVE(F)');
 const tapes=migrate(m);
 mountVolumes(m,tapes,'manual');
 for(const reel of [null,tapes[2],tapes[0]]){
  m.lines('RESTORE(F)');
  assert.equal(m.channel.mount.q,0);
  m.channel.respond(reel);
  assert.match(m.lines('FLIST')[0],reel===tapes[0]?/RESTORED/:/FAILED/);
 }
 assert.match(m.lines('LIST(F)')[0],/^CHANGED/);
});
test('Writer skipped on the last account remains dirty for the incremental',()=>{
 const m=boot();
 lines(m,'GUEST6','DEMO','EDIT(F)','UNCOMMITTED','.','CHERISH(F)','STOP');
 const base=40960+2*12288,idx=m.media.files.get(base+2);
 let p=128;
 while(p<3200&&idx[p]===0)p+=24;
 assert.equal(idx[p+1],70);
 // Inject a writer after startup, when the guest would have cleared stale claims.
 idx[p+11]=3;idx[p+12]=1;
 startBackup(m,true,1,[],2);m.run();
 const week=finishBackup(m);
 assert.equal(week[1].chapters,0);
 assert.ok(idx[p+13]&2);
 idx[p+11]=idx[p+12]=0;
 startBackup(m,false,2,[],2);m.run();
 const daily=finishBackup(m);
 assert.equal(daily[1].chapters,1);
 assert.equal(idx[p+13]&2,0);
 const r=recoverFiles(format(image),[null,[daily[1].records,week[1].records]],2,2);
 assert.match(lines(r,'GUEST6','DEMO','LIST(F)'),/UNCOMMITTED/);
});
