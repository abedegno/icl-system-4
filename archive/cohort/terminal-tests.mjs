import {boot,each,login} from './six.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
const bytes=s=>Buffer.from(s);
const ring=i=>53248+288*(i-1);
test('Six wrapped rings, no partial acceptance on overflow, ETX at the last station',()=>{
 const m=boot();login(m);
 for(let i=1;i<=6;i++)m.set(ring(i)+12,125);
 assert.deepEqual(m.lines(...each(()=>'PARTTEST')),each(()=>'PART RETURNED\nCOMMAND:'));
 assert.equal(m.get(1035244),6);
 assert.equal(m.get(1046532),0);
 m.receive(...each(i=>bytes(i===6?'FLIST'+' '.repeat(122):'')));m.run();
 assert.throws(()=>m.receive(...each(i=>bytes(i===6?'!!':'FLIST\n'))),/Transfer/);
 for(let i=1;i<6;i++)assert.equal(m.get(ring(i)+280),0);
 m.receive(...each(i=>bytes(i===6?'\x03':'')));
 assert.equal(m.run()[5],'COMMAND:');
 assert.deepEqual(each(i=>m.get(ring(i)+284)),[0,0,0,0,0,1]);
});
test('Sixth station interrupts a running compiler on station one',()=>{
 const m=boot();login(m);
 for(const s of ['EDIT(S)','%BEGIN','WRITE(91,1)','%ENDOFPROGRAM','.'])m.lines(s);
 m.input(['IMP(S,O)']);
 let sent=false;
 for(const _ of m.slices(100)){
  if(!sent&&m.cpu.state===1&&m.get(m.get(41060)+120)===1&&(m.cpu.scratch[32]&16)&&!m.cpu.testPending){
   m.indicate(5,bytes('PARTTEST\x03'));
   sent=true;
  }
 }
 assert.ok(sent);
 assert.deepEqual(m.output,['SAVED\nCOMMAND:','','','','','PART RETURNED\nCOMMAND:']);
 assert.equal(m.get(ring(6)+284),1);
 assert.equal(m.get(62900),0);
 assert.equal(m.lines('RUN(O)')[0],' 91\nCOMMAND:');
});
test('DEMONS rejects a bad password, attaches the last console to an existing process and releases both',()=>{
 const m=boot();
 const last=s=>m.lines(null,null,null,null,null,s)[5];
 assert.equal(m.lines('GUEST1')[0],'PASSWORD:');
 assert.match(m.lines('DEMO')[0],/COMMAND:$/);
 const original=m.get(55416);
 assert.ok(original);
 assert.equal(last('GUEST1'),'PASSWORD:');
 assert.equal(last('WRONG'),'SYSTEM NAME:');
 assert.equal(m.get(ring(6)+272),0);
 assert.equal(last('GUEST1'),'PASSWORD:');
 assert.match(last('DEMO'),/CONSOLE ATTACHED/);
 assert.equal(m.get(55416),original);
 assert.equal(m.get(ring(1)+272),1);
 assert.equal(m.get(ring(6)+272),1);
 assert.deepEqual(each(i=>m.get(55400+16*i)),[original,0,0,0,0,0]);
 m.lines('STOP');
 assert.equal(m.get(ring(1)+272),0);
 assert.equal(m.get(ring(6)+272),0);
});
