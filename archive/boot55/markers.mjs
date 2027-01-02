// Test the interference described in Adams, pp. 101-103. Track P1 reads
// of physical key-3 frames without changing any guest keys or mappings.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Boot55} from '../../docs/781a/boot55.js';
import {format} from '../../docs/781a/cold.js';
const m=new Boot55(format(readFileSync('build/boot55/system.bin')));
const names=Array.from({length:5},(_,i)=>'USER0'+(i+1));
m.lines(...names);
function send(s){return m.lines(...names.map(()=>s)).slice(0,5)}
for(const line of ['DEMO','EDIT(S)','%BEGIN','WRITE(75,1)','%ENDOFPROGRAM','.'])send(line);
const {cpu}=m,{store}=cpu,read=store.read.bind(store),key=store.storageKey.bind(store);
const readers=new Map();
let strobes=0,foreign=0,shared=0;
store.read=at=>{
 read(at);
 if(cpu.state!==1||at<55*4096||store.keys[store.index(at)]>>>4!==3)return;
 const frame=at>>>12;
 if(!readers.has(frame))readers.set(frame,new Set());
 readers.get(frame).add(m.get(41060));
};
store.storageKey=(at,group,value)=>{
 const result=key(at,group,value);
 if(at>=55*4096&&value!==undefined){
  assert.equal(group,true);
  const seen=readers.get(at>>>12);
  if(seen){
   // SSK resets the marker after ISK. Only count samples retaining key 3.
   if(value===48){
    strobes++;
    if(seen.size>1)shared++;
    if(!seen.has(m.get(41060)))foreign++;
   }
   readers.delete(at>>>12);
  }
 }
 return result;
};
for(const s of send('IMP(S,O)'))assert.equal(s,'SAVED\nCOMMAND:');
console.log({strobes,shared,foreign});
assert.ok(shared>0&&foreign>0);
for(const s of send('RUN(O)'))assert.equal(s,' 75\nCOMMAND:');
