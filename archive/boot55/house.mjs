// ERCC07.HOUSES. A later numerical control, separate from the 1974 workload.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {Boot55} from '../../docs/781a/boot55.js';
import {format} from '../../docs/781a/cold.js';
const original=readFileSync('build/boot55/acceptance/house');
assert.equal(createHash('sha256').update(original).digest('hex'),'6a46fb0f0dc2d018af33267d4a573a57c0c51190b1f50acc6b05a34903f2ff49');
const src=original.toString('ascii').replace('PRINT FL(W(I),8)','WRITE(INTEGER(ADDR(W(I))),1);WRITE(INTEGER(ADDR(W(I))+4),1)').split('\n').map(s=>s.trim()).filter(Boolean);
const m=new Boot55(format(readFileSync('build/boot55/files/system.bin')));
const send=line=>m.lines(line)[0];
send('USER01');send('DEMO');
for(const line of ['EDIT(S)',...src])assert.equal(send(line),'>',line);
assert.match(send('.'),/SAVED/);
const before=m.cost.virtual;
assert.equal(send('IMP(S,O)'),'SAVED\nCOMMAND:');
const start=m.cost.virtual;
const reply=send('RUN(O)');
// Decode the two words returned by the guest as long hexadecimal floating point.
const pairs=reply.match(/^ *-?\d+ *-?\d+$/gm);
assert.equal(pairs?.length,4,reply);
const values=pairs.map(line=>{
 const words=line.match(/-?\d+/g).map(Number);
 assert.equal(words.length,2);
 const [hi,lo]=words;
 return (hi<0?-1:1)*((hi&0xffffff)*2**32+(lo>>>0))*16**(((hi>>>24)&127)-78);
});
// Two directions orthogonal to (1,2,3) have eigenvalue 1. The other
// block has trace -1/2 and determinant -1/10.
const expected=[1,1,(-.5+Math.sqrt(.65))/2,(-.5-Math.sqrt(.65))/2];
values.forEach((v,i)=>assert.ok(Math.abs(v-expected[i])<1e-7));
console.log(JSON.stringify({values,expected,compileNs:start-before,runNs:m.cost.virtual-start}));
