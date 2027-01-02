// Run the existing recovery installation on a 1 MiB 4/75 to make a
// transferable toolchain. Compare every common page before adopting it.
import {stage} from './reel.mjs';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {Cold,format} from '../../docs/781a/cold.js';
mkdirSync('build/boot55',{recursive:true});
const kit=format(readFileSync('docs/781a/system.bin'));
const m=new Cold(kit);
m.lines('GUEST1','GUEST2');
m.lines('DEMO','DEMO');
assert.match(m.operator('REBUILD'),/ENABLED/);
for(const stage of ['IMP 9/18','RUNTIME','PERMRTS']){
 const answer=m.lines('SYSGEN')[0];
 console.log(stage,m.cpu.steps,answer.slice(-140));
 assert.ok(answer.includes(stage+'\nVERIFIED'));
}
const pages=Array.from({length:30},(_,i)=>kit.files.get(93000+i));
writeFileSync('build/boot55/tools.bin',Buffer.concat(pages));
writeFileSync('build/boot55/maintenance.rdu',kit.spare);
stage(Buffer.concat(pages),kit.spare);
