import test from 'node:test';
import assert from 'node:assert/strict';
import {Session,media,clock} from './machine.mjs';
import {check} from './check.mjs';

function probe(before){
 const m=new Session(media(),clock);
 const {cpu}=m,step=cpu.step.bind(cpu);
 cpu.step=()=>{
  if(cpu.state===2)before(m,cpu.pc-36864);
  step();
 };
 m.lines('GUEST1','GUEST4');
}
test('Independently detect a corrupt PTE, row alias and stale translation',()=>{
 const done=new Error('observed');
 assert.throws(()=>probe((m,pc)=>{
  if(pc!==2426)return;
  check(m);
  const t=m.cpu.scratch[0]&0xffffff;
  const roots=Array.from({length:224},(_,i)=>t+i*4);
  const used=roots.find(a=>m.get(a)!==t+896);
  const unused=roots.find(a=>m.get(a)===t+896);
  m.set(unused,m.get(used));
  assert.throws(()=>check(m),assert.AssertionError);
  m.set(unused,t+896);
  const pte=m.get(used),old=m.get(pte);
  m.set(pte,0x80000001);
  assert.throws(()=>check(m),assert.AssertionError);
  m.set(pte,old);
  check(m);
  m.cpu.paging.loadCell(0xfff001);
  assert.throws(()=>check(m),/stale associative/);
  throw done;
 }),/observed P2 PC 39290/);
});
test('Stop before a row can cross the reserved upper limit',()=>{
 let ret=-1,t;
 assert.throws(()=>probe((m,pc)=>{
  if(pc===2700){
   ret=(m.cpu.regs[15]&0xffffff)-36864;
   t=m.get(1988);
  }else if(pc===ret&&t){
   assert.equal(m.get(t+964),t+1024);
   m.set(t+964,t+4032);
   t=0;
  }
 }),/Supervisor stop 73/);
});
