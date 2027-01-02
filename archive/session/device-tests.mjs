import {Session,clock,media} from './target.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
const frame=409600,block=1010,slot=66000;
function order(m,action=1){
 m.set(41024,action);m.set(41072,block);m.set(41036,frame);
 m.set(41032,slot);m.set(slot,2560);
 m.io();
}
function ready(){
 const m=new Session(media(),clock);
 m.media.files.set(block,new Uint8Array(4096).fill(72));
 m.cpu.store.storageKey(frame,true,32);
 return m;
}
test('Group key covers both words of eight blocks and stays inside the frame',()=>{
 const {cpu}=ready(),s=cpu.store;
 const adjacent=[frame-512,frame+4096].map(a=>s.storageKey(a));
 s.storageKey(frame,true,48);
 for(let i=0;i<4096;i+=512)assert.equal(s.storageKey(frame+i+4),48);
 s.storageKey(frame+3584,false,40);
 assert.equal(s.storageKey(frame,true),56);
 assert.deepEqual([frame-512,frame+4096].map(a=>s.storageKey(a)),adjacent);
 assert.ok(cpu.scratch[37]&256);
});
test('File input makes partial progress then fences before a second order',()=>{
 const m=ready();
 m.cpu.memory.fill(0,frame,frame+4096);
 order(m);m.progress(true);
 assert.ok(m.reading.count>0&&m.reading.count<4096);
 assert.equal(m.cpu.memory[frame+4095],0);
 order(m);assert.ok(m.counts.fences);
 assert.equal(m.cpu.memory[frame+4095],72);
 m.fence();assert.equal(m.reading,null);
});
test('Short block, key mismatch and bad input stop before P1',()=>{
 const m=ready(),s=m.cpu.store;
 m.media.files.set(block,new Uint8Array(23));
 assert.throws(()=>order(m),/Short disc input/);
 m.media.files.set(block,new Uint8Array(4096));
 s.storageKey(frame,true,48);
 order(m);assert.throws(()=>m.fence(),/Disc input check/);
 s.storageKey(frame,true,32);
 order(m);m.reading.badInput=new Set([23]);
 assert.throws(()=>m.fence(),/Disc input check/);
 assert.equal(m.cpu.memory[frame+23],255);
 assert.equal(m.counts.checks,2);
});
test('Resident frame write commits only on the final good word',()=>{
 const m=ready(),value=()=>m.media.files.get(block)[0];
 m.cpu.memory.fill(24,frame,frame+4096);
 order(m,4);
 for(let i=0;i<1023;i++)m.advanceOutput();
 assert.equal(value(),72);assert.equal(m.pendingOutput.ops[0].count,4092);
 m.drainOutput();assert.equal(value(),24);
 m.cpu.store.injectParity(frame+4001);m.cpu.memory[frame]=17;
 order(m,4);assert.throws(()=>m.drainOutput(),/Output channel check/);
 assert.equal(value(),24);
});
test('Delayed write persists on a store that only returns copies',()=>{
 const m=ready(),blocks=new Map();
 m.media.files={has:n=>blocks.has(n),get:n=>blocks.get(n)?.slice(),set:(n,b)=>blocks.set(n,b.slice())};
 m.cpu.memory.fill(62,frame,frame+4096);
 m.set(41024,4);m.set(41036,frame);m.set(41072,81936);
 m.io();assert.equal(blocks.has(81936),false);
 m.drainOutput();assert.ok(blocks.get(81936).every(x=>x===62));
 m.set(41024,4);m.set(41072,81920);
 assert.throws(()=>m.io(),/Invalid file-store/);
});
