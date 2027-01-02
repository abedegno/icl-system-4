// Compare a whole-page power cut with a remount of the previous browser
// revision. Discard the experimental raw media after reading it.
import {Boot55} from '../../docs/781a/boot55.js';
import {format} from '../../docs/781a/cold.js';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const media=format(readFileSync('build/boot55/system.bin'));
function boot(disc){
 const m=new Boot55(disc);
 m.lines('USER01');m.lines('DEMO');
 return m;
}
const m=boot(media);
for(const s of ['EDIT(S)','OLD','.'])m.lines(s);
const previous=structuredClone(media);
m.lines('EDIT(S)');
for(let i=0;i<36;i++)m.lines('X'.repeat(120));
const cuts=new Map();
m.discWrite=address=>{
 if([300,1000,1001,192].includes(address))cuts.set(address,structuredClone(media));
};
assert.equal(m.lines('.')[0],'SAVED\nCOMMAND:');
for(const [at,disc] of cuts){
 const cpu=boot(disc);
 const reply=cpu.lines('LIST(S)')[0];
 console.log('Before',at,cpu.lines('SPACE')[0].split('\n')[0],reply.split('\n')[0].slice(0,35));
}
assert.ok(cuts.has(192)&&cuts.has(1001));
const restored=boot(previous);
assert.equal(restored.lines('LIST(S)')[0],'OLD\nCOMMAND:');
assert.equal(restored.lines('SPACE')[0],'1023 FREE PAGES\nCOMMAND:');
assert.equal(boot(media).lines('LIST(S)')[0],('X'.repeat(120)+'\n').repeat(36)+'COMMAND:');
