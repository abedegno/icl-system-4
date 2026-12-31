// Restart controls for the offline packs. Never edit the engineering images.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {DiscMachine} from './archive/toal78/disc.mjs';
import {command} from './archive/newcli/test-disc.mjs';
const load=id=>readFileSync('build/late-sysgen/'+id+'.disc');
const cold=d=>new DiscMachine(d,{libraries:true,wide:true});
const first=load('rdu-kit');
for(const id of ['rdu1','rdu2']){
 const d=load(id);
 assert.ok(d.subarray(0,16384).equals(first.subarray(0,16384)));
 assert.ok(d.subarray(65536,7*65536).equals(first.subarray(65536,7*65536)));
 const m=cold(d);
 assert.throws(()=>m.mountOutput(),/No offline output/);
 assert.equal(m.systemReads.length,9);
 assert.match(m.systemReads[7],/003300/);
 assert.match(m.systemReads[8],/009000/);
 const t=await m.login('GUEST1');
 command(t,'#LISTSFI',/LASTBASE/);
 command(t,'IMP(HELLO,ANSWER)','Compiled ANSWER\n');
 command(t,'R(ANSWER)',' 55\n');
 d.fill(0,0,16384);
 assert.throws(()=>cold(d),/Unsupported disc command/);
 console.log(id,'409600 bytes verified, nine startup reads, blank startup rejected');
}
