// Fixture timestamps and physical placements are local. Sections deliberately
// run in reverse order. A linear read across the first extent will fail.
import {format} from '../../docs/781a/cold.js';
import {Rotating,clock} from './machine.mjs';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const media=format(readFileSync('build/781a/installation.bin'));
const page=media.files.get(2),index=new DataView(page.buffer,page.byteOffset);
const file=128+24*70;
page.set([1,70],file);
page[file+9]=15;
index.setUint32(16,1);
index.setUint32(8,160);
index.setUint32(12,3456);
media.files.get(0).fill(255,90,218);
index.setUint16(file+18,1024);
index.setUint16(file+22,3200);
let check=0;
for(let i=0;i<64;i++){
 const cell=3200+4*i,start=720+16*(63-i);
 index.setUint16(cell,start);
 index.setUint16(cell+2,i===63?0:cell+4);
 for(let j=0;j<16;j++){
  const data=new Uint8Array(4096);
  const value=Math.imul(16*i+j+1,2654435761);
  new DataView(data.buffer).setInt32(0,value);
  media.files.set(start+j,data);
  check^=value;
 }
}
const m=new Rotating(media,clock);
m.lines('GUEST1','GUEST4');m.lines('DEMO','DEMO');m.lines('PERMIT(F,GUEST4)');
const addresses=new Set(),io=m.io.bind(m);
m.io=()=>{
 const n=m.get(41072);
 if(m.get(41024)===1&&n>=720&&n<1744)addresses.add(n);
 io();
};
const [result,other]=m.lines('PAGECHECK(F)','PAGECHECK(GUEST1.F)');console.log('shared',m.get(62904),other);assert.equal(other,result);assert.ok(m.get(62904)>0);
console.log(result,addresses.size,m.cpu.steps);
assert.equal(result,'PAGE CHECK '+(check>>>0).toString(16).padStart(8,'0').toUpperCase()+'\nCOMMAND:');
assert.equal(addresses.size,1024);
assert.equal(page[file+12],0);
assert.equal(m.get(1046532),0);
for(const l of ['EDIT(T)','TEST','.'])m.lines(l);
assert.equal(m.lines('LIST(T)')[0],'TEST\nCOMMAND:');
