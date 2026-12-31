// Isolated control. The public disc keeps its March 8.5 interpreter.
// Release BCIS's input wait, run the existing activity adapter, then
// require a new command prompt from the same Director.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {DiscMachine} from './archive/toal78/disc.mjs';
import {command} from './archive/newcli/test-disc.mjs';
import {volume} from './docs/terminal-volume.js';
import {impiAt} from './docs/terminal-layout.js';
import {openImpi} from './docs/imp8.js';
const pack=readFileSync('build/late-sysgen/resident-pair.disc');
const image=Buffer.from(volume.blocks.find(([a])=>a===impiAt)[1],'base64');
const at=65536+24+16384+48;
pack.fill(0,at,at+131072);
pack.set(image,at);
const s=new DiscMachine(pack,{wide:true,libraries:true,resident:true});
const t=await s.login('GUEST2'),d=t.director;
command(t,'QUIT');
const data=d.interpreterFile('#IMPIOBJ');
assert.ok(image.equals(data));
const session=openImpi(data,'',s,d.process);
const script="%INTEGER A\nA=11\nA=A*8\nWRITE(A,1)\nNEWLINE\n%ENDOFPROGRAM";
let out='';
for(const line of ['',...script.split('\n')]){
 const r=await session.exchange(line+'\n',async job=>{
  while(job.status==='ready')if(!s.runSlice())throw Error('No runnable activity');
  assert.equal(job.activityOwner,d.process);
  if(job.status==='input')assert.equal(job.record,d.process.record);
  if(job.status!=='input'){
   assert.equal(job.status,'finished',job.error);
   while(d.process.status==='ready')if(!s.runSlice())throw Error('No runnable caller');
   assert.equal(d.completion().id,job.id);
  }
 });
 assert.equal(r.done,line==='%ENDOFPROGRAM');
 console.log(line,r.output);
 out+=r.output;
}
assert.match(out,/Interpreter Version 8d[\s\S]* 88\n#CLOSE/);
assert.ok((await d.scheduled('')).waiting);
command(t,'#LISTSFI',/LASTBASE/);
