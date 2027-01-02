// Report 6, printed pp. 23-24, with the supplied input and bound correction.
// Keep the 60 lines. Each account reads its own file twice and runs twice.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Boot55} from '../../docs/781a/boot55.js';
import {format} from '../../docs/781a/cold.js';
const m=new Boot55(format(readFileSync('build/boot55/system.bin')));
const source=readFileSync(new URL('primes.imp',import.meta.url),'utf8').trimEnd().split('\n');
assert.equal(source.length,60);
const names=Array.from({length:6},(_,i)=>'USER0'+(i+1));
const send=line=>m.lines(...names.map(()=>line)).slice(0,6);
function login(){
 m.lines(...names);
 for(const s of send('DEMO'))assert.match(s,/COMMAND:$/);
}
login();
for(const line of ['EDIT(FRED)',...source,'.','EDIT(J)','IMP(FRED,FREDY)','LIST(FRED)','LIST(FRED)','RUN(FREDY)','RUN(FREDY)','.','DETACH(J)','LOGOUT']){
 for(const s of send(line))assert.match(s,/^(>|SAVED|USER|DETACHED)/);
}
const before={...m.cost,t:m.drums.now};
let peak=0;
m.observe=()=>{peak=Math.max(peak,m.get(63364))};
m.operator('NIGHT');
m.observe=null;
const run={peak,seconds:(m.drums.now-before.t)/1e9,virtual:(m.cost.virtual-before.virtual)/1e9,
 supervisor:(m.cost.supervisor-before.supervisor)/1e9,drum:m.drums.history.length};
assert.equal(peak,6);
login();
const outputs=send('LIST(JOBOUT)');
console.log(JSON.stringify(run));
console.log(outputs[0].split('RUN(FREDY)\n')[1].trimEnd());
for(const s of outputs){
 assert.ok(s.startsWith('IMP(FRED,FREDY)\nSAVED\n'),s.slice(0,450));
 assert.equal(s.split(source.join('\n')).length,3);
 const results=s.split('RUN(FREDY)\n').slice(1);
 assert.equal(results.length,2);
 for(const text of results)assert.deepEqual(text.match(/\d+/g).map(Number),
  [99,2,3,5,7,11,13,17,19,23,29,31,37,41,43,47,53,59,61,67,71,73,79,83,89,97]);
}
console.log('Six guest compilations, twelve source listings and twelve sets of 25 primes checked.');
