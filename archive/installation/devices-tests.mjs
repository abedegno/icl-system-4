import {Rotating,media,clock} from './machine.mjs';
import {format} from '../../docs/781a/cold.js';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
test('Split terminal ring, interrupts and independent completion counters',()=>{
 const m=new Rotating(media(),clock);
 m.lines('GUEST1','GUEST4');m.lines('DEMO','DEMO');
 for(const a of [53248,53760])m.set(a+12,125);
 const before=[m.get(62912),m.get(62916)];
 const pair=Array(2).fill('PART RETURNED\nCOMMAND:');
 assert.deepEqual(m.lines('PARTTEST','PARTTEST'),pair);
 assert.ok(m.get(62912)>before[0]&&m.get(62916)>before[1]);
 assert.ok(m.stats.overlap>0);
 assert.equal(m.pendingOutput,null);
});
test('Cut before last DMA word and bad parity preserve previous disc page',()=>{
 const m=new Rotating(media(),clock),page=1010;
 const value=new Uint8Array(4096).fill(34);
 m.media.files.set(page,value.slice());
 m.cpu.memory.fill(37,217088,217088+4096);
 m.discWrite(page);
 for(let i=0;i<1023;i++)m.advanceOutput();
 assert.deepEqual(m.media.files.get(page),value);
 assert.equal(m.pendingOutput.ops[0].count,4092);
 m.advanceOutput();
 assert.ok(m.media.files.get(page).every(x=>x===37));
 m.cpu.store.injectParity(217088+23);
 m.cpu.memory[217088]=21;
 m.discWrite(page);
 assert.throws(()=>m.drainOutput(),/channel check/);
 assert.ok(m.media.files.get(page).every(x=>x===37));
});
test('Pseudo-drum data survives the real P2 transfer gate operation 5',()=>{
 const m=new Rotating(media(),clock);
 const slot=66000;
 m.drum.fill(77,2047*4096);
 m.set(slot+4,2048);
 for(const [i,n] of [5,0,slot,917].entries())m.set(41024+4*i,n);
 m.set(41080,1);
 m.io();
 assert.ok(m.drum.subarray(916*4096,917*4096).every(x=>x===77));
 assert.equal(m.get(41024),0);
});
test('IPL media parser rejects short, duplicate and out-of-range extents',()=>{
 const bytes=readFileSync('build/781a/installation.bin');
 assert.throws(()=>format(bytes.subarray(0,-1)),/Truncated/);
 const start=52*4096;
 for(const n of [bytes.readUInt32BE(start+4100),163840]){
  bytes.writeUInt32BE(n,start);
  assert.throws(()=>format(bytes),/extent/);
 }
});
test('Cold DEMONS rejects aliased sections before giving a prompt',()=>{
 const disc=media(),page=disc.files.get(2),idx=new DataView(page.buffer,page.byteOffset);
 const file=128+24*70;
 page.set([1,70],file);
 idx.setUint32(16,1);
 idx.setUint16(file+18,32);
 idx.setUint16(file+22,3200);
 idx.setUint32(3200,720*65536+3204);
 idx.setUint32(3204,720*65536);
 assert.throws(()=>new Rotating(disc,clock),/stop|fault/i);
});
