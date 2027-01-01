import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {request,panel} from './docs/781a/unit-record.js';
import {Cold,format} from './docs/781a/cold.js';

import {checkpoint,recover,rescueReel} from './docs/781a/recovery.js';
import {startBackup,finishBackup} from './docs/781a/online.js';
import {migrate,mountVolumes} from './docs/781a/volumes.js';
import {recoveryBoot} from './archive/781a/recovery.mjs';

const day=process.argv.includes('--day');
const working=day&&process.argv.includes('--shift');
const second=day?4:2;
let media=format(readFileSync(new URL(day?'build/781a/day.bin':'docs/781a/system.bin',import.meta.url)));
const original=media.rdu.slice();
const seed=Array.from({length:28},(_,i)=>media.files.get(i===27?84448:83128+i));
let m=new Cold(media,working?()=>Date.UTC(1974,2,5,8):undefined);
function users(){
  m.lines('GUEST1','GUEST'+second);
  assert.ok(m.lines('DEMO','DEMO').every(s=>s.endsWith('COMMAND:')));
}
function compare(a,b,name){
  const first=a.findIndex((x,i)=>x!==b[i]);
  if(first!==-1)throw Error(name+' differs at '+first+' ('+a[first]+' vs '+b[first]+')');
}
function run(){
  for(const line of ['EDIT(S)','%BEGIN','WRITE(42,1)','%ENDOFPROGRAM','.','IMP(S,O)'])
    m.lines(line,line.replace('42','55'));
  assert.deepEqual(m.lines('RUN(O)','RUN(O)'),[' 42\nCOMMAND:',' 55\nCOMMAND:']);
}
users();
if(!working)run();
for(const target of [93000,93032]){
  assert.equal(m.operator('LINKMAP'),'LINKMAP');
  assert.match(m.operator('REBUILD'),/ENABLED/);
  for(const stage of ['IMP 9/18','RUNTIME','PERMRTS','SUPERVISOR','DIRECTOR','DEMONS','BASEFILE']){
    const start=m.cpu.steps;
    m.input(['SYSGEN',null]);
    let sent=false;
    for(const step of m.slices(1000000)){
      if(!sent&&stage==='IMP 9/18'&&step>2000000){
        m.message('OPERATOR TEST');
        sent=true;
      }
    }
    const answer=m.output[0];
    console.log(target,stage,m.cpu.steps-start,answer.slice(-120));
    assert.ok(answer.includes(stage+'\nVERIFIED'));
    if(stage==='PERMRTS')assert.match(answer,/S#LPUT 1AB988[\s\S]*IPL\nMAGIPLS\nMINPERM/);
    if(stage==='IMP 9/18'){
      assert.match(answer,/S#LPUT 1AB968/);
      assert.match(answer,/OPERATOR TEST/);
      for(let i=0;i<28;i++)compare(seed[i],media.files.get(target+i),'compiler page '+i);
      m.reads.clear();
    }
  }
  assert.ok(m.reads.has(target)&&m.reads.has(target+27)&&m.reads.has(target+28)&&m.reads.has(target+29));
  m.lines('LOGOUT','LOGOUT');
  assert.equal(m.operator('CHANGE'),'SYSTEM CLOSED');
  [media.rdu,media.spare]=[media.spare,media.rdu];
  const expected=original.slice(),view=new DataView(expected.buffer);
  view.setUint32(1804,target);
  if(target===93000)for(const i of [1803,32*4096+735,33*4096+735])expected[i]=1;
  compare(expected,media.rdu,'RDU');
  media.spare.fill(0);
  for(let i=0;i<30;i++){
    const old=target===93000?(i<27?83128+i:[84448,84451,84449][i-27]):93000+i;
    media.files.delete(old);
  }
  if(working){
    const forbidden=[82640,82641,82642,82643,82644,82645,82656];
    for(const n of forbidden)media.files.delete(n);
    const rebuilt=new Cold(media,()=>Date.UTC(1974,2,5,9));
    const tape=checkpoint(rebuilt);
    const reel=rescueReel(media);
    const {media:blank,count}=recover(reel,tape);
    compare(media.rdu,blank.rdu,'shift RDU');
    assert.equal(blank.files.size,media.files.size);
    for(const [n,page] of media.files)compare(page,blank.files.get(n),'shift page '+n);
    console.log('Shift recovery',count,'pages');
    const {shift}=await import('./verify-781a-shift.mjs');
    const next=shift(blank);
    assert.ok(next.reads.has(93000)&&next.reads.has(90000));
    console.log('Second shift on recovered RDU B',next.operator('STATUS'));
    break;
  }
  m=new Cold(media);
  users();
  assert.deepEqual(m.lines('RUN(O)','RUN(O)'),[' 42\nCOMMAND:',' 55\nCOMMAND:']);
  run();
  console.log('Fresh IPL and both users compiled and ran again');
  const daytime=new Cold(structuredClone(media));
  daytime.lines('GUEST1','GUEST'+second);
  daytime.lines('DEMO','DEMO');
  request(daytime,{action:'read',lines:['IMP(S,O)','IMP(S,O)'],
    text:"//GUEST1 JOB 'BOOT'\n// EXEC IMP\n//SYSIN DD *\n%BEGIN\nWRITE(73,1)\n%ENDOFPROGRAM\n//\n"});
  assert.deepEqual(daytime.run(),['SAVED\nCOMMAND:','SAVED\nCOMMAND:']);
  assert.ok(daytime.trace.some(x=>x.id===(day?11:7)&&x.domain===2));
  request(daytime,{action:'print'});
  daytime.run();
  assert.match(panel(daytime,'print').listing,/\n 73\n[\s\S]*RETURN CODE 0/);
  console.log('Rebuilt DEMONS compiled and ran alongside both foreground compilers');
  for(const line of ['EDIT(J)','IMP(S,NIGHTO)','RUN(NIGHTO)','.','DETACH(J)','LOGOUT'])
    daytime.lines(line,line);
  assert.equal(panel(daytime).jobs.filter(j=>j.state===6).length,2);
  const night=new Cold(structuredClone(daytime.media));
  request(night,{action:'night'});
  night.run();
  const ids=new Set(night.trace.filter(t=>t.domain===2).map(t=>t.id));
  assert.deepEqual(ids,new Set([1,second]));
  night.lines('GUEST1','GUEST'+second);
  night.lines('DEMO','DEMO');
  assert.deepEqual(night.lines('RUN(NIGHTO)','RUN(NIGHTO)'),[' 42\nCOMMAND:',' 55\nCOMMAND:']);
  console.log('Owner jobs survived IPL and built both permanent objects on the night shift');
  m.lines('CHERISH(S)','CHERISH(S)');
  startBackup(m,true,target,['RUN(O)','RUN(O)']);
  assert.deepEqual(m.run(),[' 42\nCOMMAND:',' 55\nCOMMAND:']);
  assert.deepEqual(finishBackup(m).map(d=>d.chapters),[1,1]);
  console.log('Guest-built MANAGR and ENGINR backed up both sources');
  // Exercise the new VOLUMES image on a copy, leaving the checkpoint intact.
  const trial=new Cold(structuredClone(media));
  trial.lines('GUEST1','GUEST'+second);
  trial.lines('DEMO','DEMO');
  trial.lines('ARCHIVE(S)','ARCHIVE(S)');
  mountVolumes(trial,migrate(trial));
  assert.deepEqual(trial.lines('RESTORE(S)','RESTORE(S)'),Array(2).fill('COMMAND:\nS RESTORED\n'));
  assert.ok(trial.trace.some(t=>t.id===(day?10:6)));
  console.log('Guest-built VOLUMES restored both sources');
  const reel=checkpoint(m);
  const boot=rescueReel(media,target===93032);
  compare(boot,recoveryBoot(target===93032),'rescue reel');
  const restored=recover(boot,reel);
  compare(media.rdu,restored.media.rdu,'restored RDU');
  assert.equal(restored.media.files.size,media.files.size);
  for(const [n,page] of media.files)compare(page,restored.media.files.get(n),'restored page '+n);
  media=restored.media;
  m=new Cold(media);
  users();
  assert.deepEqual(m.lines('RUN(O)','RUN(O)'),[' 42\nCOMMAND:',' 55\nCOMMAND:']);
  run();
  console.log('Restored',restored.count,'pages to blank discs and ran both compilers');
}
