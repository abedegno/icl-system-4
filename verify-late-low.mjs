// Distinguish a recovered Edinburgh datum from a by-product of our two
// bootstrap environments. Neither page zero is an Edinburgh memory dump.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {compilerSeed,start} from './docs/imp-self.js';
import {gaps} from './verify-late-gaps.mjs';
import {DiscMachine} from './archive/toal78/disc.mjs';
const read=id=>readFileSync('build/late-sysgen/'+id+'.disc');
const seed=read('wide2-tools'),installed=read(process.argv[2]??'installed');
const machine=new DiscMachine(seed,{libraries:true,wide:true});
const u=await machine.login('GUEST1');
const {cpu}=start(compilerSeed(),8388608);
const offsets=[104454,104455,104792,104793,104794,104795,104796,104797,105210,105211];
// Switch entry i is a halfword at address 1 + 2*(i - lower bound).
const low=[59,60,9,10,11,12,13,14,3,4];
const extract=(b,index)=>Buffer.from(index.map(i=>b[i]));
const old=extract(cpu.memory,low),current=extract(u.director.get(0,64),low);
assert.deepEqual(old,extract(seed,offsets.map(i=>294080+i)));
assert.deepEqual(current,extract(installed,offsets.map(i=>294080+i)));
const diff=[];
for(let i=0;i<113648;i++)if(seed[294080+i]!==installed[294080+i])diff.push(i);
assert.deepEqual(diff.filter(i=>!gaps.includes(i)),offsets.filter((o,i)=>old[i]!==current[i]));
console.log('Flat and paged low bytes',old.toString('hex'),current.toString('hex'),diff.filter(i=>!gaps.includes(i)).length,'changed, plus',diff.filter(i=>gaps.includes(i)).length,'unwritten bytes');
