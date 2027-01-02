import {Session,media,clock} from './machine.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {assemble} from '../../docs/usercode.js';
import {readFileSync} from 'node:fs';
const roots=[36,37,38].map(x=>x*4096);
function call(m,offset){
 const {cpu}=m;
 cpu.pc=36864+offset;
 cpu.regs[15]=39194;
 for(let i=0;i<100&&cpu.pc!==39194;i++){
  cpu.step();assert.equal(cpu.state,2);
 }
 assert.equal(cpu.pc,39194);
}
function select(m,id){
 const owner=65536+2176*(id-1);
 m.set(1988,owner);
 const saved=m.cpu.regs.slice(1,5);
 call(m,2560);
 assert.deepEqual(m.cpu.regs.slice(1,5),saved);
 const root=m.get(1988);
 assert.ok(roots.includes(root));assert.equal(m.get(root+972),owner);
 return root;
}
test('RDU contains the assembled pool selector and three frame constants',()=>{
 const m=new Session(media(),clock);
 const bytes=assemble(readFileSync('archive/cohort/pool.uc','ascii')).bytes;
 assert.equal(bytes.length,118);
 assert.deepEqual([...m.cpu.memory.slice(39424,39542)],[...bytes]);
 assert.deepEqual(roots.map((_,i)=>m.get(36864+2664+4*i)),roots);
});
test('Displace all three valid owners twice, clearing the old pending fault and cursor',()=>{
 const m=new Session(media(),clock);
 for(const [i,t] of roots.entries()){
  m.set(t+972,65536+2176*i);
  m.set(t+960,2);m.set(t+964,t+2048);m.set(t+968,65536);
  assert.equal(select(m,i+1),t);assert.equal(m.get(t+968),65536);
 }
 m.set(1968,0);
 for(let i=0;i<6;i++){
  const t=select(m,(i+3)%11+1);
  assert.equal(t,roots[(i+1)%3]);
  for(const j of [960,964,968])assert.equal(m.get(t+j),0);
  m.set(t+960,1);m.set(t+964,123);m.set(t+968,111);
 }
});
test('An invalid table preempts round robin',()=>{
 const m=new Session(media(),clock);
 for(const t of roots){m.set(t+972,0);m.set(t+960,1)}
 m.set(roots[2]+960,0);
 const old=m.get(1968);
 assert.equal(select(m,11),roots[2]);assert.equal(m.get(1968),old);
});
import {boot} from './six.mjs';
test('First free slot reaches both ends, the displaced frame and its neighbours',()=>{
 const all=Array.from({length:201},(_,i)=>i===3?39:i+50);
 assert.equal(new Set(all).size,201);
 for(const n of [1,3,4,5,201]){
  const m=boot();
  assert.equal(m.get(41000),0);
  for(const t of roots)assert.equal(m.get(t+972),0);
  for(let i=1;i<n;i++)m.set(43008+4*i,1);
  m.input(['GUEST1']);
  let seen=false;
  for(const _ of m.slices(1)){
   if(!seen&&m.get(41000)){
    const slot=m.get(43008+4*n);
    assert.ok(slot>0);
    assert.equal(m.get(slot+8),4096*all[n-1]);
    for(let i=1;i<n;i++)m.set(43008+4*i,0);
    seen=true;
   }
  }
  assert.ok(seen);
  assert.match(m.output[0],/PASSWORD/);
 }
});
