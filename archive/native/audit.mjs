// Inventory the cold machine's P2 dispatcher, including the return from PC.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {decks} from '../781a/day/profile.mjs';
import {adapt} from './profile.mjs';
const read=path=>readFileSync(path,'ascii');
const d=decks(n=>read('archive/781a/cold/'+n));
const machine=read('docs/781a/cold.js');
const dispatch=machine.split('switch(cpu.pc-perm){')[1].split('if(--remaining')[0];
const cases=[...dispatch.matchAll(/case (\d+):/g)].map(m=>Number(m[1]));
const gates=new Map([
 [24,'Supervisor stop'],
 [2300,'Page transfer, private backing, barriers and drum submission'],
 [2310,'Wait for drum'],
 [2320,'Drain console output ring'],
 [2340,'Release private backing store'],
 [2350,'Generation DMA and media selection'],
 [2360,'Tape submission'],
 [2370,'Wait for tape'],
 [2380,'Legacy restore message adapter'],
 [2400,'Observe dispatch before guest gate'],
 [2430,'Account elapsed instruction time on return from PC']
]);
assert.deepEqual(cases.sort((a,b)=>a-b),[...gates.keys()]);
assert.ok(machine.includes('cpu.pc!==perm+2330'));
assert.match(read('archive/781a/gate.uc'),/PC 2430\(12\),6/);
gates.set(2330,'Wait for external input');
gates.set(2500,'Guest ISK and SSK routine');
const calls=()=>[...d.p2.matchAll(/BAL_15,(\d+)\(12\)/g)].map(m=>Number(m[1]));
const before=calls();
adapt(d);
const after=calls();
for(const n of [...before,...after])assert.ok(gates.has(n));
assert.ok(before.includes(2380)&&!after.includes(2380));
assert.equal(after.filter(n=>n===2320).length,2);
console.log('Offset\tDay BAL sites\tTrial BAL sites\tService');
for(const n of [...gates.keys()].sort((a,b)=>a-b)){
 const count=a=>a.filter(v=>v===n).length;
 console.log([n,count(before),count(after),gates.get(n)].join('\t'));
}
