// Rebuild the full compiler from the archived IMP source on the same
// processor as the other user. Only the operator presents the request.
import {Session,media,clock} from './machine.mjs';
import assert from 'node:assert/strict';
const pack=media(),m=new Session(pack,clock);
m.lines('GUEST1','GUEST4');m.lines('DEMO','DEMO');
assert.equal(m.operator('LINKMAP'),'LINKMAP');
assert.match(m.operator('REBUILD'),/ENABLED/);
const start=m.cpu.steps;
m.input(['SYSGEN',null]);
let sent=false;
for(const steps of m.slices(1000000)){
 if(!sent&&steps>2000000){m.message('OPERATOR TEST');sent=true}
}
console.log(m.cpu.steps-start,m.output[0].slice(m.output[0].indexOf('OPERATOR TEST')));
assert.match(m.output[0],/OPERATOR TEST/);
assert.match(m.output[0],/IMP 9\/18\nVERIFIED/);
for(let i=0;i<28;i++){
 const page=pack.files.get(93000+i);
 assert.equal(page?.length,4096);
 assert.deepEqual(page,pack.files.get(i===27?84448:83128+i));
}
console.log('All 28 pages agree with the seed');
