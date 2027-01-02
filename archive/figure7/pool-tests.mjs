import {Session,media,clock} from './pool.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {assemble} from '../../docs/usercode.js';
import {readFileSync} from 'node:fs';
const roots=[50,51,52,253].map(x=>x*4096);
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
test('RDU contains the assembled pool selector and four frame constants',()=>{
 const m=new Session(media(),clock);
 const bytes=assemble(readFileSync('archive/figure7/pool.uc','ascii')).bytes;
 assert.equal(bytes.length,120);
 assert.deepEqual([...m.cpu.memory.slice(39424,39544)],[...bytes]);
 assert.deepEqual(roots.map((_,i)=>m.get(36864+2656+4*i)),roots);
});
test('Displace all four valid owners twice, clearing the old pending fault and cursor',()=>{
 const m=new Session(media(),clock);
 for(const [i,t] of roots.entries()){
  m.set(t+972,65536+2176*i);
  m.set(t+960,2);m.set(t+964,t+2048);m.set(t+968,65536);
  assert.equal(select(m,i+1),t);assert.equal(m.get(t+968),65536);
 }
 m.set(1968,0);
 for(let i=0;i<8;i++){
  const t=select(m,(i+4)%11+1);
  assert.equal(t,roots[(i+1)%4]);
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
test('Guest harvest preserves key and captures either half of every block',()=>{
 const m=new Session(media(),clock),s=m.cpu.store,f=409600;
 for(const key of [32,48])for(let i=0;i<16;i++){
  s.storageKey(f,true,key);
  const a=f+(i>>1)*512+4*(i&1);
  s.read(a);
  if(i&2)s.deposit(a,0);
  m.set(1980,240);m.set(2020,f);m.set(2028,0);
  call(m,2500);
  assert.equal(m.get(2024),key|4|((i&2)?8:0));
  for(let j=0;j<8;j++)assert.equal(s.storageKey(f+j*512),key);
 }
});
test('All eight block markers survive pairwise OR, individual positions do not',()=>{
 // Exhaust the four possible marker states of eight protection blocks.
 const patterns=new Set();
 for(let n=0;n<65536;n++){
  let halves=0,entire=0,packed=0;
  for(let j=0;j<4;j++){
   const a=n>>>(4*j)&3,b=n>>>(4*j+2)&3;
   packed|=(a|b)<<(2*j);halves|=a|b;
  }
  for(let j=0;j<8;j++)entire|=n>>>(2*j)&3;
  assert.equal(halves,entire);
  patterns.add(packed);
 }
 assert.equal(patterns.size,256);
});
test('Grouped physical marker cannot attribute a shared read to a particular user',()=>{
 const m=new Session(media(),clock),s=m.cpu.store,f=409600;
 const harvest=()=>{call(m,2500);return m.get(2024)&12};
 m.set(1980,240);m.set(2020,f);m.set(2028,0);
 s.storageKey(f,true,48);
 s.read(f);s.read(f);
 assert.deepEqual([harvest(),harvest()],[4,0]);
 s.read(f);assert.equal(harvest(),4);
 s.read(f);assert.equal(harvest(),4);
});
test('The same physical root needs a flush after an ownership change',()=>{
 const m=new Session(media(),clock),cpu=m.cpu;
 const t=roots[0];
 m.set(1992,0xdf000000+t);m.set(1996,0xdf000000+t);
 const selectGate=()=>{
  cpu.regs[14]=39194;call(m,2450);
 };
 cpu.paging.loadCell((512<<12)|75);
 selectGate();
 assert.equal(cpu.paging.cache.get(512),75*4096);
 m.set(1992,0);selectGate();
 assert.equal(cpu.paging.cache.size,0);
 assert.equal(cpu.scratch[0]>>>0,0xdf000000+t);
});
