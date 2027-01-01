// Compile the very same IMP procedures used by the Director against a
// disposable map. No fabricated descriptors are mounted on a live pack.
import test from 'node:test';
import {compile918,start} from '../../docs/imp-self.js';
import {adapt} from './profile.mjs';
import {decks} from '../781a/day/profile.mjs';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const d=decks(n=>readFileSync('archive/781a/cold/'+n,'ascii'));
adapt(d);
const obj=compile918(d.files.split('attached=0')[0]+`
idx=262144
integer(16000)=resize(idx+128,integer(16004))
%endofprogram`);
function trial(old,want,block=[],first=720){
 const {cpu,v}=start(obj,6010000);
 const index=262144,map=270336,entry=index+128;
 const mark=n=>cpu.memory[map+(n>>3)]|=128>>(n&7);
 for(let i=0;i<old;i++)mark(first+i);
 block.forEach(mark);
 v.setUint32(entry+16,old);
 v.setUint32(entry+20,first);
 v.setUint32(index+8,224);
 v.setUint32(index+12,3200);
 v.setUint32(16004,want);
 while(!cpu.done&&cpu.steps<10000000)cpu.step();
 assert.ok(cpu.done);
 const used=[];
 for(let n=720;n<12288;n++)if(cpu.memory[map+(n>>3)]&(128>>(n&7)))used.push(n);
 return [v.getUint32(16000),v.getUint32(entry+20)&65535,used];
}
test('Extend in place, truncate and release',()=>{
 assert.deepEqual(trial(1,3),[1,720,[720,721,722]]);
 assert.deepEqual(trial(3,1),[1,720,[720]]);
 assert.deepEqual(trial(3,0),[1,720,[]]);
});
test('Buddy search retains the first extent until the new one is reserved',()=>{
 assert.deepEqual(trial(3,4,[724],721),[1,726,[724,726,727,728,729]]);
 assert.deepEqual(trial(2,3,[722]),[1,724,[722,724,725,726]]);
});
test('Failed second reservation rolls back the first',()=>{
 const rest=Array.from({length:12288-736},(_,i)=>736+i);
 assert.deepEqual(trial(1,17,rest),[0,720,[720,...rest]]);
});
