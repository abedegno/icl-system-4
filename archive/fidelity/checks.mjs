import {inspect,provenance,fresh} from './disc.mjs';
import {decodeRX02} from '../../deimos-perm.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Cold} from '../../docs/781a/cold.js';
import {Drums} from '../781a/drums.mjs';
import {instructionNs} from '../../docs/meter.js';
const records=name=>readFileSync(new URL('results/'+name,import.meta.url),'utf8');
test('Report 1 samples in ns, using midpoints for ST and BC',()=>{
 for(const [op,t,operand=0] of [[0x18,800],[0x58,1650],[0x50,(1250+1470)/2],[0x90,6130,7],[0x5a,1930],[0x1a,1090],[0x1c,5450],[0xd2,12090,15],[5,1790],[0x47,(1440+1670)/2],[7,1310],[0x2a,3220],[0x2c,11040]])
  assert.equal(instructionNs(op,operand),t);
});
test('Track switch sensitivity at the revolution boundary',()=>{
 function series(sites,gap){
  const d=new Drums([0]);
  for(const n of sites){
   if(n>4)d.advance(gap);
   d.request(n,'demand',()=>{});d.wait();
  }
  return d.now;
 }
 assert.equal(series([1,2,3,4,5],0),25000000);
 assert.equal(series([1,2,3,4,5],1),45000000);
 assert.equal(series([1,2,3,4,6],1),30000000);
 assert.equal(series([1,2,3,4,6],5000001),50000000);
});
test('Day disc, independent allocation audit and rejection of corrupted copies',()=>{
 const media=fresh(),m=new Cold(media);
 assert.deepEqual(inspect(media).map(x=>x.q),[0,12288,24576,40960,53248,65536]);
 for(const l of ['GUEST6','DEMO','EDIT(A)','ONE','.','EDIT(B)','TWO','.','STOP'])m.lines(l);
 const a=inspect(media)[5];
 assert.deepEqual(a.names,['A','B']);
 assert.equal(a.pages.length,2);
 const first=128+24*65,second=first+24;
 for(const [why,change] of [
  [/bad continuation/,v=>v.setUint32(3200,3200)],
  [/bad name/,v=>v.setUint8(second+1,65)],
  [/outside owner/,v=>v.setUint16(first+22,12288)],
  [/overlap/,v=>v.setUint16(second+22,v.getUint16(first+22))],
  [/bad extent/,v=>v.setUint16(first+18,17)]
 ]){
  const bad=structuredClone(media),p=bad.files.get(65538);
  change(new DataView(p.buffer,p.byteOffset));
  assert.throws(()=>inspect(bad),why,String(why));
 }
 assert.deepEqual(inspect(media)[5],a);
});
test('Generation inputs independently decoded from media',()=>{
 const media=fresh();
 assert.deepEqual(provenance(media),JSON.parse(records('decks.json')));
 media.files.get(92000)[3000000%4096+24]^=1;
 assert.throws(()=>provenance(media),/IMP 9/);
});
test('Measured intervals close and short trials preserve P1 time and printed results',()=>{
 const rows=records('timing.jsonl').trim().split('\n').map(line=>JSON.parse(line));
 const control=JSON.parse(readFileSync('archive/781a/day/results/load.jsonl','utf8').split('\n')[1]);
 const x=JSON.parse(records('transfers.json'));
 const sum=object=>Object.values(object).reduce((a,b)=>a+b);
 assert.equal(sum(x.reads),control.ops.discRead);
 assert.equal(sum(x.writes),control.ops.checkpoint);
 assert.equal(sum(x.templates),x.reads.copy);
 assert.equal(sum(x.barriers),rows[0].forced);
 assert.equal(rows[0].model,control.model);
 assert.equal(rows[0].steps,control.steps);
 for(const r of rows){
  assert.equal(r.busy+r.forced+r.idle,r.model);
  assert.equal(r.owners.reduce((a,b)=>a+b),r.ns[1]);
  assert.equal(r.steps,r.counts.reduce((a,b)=>a+b));
  if(r.workload==='short'){
   assert.equal(r.ns[1],control.ns[1]);
   assert.equal(r.faults,rows[0].faults);
   if(r.mode==='control')assert.equal(r.dispatch,rows[0].dispatch);
  }
 }
});
test('Independent walk of two owners at dispatch sees common compiler and separate writable storage',()=>{
 const m=new Cold(fresh());
 for(const cmd of ['GUEST1','DEMO','EDIT(S)','%BEGIN','WRITE(41,1)','%ENDOFPROGRAM','.'])
  m.lines(cmd,cmd.replace('GUEST1','GUEST6').replace('41','62'));
 let both=0,shared=0,privatePairs=0;
 const step=m.cpu.step.bind(m.cpu);
 m.cpu.step=()=>{
  if(m.cpu.state===2&&m.cpu.pc===36864+2400){
   const pages=i=>{
    const p=65536+i*2176,entries=new Map();
    for(let at=p+128;at<p+2176;at+=16)if(m.get(at+8))entries.set(m.get(at),m.get(at+8));
    assert.equal(entries.size,m.get(p+20));
    return entries;
   };
   const a=pages(0),b=pages(5);
   if(a.size&&b.size)both++;
   for(const [n,f] of a){
    if(!b.has(n))continue;
    if(n>=1000&&n<=1026){
     assert.equal(f,b.get(n));
     shared++;
    }
    if([32,36,528,529,2345,2346].includes(n)){
     assert.notEqual(f,b.get(n));
     privatePairs++;
    }
   }
  }
  step();
 };
 assert.ok(m.lines('IMP(S,O)','IMP(S,O)').every(x=>x.includes('SAVED')));
 m.cpu.step=step;
 assert.ok(both&&shared&&privatePairs);
 assert.deepEqual(m.lines('RUN(O)','RUN(O)'),[' 41\nCOMMAND:',' 62\nCOMMAND:']);
 console.log({both,shared,privatePairs});
});

