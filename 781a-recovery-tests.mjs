import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Cold,format} from './docs/781a/cold.js';
import {checkpoint,recover,rescueReel} from './docs/781a/recovery.js';
import {recoveryBoot} from './archive/781a/recovery.mjs';
import {tapeRecords,tapeBytes} from './docs/tape.js';

const fresh=()=>format(readFileSync('docs/781a/system.bin'));
const boot=recoveryBoot();
test('the RDU supplies both MAGIPLS and the linked IMP recovery image',()=>{
  const d=fresh();
  for(const old of [true,false])assert.deepEqual(rescueReel(d,old),recoveryBoot(old));
  d.rdu.fill(0,38*4096,39*4096);
  assert.throws(()=>rescueReel(d),/MAGIPLS/);
  d.files.set(122880,new Uint8Array(4096));
  assert.throws(()=>checkpoint(new Cold(d)),/outside dump range/);
});
test('the guest checkpoints attached users and MAGIPLS restores both tape formats to blank discs',()=>{
  const media=fresh(),m=new Cold(media);
  m.lines('GUEST1','GUEST2');
  m.lines('DEMO','DEMO');
  for(const line of ['EDIT(S)','%BEGIN','WRITE(42,1)','%ENDOFPROGRAM','.','IMP(S,O)'])
    m.lines(line,line.replace('42','55'));
  const reel=checkpoint(m),snapshot=structuredClone(media.files);
  assert.deepEqual(m.lines('RUN(O)','RUN(O)'),[' 42\nCOMMAND:',' 55\nCOMMAND:']);
  for(const b of [boot,recoveryBoot(true)]){
    const {media:d,count,interrupts}=recover(b,reel);
    assert.ok(interrupts>=32);
    assert.equal(count,snapshot.size+52);
    assert.deepEqual(d.rdu,media.rdu);
    assert.deepEqual(d.files,snapshot);
    const next=new Cold(d);
    next.lines('GUEST1','GUEST2');
    next.lines('DEMO','DEMO');
    assert.deepEqual(next.lines('RUN(O)','RUN(O)'),[' 42\nCOMMAND:',' 55\nCOMMAND:']);
  }
});
test('bad page, displaced block and incomplete recording cannot commit a recovery',()=>{
  const m=new Cold(fresh());
  const records=tapeRecords(checkpoint(m));
  for(const damage of [
    r=>r[1][87]^=1,
    r=>r.splice(2,1),
    r=>r.pop(),
    r=>r[0]=r[0].slice(0,4096),
    r=>r[1]=null
  ]){
    const copy=structuredClone(records);
    damage(copy);
    assert.throws(()=>recover(boot,tapeBytes(copy)),/Incomplete recovery/);
  }
  assert.match(m.operator('DUMP'),/MOUNT/);
  m.operator('BUILD');
  assert.throws(()=>checkpoint(m),/BUSY/);
});
test('linker rejects an unresolved PERM import and keeps the mounted disc',()=>{
  const d=fresh(),m=new Cold(d);
  const original=d.rdu.slice();
  m.lines('GUEST1');m.lines('DEMO');
  m.operator('BUILD');
  m.lines('SYSGEN');
  d.spare[37*4096+28+21]=88;
  assert.match(m.lines('SYSGEN')[0],/UNRESOLVED I#PERM\nGENERATION FAILED/);
  assert.equal(m.get(55200),2);
  assert.deepEqual(d.rdu,original);
});
