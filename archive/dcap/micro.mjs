import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const dir='build/toal78/dcap/';
const read=id=>readFileSync(dir+id);
const text=Buffer.concat([read('MICLIST'),read('MICLIST2')]).toString('latin1');
assert.match(text,/\b0 FAULTS IN MICRO-PROGRAM/);
const ram=read('RAM');
const start=ram.readUInt32BE(4);
assert.equal(start,16);
const boundary=text.indexOf('\f0000    0000    0\n');
assert.ok(boundary>0);
for(const [body,offset,count,size] of [[text.slice(0,boundary),0,1338,2048],[text.slice(boundary+1),4096,256,256]]){
 const seen=new Set();
 for(const [,a,v] of body.matchAll(/^([0-9A-F]{4})    ([0-9A-F]{4})/gm)){
  const i=parseInt(a,16);
  assert.ok(i<size&&!seen.has(i));
  assert.equal(ram.readUInt16BE(start+offset+2*i),parseInt(v,16),a);
  seen.add(i);
 }
 assert.equal(seen.size,count);
}
writeFileSync(dir+'model70.lst',text,'latin1');
writeFileSync(dir+'model70.bin',ram.subarray(start,start+4608));
console.log('Checked 1338 microinstructions and 256 dispatch entries');
