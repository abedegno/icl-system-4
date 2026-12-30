// Exercise the original clients through the complete browser pack.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {DiscMachine,Console78} from './archive/toal78/disc.mjs';

const html=readFileSync('docs/toal-disc.html','utf8');
const raw=gunzipSync(Buffer.from(html.match(/atob\('(H4sI[^']+)'/)[1],'base64'));
const site=new DiscMachine(raw);
const t=await site.login('GUEST1');
assert.equal(t.first.prompt,'\r\nCOMMAND:');
const calls=[];
t.director.process.trace=pc=>{
  // REL has loaded R11 from the incoming halfword before entering P2.
  if(pc===0x4a000) calls.push(site.cpu.regs[11]);
};
function enter(s,prompt) {
  calls.length=0;
  const r=t.enter(s);
  assert.ok(r.waiting,s);
  assert.equal(r.prompt,prompt,s);
  return r.message;
}
assert.equal(enter('?','\r\nCOMMAND:'),'? NOT VALID\n');
assert.deepEqual(calls,[206,208,0]);
enter('.PROMPT(READY)','READY');
assert.ok(calls.includes(203));
enter('ECHO(','Param:');
assert.deepEqual(calls,[206,203,0]);
assert.equal(enter('TEST)','READY'),'[TEST]\n');
console.log('BCIS diagnostic, prompt and continuation exercised 203, 206 and 208.');
enter('BUFFER1','INPUT: ');
enter('ABC<E>','REPETITIONS: ');
enter('1','READER SPEED: ');
enter('1','PRINTER SPEED: ');
const drawing=enter('1','INPUT: ');
assert.match(drawing,/READER: +ABC/);
assert.match(drawing,/BUFFER: +\|A\|/);
assert.match(drawing,/PRINTER: +ABC/);
assert.ok(calls.filter(n=>n===208).length>20);
enter('X<E>','REPETITIONS: ');
enter('-1','READY');
console.log('BUFFER1 drew the transfer and returned through CLOSE.');
// Pass the output port high-water mark. No lines are fed to MODEL.
let screens='',stop=false;
const console78=new Console78(site,t.director,chunk=>{
  screens+=chunk;
  if(!stop && screens.length>3900) {
    assert.equal(console78.interrupt('STOP'),'');
    stop=true;
  }
  assert.ok(screens.length<20000,'MODEL did not collect STOP');
});
for(let n=0;n<2;n++) {
  screens='';
  stop=false;
  calls.length=0;
  const result=await console78.enter('MODEL');
  screens+=result.message;
  assert.equal(result.prompt,'READY');
  assert.ok(stop && calls.includes(220));
  assert.match(screens,/NUMBER OF PASSENGERS=1 +TIME SINCE START= 0\.000/);
  assert.match(screens,/FLOOR +QUEUE +MEAN QUEUE/);
  assert.match(screens,/TIME SINCE START= 1000\.000/);
}
// Zero repetitions keeps the original reader running until STOP.
enter('BUFFER1','INPUT: ');
enter('ABC<E>','REPETITIONS: ');
enter('0','READER SPEED: ');
enter('1','PRINTER SPEED: ');
screens='';
stop=false;
assert.equal((await console78.enter('1')).prompt,'READY');
assert.ok(stop && calls.includes(220));
assert.match(screens,/PRINTER:/);
const distribution=enter('TESTRAND(INT)','READY');
const counts=[...distribution.matchAll(/^ +\d+ +(\d+) +/gm)];
assert.equal(counts.length,8);
assert.equal(counts.reduce((n,m)=>n+Number(m[1]),0),1000);
console.log('QUEUES displayed two times, stopped, restarted and counted 1,000 draws.');
assert.equal(t.enter('QUIT').waiting,false);
site.close('GUEST1');
site.image();
