import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Cold,format} from './docs/781a/cold.js';

const image=readFileSync(new URL('docs/781a/system.bin',import.meta.url));
const fresh=()=>format(image);
const both=line=>[line,line];
function login(m){
  assert.deepEqual(m.lines('GUEST1','GUEST2'),both('PASSWORD:'));
  const result=m.lines(...both('DEMO'));
  assert.ok(result.every(x=>x.endsWith('COMMAND:')));
}
test('IPL from reset, DEMONS first and login before user allocation',()=>{
  const media=fresh(),m=new Cold(media);
  assert.deepEqual(m.output,both('SYSTEM NAME:'));
  assert.equal(m.loads[0].title,'System reset');
  assert.equal(m.loads.at(-1).title,'Channel complete');
  assert.equal(m.loads.filter(x=>x.title.includes('Read data')).length,17);
  assert.ok(m.trace.every(x=>x.id===3));
  assert.equal(m.reads.has(82640),false);
  assert.deepEqual(m.lines('GUEST1',null),['PASSWORD:','']);
  assert.deepEqual(m.lines('WRONG',null),['SYSTEM NAME:','']);
  assert.equal(m.reads.has(82640),false);
  login(m);
  assert.ok(m.trace.some(x=>x.id===1&&x.pc===16));
  const shared=m.trace.filter(x=>x.domain===0&&x.refs===2&&x.base&&x.gla);
  assert.ok(shared.some(a=>shared.some(b=>a.id!==b.id&&a.base===b.base&&a.gla!==b.gla)));
  assert.deepEqual(m.lines('LOGOUT','FLIST'),['SYSTEM NAME:','COMMAND:']);
  assert.deepEqual(m.lines('GUEST1',null),['PASSWORD:','']);
  assert.match(m.lines('DEMO',null)[0],/COMMAND:$/);
});
test('guest writes, connects, protects and reloads files from disc alone',()=>{
  let m=new Cold(fresh());
  login(m);
  const pair=line=>m.lines(...both(line));
  pair('EDIT(S)');pair('%BEGIN');
  m.lines('WRITE(42,1)','WRITE(55,1)');
  pair('%ENDOFPROGRAM');
  assert.deepEqual(pair('.'),both('SAVED\nCOMMAND:'));
  assert.deepEqual(pair('IMP(S,O)'),both('SAVED\nCOMMAND:'));
  assert.deepEqual(pair('RUN(O)'),[' 42\nCOMMAND:',' 55\nCOMMAND:']);
  pair('PERMIT(S,R)');
  pair('EDIT(S)');pair('UNWANTED');
  assert.deepEqual(pair('.'),both('NO WRITE ACCESS\nCOMMAND:'));
  const disc=structuredClone(m.media);
  for(const q of [0,40960]){
    assert.equal(disc.files.get(q)[90],192);
    assert.ok(disc.files.has(q+720)&&disc.files.has(q+721));
    disc.files.get(q).fill(255);
    const idx=disc.files.get(q+2);
    const p=128+24*'S'.charCodeAt(0);
    idx[p+11]=3;idx[p+12]=1;
  }
  m=new Cold(disc);
  assert.equal(disc.files.get(0)[90],192);
  assert.equal(disc.files.get(2)[128+24*83+12],0);
  login(m);
  assert.deepEqual(pair('RUN(O)'),[' 42\nCOMMAND:',' 55\nCOMMAND:']);
  assert.ok(!m.trace.some(x=>x.domain===2));
  assert.match(pair('LIST(S)')[0],/WRITE\(42,1\)/);
  pair('PERMIT(S,RW)');
  pair('EDIT(T)');pair('THIRD');
  assert.deepEqual(pair('.'),both('SAVED\nCOMMAND:'));
  assert.equal(disc.files.get(0)[90],224);
});
test('guest rejects owner mismatch and multiply allocated pages',()=>{
  const bad=fresh();
  bad.files.get(2)[1]=0;
  assert.throws(()=>new Cold(bad),/FILE INDEX FAULT/);
  const badBase=fresh();
  new DataView(badBase.files.get(2).buffer).setUint32(64,720);
  assert.throws(()=>new Cold(badBase),/FILE INDEX FAULT/);
  const second=fresh(),v=new DataView(second.files.get(2).buffer);
  v.setUint32(16,2);
  for(const p of [128,152]){
    v.setUint8(p,1);v.setUint8(p+1,p-60);
    v.setUint32(p+16,1);v.setUint32(p+20,720);
  }
  assert.throws(()=>new Cold(second),/FILE INDEX FAULT/);
});
test('a damaged initial channel command cannot silently fall back to a prepared system',()=>{
  const disc=fresh();
  disc.rdu[8]=0;
  assert.throws(()=>new Cold(disc),/Unsupported disc command/);
});

test('P3 reads its channel program from the disc and checks completion',()=>{
  const bad=fresh();
  bad.rdu[2560]=0;
  assert.throws(()=>new Cold(bad),/Unsupported disc command/);
  const wrongStatus=fresh();
  wrongStatus.rdu[1764]^=1;
  assert.throws(()=>new Cold(wrongStatus),/CPU stopped/);
});
