import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {DiscMachine,Console78} from './archive/toal78/disc.mjs';

const html=readFileSync('docs/toal-disc.html','utf8');
const raw=gunzipSync(Buffer.from(html.match(/atob\('(H4sI[^']+)'/)[1],'base64'));
const site=new DiscMachine(raw);
const {director}=await site.login('GUEST1');
let output='', interrupt='', polled=false;
director.process.trace=pc=>{
  if(pc===0x4a000 && site.cpu.regs[11]===220) polled=true;
};
const terminal=new Console78(site,director,chunk=>{
  assert.equal(director.process.status,'ready');
  output+=chunk;
  if(interrupt) {
    assert.equal(terminal.interrupt(interrupt),'');
    interrupt='';
  }
});
terminal.notice=problem=>assert.fail(problem);
async function run(line,key='') {
  output='';
  interrupt=key;
  const r=await terminal.enter(line);
  assert.equal(interrupt,'');
  assert.equal(r.prompt,'\r\nCOMMAND:');
  return output+r.message;
}
assert.equal(terminal.interrupt('A'),'No running command');
assert.match(await run('MODEL','Q'),/SIGNAL WT 128 +TERMINATION REQUESTED/);
assert.match(await run('ECHO(AFTER)'),/\[AFTER\]/);
for(const key of ['C','A','H']) {
  const text=await run('MODEL',key);
  assert.equal(text.includes('TERMINATION REQUESTED'),key==='H');
}
polled=false;
assert.match(await run('MODEL','STOP'),/NUMBER OF PASSENGERS/);
assert.ok(polled);
assert.equal(await run('IMP(HELLO,OBJ)'),'Compiled OBJ\n');
assert.equal(await run('R(OBJ)'),' 55\n');
assert.equal((await terminal.enter('QUIT')).waiting,false);
site.close('GUEST1');
site.image();
console.log('Live disc output, BCIS signal 128, service 220 STOP and subsequent compilation passed.');
