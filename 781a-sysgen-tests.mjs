import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Cold,format} from './docs/781a/cold.js';

const image=readFileSync(new URL('docs/781a/system.bin',import.meta.url));
const fresh=()=>format(image);
const pair=x=>[x,x];
function login(m){
  m.lines('GUEST1','GUEST2');
  assert.ok(m.lines(...pair('DEMO')).every(x=>x.endsWith('COMMAND:')));
}

test('DEMONS attaches both consoles, detaches and preserves one master until logout',()=>{
  const d=fresh(),m=new Cold(d);
  m.lines('GUEST2');
  m.lines('DEMO');
  assert.equal(m.get(55416),0);
  assert.equal(m.get(55432),16);
  assert.ok(d.files.has(16)&&d.files.has(21));
  m.lines(null,'GUEST2');
  assert.equal(m.lines(null,'DEMO')[1],'CONSOLE ATTACHED');
  assert.equal(m.get(55808),0);
  assert.deepEqual(m.lines('EDIT(A)','FIRST'),pair('>'));
  assert.match(m.lines(null,'.')[1],/SAVED/);
  assert.equal(m.lines('DETACH')[0],'SYSTEM NAME:');
  assert.equal(m.lines(null,'DETACH')[1],'SYSTEM NAME:');
  assert.match(m.operator('CLOSE'),/USERS/);
  m.lines('GUEST2');
  assert.equal(m.lines('DEMO')[0],'COMMAND:');
  assert.equal(m.lines('LIST(A)')[0],'FIRST\nCOMMAND:');
  m.lines('LOGOUT');
  assert.equal(m.get(55432),0);
  assert.equal(m.operator('CHANGE'),'PACK INCOMPLETE');
  assert.equal(m.operator('CLOSE'),'SYSTEM CLOSED');
  assert.throws(()=>m.lines('GUEST1'),/closed/);
});

test('Director serialises cross-owner connections and revokes a named read grant',()=>{
  const m=new Cold(fresh());
  login(m);
  m.lines('EDIT(S)');m.lines('PUBLIC');m.lines('.');
  assert.match(m.lines(null,'LIST(GUEST1.S)')[1],/NOT FOUND/);
  m.lines('PERMIT(S,GUEST2)');
  assert.deepEqual(m.lines('LIST(S)','LIST(GUEST1.S)'),pair('PUBLIC\nCOMMAND:'));
  assert.equal(m.get(55608),0);
  assert.equal(m.get(55612),0);
  m.lines('PERMIT(S,RW)');
  assert.match(m.lines(null,'LIST(GUEST1.S)')[1],/NOT FOUND/);
  m.lines('DESTROY(S)');
  assert.equal(m.lines('FLIST')[0],'COMMAND:');
  assert.equal(m.media.files.get(0)[90],0);
});

test('two extents survive startup, release the continuation cell on truncation and reject duplicate claims',()=>{
  const d=fresh(),index=new DataView(d.files.get(2).buffer);
  const off=128+24*65;
  index.setUint32(16,1);
  index.setUint8(off,1);
  index.setUint8(off+1,65);
  index.setUint8(off+9,3);
  index.setUint32(off+16,17);
  index.setUint32(off+20,(3200<<16)+720);
  index.setUint32(3200,735);
  assert.throws(()=>new Cold(structuredClone(d)),/FILE INDEX FAULT/);
  index.setUint32(3200,800);
  const m=new Cold(d);
  assert.equal(index.getUint32(8),223);
  assert.equal(d.files.get(0)[100],128);
  login(m);
  m.lines('EDIT(A)');m.lines('SHORT');m.lines('.');
  assert.equal(index.getUint32(8),224);
  assert.equal(d.files.get(0)[90],128);
  assert.equal(d.files.get(0)[100],0);
  assert.equal(m.lines('LIST(A)')[0],'SHORT\nCOMMAND:');
});

test('guest compiles and verifies a second pack, boots without the original and runs both saved objects',()=>{
  const d=fresh(),m=new Cold(d);
  login(m);
  for(const cmd of ['EDIT(S)','%BEGIN'])m.lines(...pair(cmd));
  m.lines('WRITE(42,1)','WRITE(55,1)');
  for(const cmd of ['%ENDOFPROGRAM','.','IMP(S,O)'])m.lines(...pair(cmd));
  assert.match(m.lines('SYSGEN')[0],/NOT ENABLED/);
  assert.match(m.operator('BUILD'),/ENABLED/);
  assert.match(m.lines(null,'SYSGEN')[1],/INVALID COMMAND/);
  for(const part of ['RUNTIME','SUPERVISOR','DIRECTOR','DEMONS','BASEFILE']){
    assert.match(m.lines('SYSGEN')[0],new RegExp(part+'\\nVERIFIED'));
  }
  assert.equal(m.operator('CHANGE'),'USERS STILL PRESENT');
  m.lines(...pair('LOGOUT'));
  assert.equal(m.operator('CHANGE'),'SYSTEM CLOSED');
  assert.equal(m.get(55204),2);
  assert.equal(new Set(m.writes.filter(x=>x>=1100000)).size,52);
  const expected=d.rdu.slice();
  for(const at of [1803,32*4096+735,33*4096+735])expected[at]=1;
  assert.equal(d.spare.findIndex((b,i)=>b!==expected[i]),-1,'Unexpected RDU byte difference');
  for(const n of [0,1,2,3,4,5,16]){
    assert.deepEqual(d.files.get(90000+n),d.files.get(82640+n)??new Uint8Array(4096));
    d.files.delete(82640+n);
  }
  d.rdu.fill(0);
  const next=new Cold({rdu:d.spare,files:d.files});
  assert.equal(next.operator('STATUS'),'EMAS 781A  RDU B');
  login(next);
  assert.deepEqual(next.lines(...pair('RUN(O)')),[' 42\nCOMMAND:',' 55\nCOMMAND:']);
  assert.ok(next.reads.has(90000)&&next.reads.has(90016));
  assert.ok(!next.reads.has(82640));
});

test('an operator notice received during IMP returns through the BCI and resumes the interrupted process',()=>{
  const m=new Cold(fresh());
  login(m);
  for(const s of ['EDIT(S)','%BEGIN','WRITE(42,1)','%ENDOFPROGRAM','.'])m.lines(s);
  m.input(['IMP(S,O)',null]);
  let sent=false;
  for(const steps of m.slices(10000)){
    if(!sent&&steps>150000){
      m.message('OPERATOR NOTICE');
      sent=true;
    }
  }
  assert.equal(m.get(55220),1);
  assert.deepEqual(m.output,['OPERATOR NOTICE\nSAVED\nCOMMAND:','']);
  assert.equal(m.lines('RUN(O)')[0],' 42\nCOMMAND:');
});

test('a cancelled or restarted generation releases the staged compiler selection',()=>{
  for(const [cmd,phase] of [['BUILD',1],['REBUILD',7],['CANCEL',0]]){
    const m=new Cold(fresh());
    m.operator('REBUILD');
    // Simulate the selections after assembly without a full compiler run.
    m.set(55208,93000);
    m.set(55212,1);
    m.set(55216,1);
    m.operator(cmd);
    assert.equal(m.get(55200),phase);
    for(const field of [55208,55212,55216])assert.equal(m.get(field),0);
    assert.equal(m.operator('CHANGE'),'PACK INCOMPLETE');
  }
});
