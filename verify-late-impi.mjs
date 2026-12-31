// Interchange trial. Keep the 8d interpreter in its own machine.
// Only the guest-compiled program file crosses between the two systems.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Terminal} from './docs/terminal.js';
import {boot,command,source,save} from './archive/newcli/test-disc.mjs';
import {indexPage,descriptor} from './archive/toal78/index78.mjs';
const s=boot(),u=await s.login('GUEST1');
source(u,'FRAMES',readFileSync('examples/imp8-frames.imp','ascii').trimEnd().split('\n'));
command(u,'PARM(MON)');
command(u,'IMP(FRAMES,FRAMEO)','Compiled FRAMEO\n');
command(u,'PARM');
const raw=save(s,u),p=Buffer.from(indexPage(raw,0));
const slot=descriptor(p,'FRAMEO');
assert.ok(slot);
const segment=p.readUInt16BE(slot+22)>>4;
const data=Buffer.from(boot(raw).store.segments[segment]);
const size=data.readUInt32BE(0);
assert.ok(size>16 && size<=65536);
const file='O'+data.subarray(0,size).toString('base64');
const t=new Terminal(JSON.stringify([['FRAMEO',file]]));
for(const line of ['GUEST1','DEMO'])await t.line(line);
assert.equal(t.director.read('FRAMEO',true),file);
assert.ok(t.director.library('FRAMEO').links.some(l=>l.name==='S#IMPMON'));
console.log(await t.line('IMPI(,FRAMEO)'));
let output='';
let script=readFileSync('examples/imp8-frames.in','ascii');
if(process.argv.includes('--expression')){
 script=script.replace('$TRAP 7','$TRAP 7, 3').replace('MON_A=88','MON_A=MON_A*8');
}
for(const line of script.trimEnd().split('\n')){
  const reply=await t.line(line);
  console.log(line,reply);
  output+=reply+'\n';
}
assert.match(output,/break: INNER \( 3 \) line 7[\s\S]*BLUE[\s\S]*break: OUTER[\s\S]* 11[\s\S]*break: INNER/);
assert.match(output,/B = 'GREEN'[\s\S]*A = 88[\s\S]*GREEN 88/);
