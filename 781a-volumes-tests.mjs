import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {printerOutput} from './docs/781a/printer.js';
import {Cold,format} from './docs/781a/cold.js';
import {migrate,mountVolumes,recoverFiles} from './docs/781a/volumes.js';
import {dump} from './archive/781a/backup.mjs';
import {tapeRecords,tapeBytes} from './docs/tape.js';

const blank=()=>format(readFileSync('docs/781a/system.bin'));
function login(pack=blank()){
  const m=new Cold(pack);
  m.lines('GUEST1','GUEST2');
  m.lines('DEMO','DEMO');
  return m;
}
function file(m,name,line,other=line){
  m.lines('EDIT('+name+')','EDIT('+name+')');
  m.lines(line,other);
  m.lines('.','.');
}
test('guest recovers one quadrant newest first, preserving permissions and the other owner',()=>{
  const m=login();
  file(m,'S','OLD');
  file(m,'T','WEEK');
  m.lines('CHERISH(S)');
  m.lines('CHERISH(T)');
  const week=dump(m.media,0,10,true);
  file(m,'S','NEW');
  m.lines('PERMIT(S,GUEST2)');
  const day=dump(m.media,0,11);
  const target=login();
  for(const s of ['EDIT(A)','UNCHANGED','.'])target.lines(null,s);
  const pack=recoverFiles(target.media,[[day,week],null],11).media;
  const r=login(pack);
  assert.deepEqual(r.lines('LIST(S)','LIST(A)'),['NEW\nCOMMAND:','UNCHANGED\nCOMMAND:']);
  assert.deepEqual(r.lines('LIST(T)','LIST(GUEST1.S)'),['WEEK\nCOMMAND:','NEW\nCOMMAND:']);
  const bad=structuredClone(day);
  bad[3][30]=50;
  for(const tapes of [[day],[bad,week],[week,day],[day,week.slice(0,-1)]])
    assert.throws(()=>recoverFiles(target.media,[tapes,null],11),/RECOVER/);
  assert.equal(target.media.files.get(2)[19],0);
});
test('four idle periods archive two copies of protected files and destroy unused unprotected files',()=>{
  const m=login();
  file(m,'S','ONE','TWO');
  file(m,'T','TEMP');
  m.lines('CHERISH(S)','CHERISH(S)');
  m.lines('PERMIT(S,GUEST2)');
  for(let period=1;period<=4;period++)assert.deepEqual(migrate(m).map(t=>t.chapters),[0,0,0,0]);
  m.lines(null,'LIST(T)');
  const reels=migrate(m);
  assert.deepEqual(reels.map(t=>t.chapters),[1,1,1,1]);
  assert.deepEqual(reels[0].bytes,reels[1].bytes);
  assert.deepEqual(reels[2].bytes,reels[3].bytes);
  assert.deepEqual(m.lines('FLIST','FLIST'),['COMMAND:','T\nCOMMAND:']);
  const r=login(m.media);
  mountVolumes(r,reels,1);
  assert.deepEqual(r.lines('FINDFILE(S)','FINDFILE(S)'),['GUEST1.S 29/03/74 1\nCONTINUE SEEK?','GUEST2.S 29/03/74 1\nCONTINUE SEEK?']);
  r.lines('NO','N');
  assert.deepEqual(r.lines('RESTORE(S)','RESTORE(S)'),Array(2).fill('COMMAND:\nS RESTORED\n'));
  assert.ok(r.trace.some(t=>t.id===6));
  assert.deepEqual(r.lines('LIST(S)','LIST(S)'),['ONE\nCOMMAND:','TWO\nCOMMAND:']);
  assert.match(r.lines('RESTORE(S)','LIST(GUEST1.S)')[1],/NOT FOUND/);
});
test('an explicit request can archive an unprotected file and the newest matching chapter wins',()=>{
  const m=login(),reels=[];
  for(const name of ['A','S'])file(m,name,'OLD');
  m.lines('ARCHIVE(S)');
  reels.push(...migrate(m));
  file(m,'S','NEW');
  m.lines('ARCHIVE(A)');
  m.lines('ARCHIVE(S)');
  reels.push(...migrate(m));
  assert.equal(m.lines('FINDFILE(S)')[0],'GUEST1.S 08/03/74 1\nCONTINUE SEEK?');
  assert.equal(m.lines('YES')[0],'GUEST1.S 01/03/74 1\nCONTINUE SEEK?');
  assert.equal(m.lines('Y')[0],'SEARCH ENDS\nCOMMAND:');
  mountVolumes(m,reels);
  const real=reels[4].bytes,tape=tapeRecords(real);
  tape[8][41]=84;
  reels[4].bytes=tapeBytes(tape);
  assert.match(m.lines('RESTORE(S)')[0],/RESTORE FAILED/);
  assert.equal(m.lines('FLIST')[0],'COMMAND:');
  reels[4].bytes=real;
  assert.match(m.lines('RESTORE(S)')[0],/RESTORED/);
  assert.equal(m.lines('LIST(S)')[0],'NEW\nCOMMAND:');
});
test('second reel readback failure keeps the nominated disc file and catalogue intact',()=>{
  const m=login();
  file(m,'S','SAFE');
  m.lines('ARCHIVE(S)');
  const run=m.run.bind(m);
  m.run=()=>{
    const drive=m.backupDrives[0].other,service=drive.service.bind(drive);
    drive.service=()=>{
      if(m.get(drive.buffer+4464)===0xffffffff)drive.records[5][100]^=1;
      service();
    };
    return run();
  };
  assert.throws(()=>migrate(m),/MIGRATE/);
  m.run=run;
  assert.equal(m.lines('LIST(S)')[0],'SAFE\nCOMMAND:');
  assert.match(m.lines('FINDFILE(S)')[0],/SEARCH ENDS/);
});

