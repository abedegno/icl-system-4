// Exercise the live Director allocator beyond the two-segment BCI window.
import {decks} from '../781a/day/profile.mjs';
import {adapt as native} from '../native/profile.mjs';
import {adapt} from './profile.mjs';
import {readFileSync} from 'node:fs';
import {compile918,start} from '../../docs/imp-self.js';
import assert from 'node:assert/strict';
import test from 'node:test';
const d=decks(n=>readFileSync('archive/781a/cold/'+n,'ascii'));
native(d);adapt(d);
const obj=compile918(d.files.split('attached=0')[0]+`
idx=262144
p=idx+128
i=16000
%while integer(i)#-1 %cycle
 integer(i+4)=resize(p,integer(i))
 i=i+8
%repeat
%endofprogram`);
const idx=262144,file=idx+128,map=270336;
function trial(sizes,blocked=false){
 const {cpu,v}=start(obj,6010000);
 v.setUint32(idx+8,224);v.setUint32(idx+12,3200);
 for(let i=3200;i<4092;i+=4)v.setUint32(idx+i,i+4);
 if(blocked)cpu.memory.fill(255,map+94,map+1536);
 [...sizes,-1].forEach((n,i)=>v.setInt32(16000+8*i,n));
 while(!cpu.done&&cpu.steps<8000000)cpu.step();
 assert.ok(cpu.done);
 const pages=v.getUint16(file+18),seen=new Set(),data=new Set();
 function cells(offset,allocated){
  while(offset){
   assert.ok(offset>=3200&&offset<=4092&&offset%4===0&&!seen.has(offset));
   seen.add(offset);
   if(allocated)extent(v.getUint16(idx+offset));
   offset=v.getUint16(idx+offset+2);
  }
 }
 function extent(first){
  const count=Math.min(pages-data.size,16);
  assert.ok(count>0&&first>=720&&first+count<=12288);
  for(let n=first;n<first+count;n++){
   assert.ok(!data.has(n));data.add(n);
  }
 }
 const head=v.getUint16(file+22);
 if(pages>16)cells(head,true);
 else if(pages)extent(head);
 assert.equal(data.size,pages);
 assert.equal(seen.size,224-v.getUint32(idx+8));
 cells(v.getUint32(idx+12),false);
 assert.equal(seen.size,224);
 for(let n=720;n<12288;n++)
  assert.equal(!!(cpu.memory[map+(n>>3)]&(128>>(n&7))),data.has(n)||(blocked&&n>=752));
 return [pages,sizes.map((_,i)=>v.getUint32(16004+8*i))];
}
test('Rees Fig 4a, 64 sections, 1025 rejected and old allocation preserved',()=>{
 assert.deepEqual(trial([1,16,17,32,33,1024,1025]),[1024,[1,1,1,1,1,1,0]]);
});
test('Truncate through the list to direct address boundary, return all cells',()=>{
 assert.deepEqual(trial([1024,33,17,16,3,0]),[0,[1,1,1,1,1,1]]);
});
test('No space for the third section, roll back both prior changes',()=>{
 assert.deepEqual(trial([3,33],true),[3,[1,0]]);
});
