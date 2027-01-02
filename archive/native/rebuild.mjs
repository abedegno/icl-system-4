import {Native} from './machine.mjs';
const session=process.argv.includes('--cohort')?await import('../cohort/machine.mjs'):process.argv.includes('--pool')?await import('../figure7/pool.mjs'):process.argv.includes('--residency')?await import('../residency/machine.mjs'):process.argv.includes('--session')?await import("../session/machine.mjs"):null;
const installed=session?{Rotating:session.Session,Machine:session.Tracks,media:session.media}:process.argv.includes('--installation')?await import('../installation/machine.mjs'):null;
const trial=installed||process.argv.includes('--rotating');
const Cold=installed?installed.Rotating:trial?(await import('../rotating/machine.mjs')).Rotating:Native;
import {format} from '../../docs/781a/cold.js';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const media=installed?installed.media():format(readFileSync(trial?'build/781a/rotating.bin':'build/781a/native.bin'));
const m=new Cold(media);
m.lines('GUEST1');
m.lines('DEMO');
assert.match(m.operator('BUILD'),/ENABLED/);
for(const stage of ['RUNTIME','SUPERVISOR','DIRECTOR','DEMONS','BASEFILE']){
 const result=m.lines('SYSGEN')[0];
 console.log(stage,result.trim());
 assert.ok(result.includes(stage+'\nVERIFIED'));
}
m.lines('LOGOUT');
assert.equal(m.operator('CHANGE'),'SYSTEM CLOSED');
for(const page of installed?[1,2,3,4,5,6,7,35,48,50]:[35,48,50]){
 const extent=b=>b.slice(4096*page,4096*(page+1));
 assert.deepEqual(extent(media.spare),extent(media.rdu));
}
const replacement={rdu:media.spare,files:media.files};
if(trial&&process.argv.includes('--tracks')){
 const {demonstrate}=await import('../rotating/demo.mjs');
 await demonstrate(replacement,installed||undefined);
}else{
 const next=new Cold(replacement);
 assert.match(next.operator('STATUS'),/RDU B/);
 next.lines('GUEST1','GUEST4');
 next.lines('DEMO','DEMO');
 for(const s of ['EDIT(S)','%BEGIN','WRITE(37,1)','%ENDOFPROGRAM','.','IMP(S,O)'])next.lines(s,s.replace('37','61'));
 assert.deepEqual(next.lines('RUN(O)','RUN(O)'),[' 37\nCOMMAND:',' 61\nCOMMAND:']);
 console.log('Rebuilt Director and BASEFILE, RDU B ran 37 and 61');
}
