import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Cold,format} from './docs/781a/cold.js';
import {startBackup,finishBackup} from './docs/781a/online.js';
import {dump,restore} from './archive/781a/backup.mjs';
import {tapeRecords,tapeBytes} from './docs/tape.js';

const fresh=()=>format(readFileSync('docs/781a/system.bin'));
function login(d){
  const m=new Cold(d);
  m.lines('GUEST1','GUEST2');
  m.lines('DEMO','DEMO');
  return m;
}
function paired(m,...commands){
  for(const s of commands)m.lines(s,s.replace('42','55'));
}
function cycle(m,weekly,serial,lines=[]){
  const expected=[0,1].map(q=>dump(structuredClone(m.media),q,serial,weekly));
  startBackup(m,weekly,serial,lines);
  m.run();
  const drives=finishBackup(m);
  return drives.map(({records,verified},q)=>{
    const tape=tapeRecords(tapeBytes(records));
    assert.deepEqual(tape,expected[q]);
    assert.equal(verified,tape.filter(Boolean).length);
    return tape;
  });
}
test('two scheduled executives and two IMP compilations interleave, then independent daily tapes restore',()=>{
  const d=fresh(),m=login(d);
  paired(m,'EDIT(S)','%BEGIN','WRITE(42,1)','%ENDOFPROGRAM','.','CHERISH(S)','EDIT(T)','WEEKLY','.','CHERISH(T)');
  const week=cycle(m,true,1,['IMP(S,O)','IMP(S,O)']);
  assert.deepEqual(m.output,['SAVED\nCOMMAND:','SAVED\nCOMMAND:']);
  const trace=m.trace.map(t=>t.id);
  for(const user of [1,2])for(const exec of [4,5]){
    assert.ok(trace.indexOf(user)>=0&&trace.indexOf(user)<trace.lastIndexOf(exec));
    assert.ok(trace.indexOf(exec)>=0&&trace.indexOf(exec)<trace.lastIndexOf(user));
  }
  assert.deepEqual(m.lines('RUN(O)','RUN(O)'),[' 42\nCOMMAND:',' 55\nCOMMAND:']);
  for(const s of ['EDIT(T)','DAILY','.','PERMIT(T,GUEST2)'])m.lines(s);
  const day=cycle(m,false,2,['LIST(T)','LIST(GUEST1.T)']);
  assert.deepEqual(day.map(t=>t.length),[8,3]);
  assert.deepEqual(m.output,['DAILY\nCOMMAND:','DAILY\nCOMMAND:']);
  assert.equal(m.get(55608),0);
  assert.equal(m.get(55616),0);
  assert.deepEqual(cycle(m,false,3).map(t=>t.length),[3,3]);
  paired(m,'LOGOUT');
  const next=login(restore(restore(d,0,[day[0],week[0]]),1,[day[1],week[1]]));
  assert.deepEqual(next.lines('LIST(T)','LIST(T)'),['DAILY\nCOMMAND:','WEEKLY\nCOMMAND:']);
  assert.match(next.lines(null,'LIST(GUEST1.T)')[1],/DAILY/);
  paired(next,'IMP(S,O)');
  assert.deepEqual(next.lines('RUN(O)','RUN(O)'),[' 42\nCOMMAND:',' 55\nCOMMAND:']);
});
test('readback corruption forces a weekly cycle before further increments',()=>{
  const m=login(fresh());
  paired(m,'EDIT(F)','TEST','.','CHERISH(F)');
  startBackup(m,true,1);
  const drive=m.backupDrives[0],transfer=drive.service.bind(drive);
  drive.service=()=>{
    if(m.get(drive.buffer+4464)===0xffffffff)drive.records[5][95]^=1;
    transfer();
  };
  m.run();
  assert.throws(()=>finishBackup(m),/Tape check on MANAGR/);
  assert.throws(()=>startBackup(m,false,2),/Weekly/);
  assert.deepEqual(cycle(m,true,2).map(t=>t.length),[8,8]);
  assert.deepEqual(m.lines('LIST(F)','LIST(F)'),['TEST\nCOMMAND:','TEST\nCOMMAND:']);
});
test('a connected writer is passed over and the 17-page file remains eligible for the next daily',()=>{
  const d=fresh(),index=d.files.get(2),v=new DataView(index.buffer);
  const p=128+24*65;
  index.set([1,65],p);
  index[p+9]=3;
  index[p+13]=7;
  v.setUint32(16,1);
  v.setUint32(p+16,17);
  v.setUint32(p+20,(3200<<16)+720);
  v.setUint32(3200,800);
  for(let i=0;i<17;i++)d.files.set(i===16?800:720+i,new Uint8Array(4096).fill(i));
  const m=login(d);
  index[p+11]=3;
  index[p+12]=1;
  assert.equal(cycle(m,true,1)[0].length,3);
  assert.equal(index[p+13]&2,2);
  index[p+11]=index[p+12]=0;
  const day=cycle(m,false,2);
  assert.equal(day[0].length,24);
  assert.equal(day[0].at(-3)[24],16);
  assert.equal(index[p+13]&2,0);
});

test('operator starts both tapes after both users have already entered IMP',()=>{
  const m=login(fresh());
  paired(m,'EDIT(S)','%BEGIN','WRITE(42,1)','%ENDOFPROGRAM','.','CHERISH(S)');
  m.input(['IMP(S,O)','IMP(S,O)']);
  let boundary=0;
  for(const step of m.slices(20000)){
    if(!boundary&&[1,2].every(id=>m.trace.some(t=>t.domain===2&&t.id===id))){
      boundary=m.trace.length;
      startBackup(m,true,1,null);
    }
  }
  assert.ok(boundary);
  const ids=m.trace.slice(boundary).map(t=>t.id);
  for(const exec of [4,5])for(const id of [1,2]){
    assert.ok(ids.includes(exec)&&ids.lastIndexOf(id)>ids.indexOf(exec));
  }
  assert.deepEqual(finishBackup(m).map(d=>d.chapters),[1,1]);
  assert.deepEqual(m.output,['SAVED\nCOMMAND:','SAVED\nCOMMAND:']);
  assert.deepEqual(m.lines('RUN(O)','RUN(O)'),[' 42\nCOMMAND:',' 55\nCOMMAND:']);
});

test('saves concurrent with a daily remain eligible until the new contents reach tape',()=>{
  const m=login(fresh());
  paired(m,'EDIT(S)','OLD','.','CHERISH(S)');
  cycle(m,true,1);
  paired(m,'EDIT(S)','NEW');
  startBackup(m,false,2,['.','.']);
  m.run();
  const first=finishBackup(m);
  assert.deepEqual(m.output,['SAVED\nCOMMAND:','SAVED\nCOMMAND:']);
  const next=cycle(m,false,3);
  for(const [q,d] of first.entries()){
    const pages=[d.records,next[q]].filter(r=>r.length>3);
    assert.equal(pages.length,1);
    assert.equal(new TextDecoder().decode(pages[0][5].subarray(40,44)),'NEW\n');
  }
});
