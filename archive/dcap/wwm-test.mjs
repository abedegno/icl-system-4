import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {readWWM,feedWWM,ppByte,tracks} from './decode.mjs';

const original=readFileSync('docs/dcap/demult2.tap');
const run=t=>Array.from(readWWM(t));
const trace=run(original);
const frames=Array.from(feedWWM(original));
assert.equal(frames.length,871);
assert.ok(frames.every((f,i)=>f.offset===i));
const stops=frames.filter(f=>f.stop);
assert.deepEqual(stops.slice(0,3).map(f=>f.offset+1),[8,31,49]);
assert.equal(stops.at(-1).offset,870);
assert.deepEqual(stops.map(f=>f.stop),trace);
assert.throws(()=>run(original.subarray(0,-1)),/Incomplete/);
assert.throws(()=>run(Buffer.concat([original,Buffer.of(13)])),/after R/);
assert.throws(()=>run(Buffer.from('S\rM69\rT\rN0001M02X+0000Y+0200\rR\r')),/Missing T/);
assert.throws(()=>run(Buffer.from([0xd3,13])),/Invalid DCAP tape byte/);
assert.equal(trace.length,44);
assert.deepEqual(trace.slice(0,3).map(p=>[p.type,p.x,p.y,p.inches]),[
 ['zero',0,0,undefined],['first',0,200,2],['second',220,50,undefined]
]);
assert.equal(trace.at(-1).type,'end');
assert.equal(trace.at(-1).x,trace.at(-2).x);
assert.deepEqual(trace.filter(p=>p.type==='first').slice(7,10).map(p=>p.id),['0008','0010','0009']);

// Synthetic boundary cases absent from the 21-wire example.
const sample=(code,reset)=>Buffer.from('S\rM69\rT\r'+Array.from({length:26},(_,i)=>
 'N'+String(i+1).padStart(4,'0')+'M'+code+'X+0001Y+0000\rT\rM68X+0000Y+0001\rT\r'+
 (i===24?reset:'')).join('')+'R\r');
const zero='N0000M69X-0025Y-0025\rT\r';
const long=run(sample('46',zero));
assert.equal(long[1].inches,20);
assert.equal(long[51].type,'zero');
assert.equal(long[52].x,1);
assert.equal(run(sample('59',zero))[1].inches,null);
assert.throws(()=>run(sample('47',zero)),/selector/);
assert.throws(()=>run(sample('00','')),/zero/);
assert.throws(()=>run(sample('00',zero.replace('-0025','-0024'))),/zero/);
console.log('WWM-600 tape positions, return to zero and alert passed');

const punched=original.map(ppByte);
assert.equal(punched.subarray(0,8).toString('hex'),'538d4d36398dd48d');
assert.equal(punched.filter((b,i)=>b!==original[i]).length,300);
assert.deepEqual(punched.map(b=>b&127),original);
for(let i=0;i<128;i++){
  assert.equal(ppByte(i)&127,i);
  assert.equal(ppByte(i).toString(2).replaceAll('0','').length%2,0);
}
assert.equal(ppByte(255),0x9a);
assert.deepEqual(tracks.map(t=>t.mask),[1,2,4,0,8,16,32,64,128]);
assert.equal(tracks[3].mm,9.96);
assert.equal(tracks[3].diameter,1.17);
console.log('Even parity, binary comparison and feed track passed');
