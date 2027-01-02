import {Session,clock,media} from './target.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
const bytes=s=>Buffer.from(s);
function login(){
 const m=new Session(media(),clock);
 m.receive(bytes('GUEST1\x19DEMO\n'),bytes('GUEST4\nDEMO\n'));
 for(const out of m.run())assert.match(out,/PASSWORD:[\s\S]*COMMAND:$/);
 return m;
}
test('Two wrapped console transfers and PART service accounting',()=>{
 const m=login();
 for(const b of [53248,53760])m.set(b+12,125);
 assert.equal(m.operator('AUTO'),'AUTO');
 assert.deepEqual(m.lines('PARTTEST','PARTTEST'),Array(2).fill('PART RETURNED\nCOMMAND:'));
 for(let i=1;i<=5;i++)assert.ok(m.get(1035232+4*i)>0);
 assert.equal(m.get(1035244),2);
 assert.equal(m.get(62912),m.get(1035248));
 assert.equal(m.get(62916),m.get(1035252));
 assert.equal(m.get(1046532),0);
});
test('Incomplete block holds output at one station only',()=>{
 const m=login();
 m.set(53252,124);
 m.receive(bytes('PARTTEST\nFLI'),bytes('PARTTEST\n'));
 assert.deepEqual(m.run(),['','PART RETURNED\nCOMMAND:']);
 assert.equal(m.held[0],'PART RETURNED\n');
 m.receive(bytes('ST\x03FLIST\x19'));
 assert.equal(m.run()[0],'PART RETURNED\nCOMMAND:');
 assert.equal(m.get(53248+284),1);
 assert.equal(m.get(53248+280),0);
 assert.equal(m.get(53248),0);
});
test('Overflow rejects entire paired transfer, ETX restarts after full ring',()=>{
 const m=login();
 m.receive(bytes('FLIST'+' '.repeat(122)));
 m.run();
 assert.throws(()=>m.receive(bytes('!!'),bytes('FLIST\n')),/Transfer/);
 assert.equal(m.get(53760+280),0);
 m.receive(bytes('\x03'));
 assert.equal(m.run()[0],'COMMAND:');
 assert.equal(m.get(53248+284),1);
});
test('Second station arrives by interrupt while IMP executes on the first',()=>{
 const m=login();
 for(const s of ['EDIT(S)','%BEGIN','WRITE(91,1)','%ENDOFPROGRAM','.'])m.lines(s);
 m.input(['IMP(S,O)']);
 let sent=false;
 for(const _ of m.slices(100)){
  if(!sent&&m.cpu.state===1&&m.get(m.get(41060)+120)===1&&(m.cpu.scratch[32]&16)&&!m.cpu.testPending){
   m.indicate(1,bytes('PARTTEST\x03'));
   sent=true;
  }
 }
 assert.ok(sent);
 assert.deepEqual(m.output,['SAVED\nCOMMAND:','PART RETURNED\nCOMMAND:']);
 assert.equal(m.get(53760+284),1);
 assert.equal(m.get(62900),0);
 assert.equal(m.lines('RUN(O)')[0],' 91\nCOMMAND:');
});
test('Invalid operator service vector is rejected in P2',()=>{
 const m=login();
 m.cpu.memory[1035106]=0;
 assert.throws(()=>m.operator('AUTO'),/stop|fault/i);
 assert.equal(m.get(40972),71);
});
test('Slot 2048 never aliases the first station length word',()=>{
 const m=login();
 assert.equal(m.get(53244),0);
 m.set(53244,78000);
 assert.equal(m.lines('PARTTEST')[0],'PART RETURNED\nCOMMAND:');
 assert.equal(m.get(53244),78000);
 assert.equal(m.get(53248),0);
});