test('Reject truncated, shifted and unrelated RX02 candidates',()=>{
 const disk=Buffer.alloc(524288);
 assert.throws(()=>decodeRX02(disk.subarray(0,512511),'a'),/capacity/);
 assert.throws(()=>decodeRX02(disk,'a'),/offset/);
 disk.writeUInt32BE(32,4);
 assert.throws(()=>decodeRX02(disk,'a'),/data end/);
 disk.writeUInt32BE(512544,0);
 assert.throws(()=>decodeRX02(disk,'a'),/specimen mismatch/);
});

import {quadrantPage} from './geometry.mjs';
import {windows} from './windows.mjs';
test('Rees quadrant interleaving with both published cylinder counts',()=>{
 for(const cylinders of [1023,1024]){
  const seen=new Set();
  for(let q=0;q<4;q++){
   const length=80*Math.floor((cylinders+1-(q&1))/2);
   assert.equal(quadrantPage(q,80,cylinders).cylinder,quadrantPage(q,79,cylinders).cylinder+2);
   assert.throws(()=>quadrantPage(q,length,cylinders),/Beyond/);
   for(let i=0;i<length;i++){
    const {device,cylinder,slot}=quadrantPage(q,i,cylinders);
    seen.add((device*cylinders+cylinder)*80+slot);
    assert.equal(2*device+(cylinder&1),q);
    assert.equal(80*(cylinder>>1)+slot,i);
   }
  }
  assert.equal(seen.size,160*cylinders);
 }
});
test('Selector observations exclude warm-up and distinguish adjacent tracks',()=>{
 const d=new Drums([0]);
 for(const n of [1,2,7,4,1]){d.request(n,'demand',()=>{});d.wait()}
 assert.deepEqual(windows(d.history),{pages:5,adjacent:4,sameTrack:2,switch:2,otherDrum:0});
 const timings=records('timing.jsonl').trim().split('\n').map(l=>JSON.parse(l));
 for(const l of records('windows.jsonl').trim().split('\n')){
  const {model,drum,windows:w}=JSON.parse(l);
  const r=timings.find(x=>x.model===model);
  assert.equal(r.drum,drum);
  assert.equal(drum-w.pages,122);
  assert.equal(w.adjacent,w.switch+w.sameTrack+w.otherDrum);
  assert.ok(w.pages*5000000<=model);
 }
});
