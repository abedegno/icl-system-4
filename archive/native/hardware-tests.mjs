import {Store} from '../../docs/store.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import {Drums} from './selector.mjs';

// PS 4.10.70 pp 3.1–2, 6.23. Number the eight independent banks
// by (module, word parity). Issue in reverse service order.
test('All 4096 ordered pairs of channel and processor requests',()=>{
 const s=new Store(new Uint8Array(1048576));
 const address=i=>2048+Math.floor(i/2)*262144+(i%2)*4;
 const issue=(selector,i)=>s.issue({selector,address:address(i),direction:'in',data:Uint8Array.of(1)});
 s.route(512,{accessway:0,rank:0,trunk:0,device:0});
 s.route(256,{accessway:1,rank:0,trunk:0,device:0});
 let four=0;
 for(let word=0;word<4096;word++){
  s.resetChannels();
  const [a,b,c,d]=[...word.toString(8).padStart(4,'0')].map(Number);
  const second=issue(256,b),first=issue(512,a);
  const busy=a%2===b%2?[a]:[a,b];
  const cpu=busy.includes(c)?0:c%2===d%2||busy.includes(d)?1:2;
  assert.equal(s.window(address(c),address(d)),cpu);
  assert.equal(first.done,true);
  assert.equal(second.done,busy.length===2);
  if(cpu+busy.length===4)four++;
 }
 assert.equal(four,576);
});
test('Two passes follow the sector queues and ignore starting angle',()=>{
 for(const phase of [0,1,4999999,5000000,15000000,19999999]){
  const drums=new Drums([phase]);
  const kinds={X:'demand','+':'prepage',o:'write'};
  const output=[];
  for(const [sector,items] of ['XX+oo','+ooo','XX+++','+oo'].entries())
   for(const [i,type] of [...items].reverse().entries())
    drums.request(1+sector+4*i,kinds[type],()=>output.push(type));
  drums.drain();
  assert.equal(output.slice(0,8).join(''),'X+X+XoXo');
  assert.equal(output.length,17);
  for(const [i,r] of drums.history.entries()){
   assert.equal((r.begin+phase)%20000000,r.sector*5000000);
   if(i)assert.ok(drums.history[i-1].end<=r.begin);
  }
 }
});
test('A newly arriving demand cannot reorder a committed pass',()=>{
 const d=new Drums([1,0]),requests=[];
 const submit=(n,k)=>d.request(n,k,()=>requests.push(n));
 submit(1,'write');
 submit(2,'write');
 submit(513,'demand');
 d.advance();
 submit(6,'demand');
 d.drain();
 assert.deepEqual(requests,[1,2,513,6]);
});

import {Native} from './machine.mjs';
import {format} from '../../docs/781a/cold.js';
import {readFileSync} from 'node:fs';
class Trial extends Native {
 run(...args){
  // Cold calls run() once immediately after IPL.
  if(!(this.drums instanceof Drums))this.drums=new Drums();
  return super.run(...args);
 }
}
test('IPL and two concurrent IMP compilations with each selector',t=>{
 for(const Machine of [Native,Trial]){
  const m=new Machine(format(readFileSync('build/781a/native.bin')),()=>Date.UTC(1978,0,4,12));
  let transfers=0;
  for(const s of ['GUEST1','DEMO','EDIT(S)','%BEGIN','WRITE(37,1)','%ENDOFPROGRAM','.','IMP(S,O)','RUN(O)']){
   const out=m.lines(s,s.replace('GUEST1','GUEST4').replace('37','61'));
   transfers+=m.drums.history.length;
   if(s==='RUN(O)')assert.deepEqual(out,[' 37\nCOMMAND:',' 61\nCOMMAND:']);
  }
  assert.ok(transfers>0);
  t.diagnostic([Machine.name,transfers,m.drums.now,m.cpu.steps].join(' '));
 }
});