test('both guest readers recover a seventeenth page from a noncontiguous extent',()=>{
  const d=blank(),index=d.files.get(2),v=new DataView(index.buffer);
  const p=128+24*65;
  index.set([1,65],p);
  index[p+9]=3;
  index[p+13]=7;
  v.setUint32(16,1);
  v.setUint32(p+16,17);
  v.setUint32(p+20,(3200<<16)+720);
  v.setUint32(3200,800);
  for(let i=0;i<17;i++)d.files.set(i===16?800:720+i,new Uint8Array(4096).fill(i));
  const checkpoint=dump(d,0,1,true);
  const r=recoverFiles(blank(),[[checkpoint],null],1);
  assert.deepEqual(r.media.files.get(736),d.files.get(800));
  const m=login(d);
  m.lines('ARCHIVE(A)');
  const tapes=migrate(m);
  mountVolumes(m,tapes);
  assert.match(m.lines('RESTORE(A)')[0],/RESTORED/);
  const cell=v.getUint16(p+20);
  assert.ok(cell>=3200);
  assert.deepEqual(d.files.get(v.getUint32(cell)),new Uint8Array(4096).fill(16));
  assert.equal(new Cold(d).operator('STATUS'),'EMAS 781A  RDU A');
});

test('dated copies, RENAME, owner listings and the guest printer',()=>{
  const m=login();
  file(m,'S','OLD');
  m.lines('ARCHIVE(S)');
  const reels=migrate(m);
  assert.match(printerOutput(m.media,0),/GUEST1.S 01\/03\/74 1 PAGES ARCHIVED A\+B 1 CHAPTER 1/);
  file(m,'S','NEW');
  m.lines('ARCHIVE(S)');
  reels.push(...migrate(m));
  mountVolumes(m,reels);
  const listing='GUEST1.S 08/03/74 1\nGUEST1.S 01/03/74 1\n';
  assert.equal(m.lines('FINDFILE')[0],listing+'COMMAND:');
  assert.ok(m.trace.some(t=>t.id===1&&t.domain===0&&t.archive));
  m.lines('FINDFILE(,.LP)');
  assert.equal(printerOutput(m.media,0,true),listing);
  m.lines('FINDFILE(,OUT)');
  assert.equal(m.lines('LIST(OUT)')[0],listing+'COMMAND:');
  assert.match(m.lines('RESTORE(S,31/02/74)')[0],/NOT FOUND/);
  m.lines('RESTORE(S)');
  assert.match(m.lines('RENAME(S,OUT)')[0],/NOT FOUND/);
  m.lines('RENAME(S,NEW)');
  m.lines('RESTORE(S,01/03/74)');
  assert.match(m.lines('LIST(S)')[0],/^OLD/);
  assert.match(m.lines('LIST(NEW)')[0],/^NEW/);
});

