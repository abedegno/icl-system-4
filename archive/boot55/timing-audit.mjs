// Whitfield & Wight Table 1. The two paired entries give no case weights.
import {instructionNs} from '../../docs/meter.js';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const fixed={'18':800,'58':1650,'5a':1930,'1a':1090,'1c':5450,'05':1790,'07':1310,'2a':3220,'2c':11040};
for(const [op,ns] of Object.entries(fixed))assert.equal(instructionNs(parseInt(op,16),0),ns);
assert.equal(instructionNs(0x90,7),6130);
assert.equal(instructionNs(0xd2,15),12090);
assert.equal(instructionNs(0x50,0),(1250+1470)/2);
assert.equal(instructionNs(0x47,0),(1440+1670)/2);
const data=['compile','skimp'].map(file=>readFileSync(new URL('results/workload/'+file+'.jsonl',import.meta.url),'utf8')).join('');
for(const row of data.trim().split('\n').map(s=>JSON.parse(s))){
 const {name,ns,opcodes,refills,interrupts,routineNs}=row;
 const cost={fixed:0,midpoint:0,transfer:0,fallback:0};
 let steps=0;
 for(const [op,[count,time]] of Object.entries(opcodes)){
  steps+=count;
  const kind=op in fixed?'fixed':['50','47'].includes(op)?'midpoint':['90','98','d2'].includes(op)?'transfer':'fallback';
  cost[kind]+=time;
  if(kind!=='transfer')assert.equal(count*instructionNs(parseInt(op,16),0),time);
 }
 assert.equal(Object.values(cost).reduce((a,b)=>a+b),ns);
 const swingNs=110*opcodes['50'][0]+115*opcodes['47'][0];
 const fixedNs=ns-cost.fallback;
 const scaleTo4800ms=row.statements===275?(4.8e9-fixedNs)/cost.fallback:undefined;
 const serialExtraNs=4630*refills+5000*interrupts.turn;
 const top=Object.entries(routineNs).sort((a,b)=>b[1]-a[1]).slice(0,5);
 console.log(JSON.stringify({name,ns,steps,cost,swingNs,serialExtraNs,scaleTo4800ms,top}));
}
