import assert from 'node:assert/strict';
import test from 'node:test';
import {Rotating,media,clock} from './machine.mjs';
test('Channel interrupt during P1 delivers input to the other station',()=>{
 const m=new Rotating(media(),clock);
 m.lines('GUEST1','GUEST4');m.lines('DEMO','DEMO');
 for(const s of ['EDIT(F)','FOUR','.'])m.lines(null,s);
 m.input(['FLIST']);
 let injected=false;
 for(const _ of m.slices(40)){
  if(!injected&&m.cpu.state===1&&(m.cpu.scratch[32]&16)&&!m.cpu.testPending){
   m.indicate(1,Buffer.from('LIST(F)\x03'));
   injected=true;
  }
 }
 assert.ok(injected);
 assert.deepEqual(m.output,['COMMAND:','FOUR\nCOMMAND:']);
 assert.equal(m.get(53760+284),1);
 assert.equal(m.get(62900),0);
 assert.equal(m.get(1046532),0);
});
test('Director publishes two live shared connections under one name',()=>{
 const m=new Rotating(media(),clock);
 m.lines('GUEST1','GUEST4');m.lines('DEMO','DEMO');
 const line='AB'.repeat(54),count=44;
 m.lines('EDIT(F)');
 for(let i=0;i<count;i++)m.lines(line);
 m.lines('.');m.lines('PERMIT(F,GUEST4)');
 const index=m.media.files.get(2),at=128+70*24;
 let peak=0;
 const io=m.io.bind(m);
 m.io=()=>{
  io();
  peak=Math.max(peak,index[at+12]);
  if(index[at+12])assert.equal(index[at+11],8);
 };
 assert.deepEqual(m.lines('LIST(F)','LIST(GUEST1.F)'),Array(2).fill((line+'\n').repeat(count)+'COMMAND:'));
 assert.equal(index[at+12],0);
 assert.equal(peak,2);
});
test('two P1 callers pass all four FP registers across SVC and P2 dispatch',()=>{
 const m=new Rotating(media(),clock);
 m.lines('GUEST1','GUEST4');m.lines('DEMO','DEMO');
 assert.deepEqual(m.lines('PARTTEST','PARTTEST'),Array(2).fill('PART RETURNED\nCOMMAND:'));
 assert.equal(m.get(1046532),0);
 const seen=new Set();
 for(let n=m.get(1046528);n;n=m.get(1040352+32*n+8)){
  assert.ok(n<=192&&!seen.has(n));seen.add(n);
 }
 assert.equal(seen.size,192);
});
test('all four connection classes and denied write access',()=>{
 const m=new Rotating(media(),clock);
 m.lines('GUEST1','GUEST4');m.lines('DEMO','DEMO');
 for(const l of ['EDIT(F)','HELLO','.','PERMIT(F,GUEST4)'])m.lines(l);
 const expected='PAGE CHECK 00000016\nCOMMAND:';
 const modes=new Set(),io=m.io.bind(m);
 m.io=()=>{
  io();
  const file=128+70*24,page=m.media.files.get(2);
  if(page[file+12])modes.add(page[file+11]);
 };
 for(const mode of ['UR','SW'])assert.equal(m.lines('PAGECHECK(F,'+mode+')')[0],expected);
 assert.equal(m.lines(null,'PAGECHECK(GUEST1.F,UR)')[1],expected);
 assert.match(m.lines(null,'PAGECHECK(GUEST1.F,SW)')[1],/FILE NOT FOUND/);
 assert.equal(m.lines('PAGECHECK(F)')[0],expected);
 for(const l of ['EDIT(F)','BYE','.'])m.lines(l);
 assert.equal(m.lines('LIST(F)')[0],'BYE\nCOMMAND:');
 assert.deepEqual(modes,new Set([1,2,4,8]));
});