test('the operator can mount while IMP runs, or decline, without reserving the file name',()=>{
  const m=login();
  for(const s of ['EDIT(S)','%BEGIN','WRITE(42,1)','%ENDOFPROGRAM','.'])m.lines(s,s);
  m.lines('ARCHIVE(S)');
  const tapes=migrate(m);
  mountVolumes(m,tapes,'manual');
  function request(){
    assert.equal(m.lines('RESTORE(S)')[0],'COMMAND:');
    assert.deepEqual(m.channel.mount,{q:0,serial:1,chapter:1});
  }
  request();
  m.channel.respond(null);
  assert.match(m.lines('FLIST')[0],/RESTORE FAILED/);
  request();
  m.channel.respond(tapes[2]);
  assert.match(m.lines('FLIST')[0],/RESTORE FAILED/);
  request();
  for(const s of ['EDIT(S)','REPLACEMENT','.'])m.lines(s);
  m.channel.respond(tapes[0]);
  assert.match(m.lines('FLIST')[0],/RESTORE FAILED/);
  assert.match(m.lines('LIST(S)')[0],/^REPLACEMENT/);
  m.lines('RENAME(S,T)');
  request();
  m.input(['FLIST','IMP(S,O)']);
  const before=m.channel.interrupts;
  for(const _ of m.slices(20000)){
    if(m.channel.mount&&m.trace.some(t=>t.id===2&&t.domain===2))m.channel.respond(tapes[1]);
  }
  assert.match(m.output[0],/S RESTORED/);
  assert.match(m.output[1],/SAVED/);
  assert.ok(m.channel.interrupts>before);
  assert.match(m.lines(null,'RUN(O)')[1],/ 42/);
  const drive=m.volumeDrive,position=drive.position;
  m.set(drive.buffer+4464,80);
  drive.service();
  assert.equal(m.get(drive.buffer+4468),1);
  assert.equal(drive.position,position);
  const history=m.channel.history;
  assert.equal(new Set(history.map(t=>t.selector)).size,4);
  assert.ok(history.some(t=>t.op===-1&&t.end>t.begin));
});

test('simultaneous transfers on four decks contend for a single path',()=>{
  const m=new Cold(blank());
  const issued=[];
  const drives=Array.from({length:4},(_,unit)=>({
    selector:0x210+unit,service:()=>issued.push(unit)
  }));
  // MANAGR and ENGINR can each address two decks on alternate requests.
  // Use both primary decks together, then both duplicate decks.
  for(const offset of [0,2]){
    m.backupDrives=drives.slice(offset,offset+2);
    for(let q=0;q<2;q++){
      m.set(94576+q*8192,4120);
      m.channel.submit(q);
    }
    const [a,b]=m.channel.events;
    assert.equal(a.requested,b.requested);
    assert.equal(b.begin,a.end);
    assert.ok(b.begin>b.requested);
    m.channel.wait();
    assert.equal(m.get(55460),2);
    assert.equal(m.get(55464),1);
    m.channel.wait();
    m.set(55460,0);
    m.set(55464,0);
  }
  assert.deepEqual(issued,[0,1,2,3]);
});
