// Extended checks use disposable discs. No browser storage is opened.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Cold,format} from './docs/781a/cold.js';

const media=format(readFileSync(new URL('docs/781a/system.bin',import.meta.url)));
const seed=media.rdu.slice();
let m=new Cold(media);
for(const unit of ['A','B']){
  assert.equal(m.operator('STATUS'),'EMAS 781A  RDU '+unit);
  assert.match(m.operator('BUILD'),/ENABLED/);
  m.lines('GUEST1');
  m.lines('DEMO');
  for(let stage=0;stage<5;stage++){
    const result=m.lines('SYSGEN')[0];
    assert.match(result,/VERIFIED/);
    console.log(unit,result.split('\n')[0]);
  }
  m.lines('LOGOUT');
  assert.equal(m.operator('CHANGE'),'SYSTEM CLOSED');
  assert.equal(m.get(55204),2);
  [media.rdu,media.spare]=[media.spare,media.rdu];
  media.spare.fill(0);
  m=new Cold(media);
}
assert.equal(m.operator('STATUS'),'EMAS 781A  RDU A');
assert.equal(seed.findIndex((v,i)=>v!==media.rdu[i]),-1);
console.log('Second generation reproduces the seed RDU byte for byte.');

m.lines('GUEST1');
m.lines('DEMO');
m.lines('EDIT(B)');
const line='A'.repeat(120);
for(let i=0;i<1083;i++)assert.equal(m.lines(line)[0],'>');
assert.match(m.lines('.')[0],/SAVED/);
const index=new DataView(media.files.get(2).buffer);
assert.equal(index.getUint32(8),223);
m=new Cold(media);
m.lines('GUEST1');
m.lines('DEMO');
const text=m.lines('LIST(B)')[0];
assert.ok(text===(line+'\n').repeat(1083)+'COMMAND:','32-page source changed during restart');
m.lines('EDIT(B)');
m.lines('SHORT');
m.lines('.');
assert.equal(m.lines('LIST(B)')[0],'SHORT\nCOMMAND:');
assert.equal(index.getUint32(8),224);
console.log('Read 131,043 source bytes after restart and released the second section on truncation.');
