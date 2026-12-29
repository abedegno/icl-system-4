// Exercise the original clients through the complete browser pack.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {DiscMachine} from './archive/toal78/disc.mjs';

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
assert.deepEqual(calls,[206,208]);
enter('.PROMPT(READY)','READY');
assert.ok(calls.includes(203));
enter('ECHO(','Param:');
assert.deepEqual(calls,[206,203]);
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
const first=enter('MODEL','Enter or STOP: ');
assert.match(first,/NUMBER OF PASSENGERS=1 +TIME SINCE START= 0\.000/);
assert.match(first,/FLOOR +QUEUE +MEAN QUEUE/);
assert.match(enter('','Enter or STOP: '),/TIME SINCE START= 1000\.000/);
enter('STOP','READY');
assert.ok(calls.includes(220));
assert.equal(enter('MODEL','Enter or STOP: '),first);
enter('stop','READY');
const distribution=enter('TESTRAND(INT)','READY');
const counts=[...distribution.matchAll(/^ +\d+ +(\d+) +/gm)];
assert.equal(counts.length,8);
assert.equal(counts.reduce((n,m)=>n+Number(m[1]),0),1000);
console.log('QUEUES displayed two times, stopped, restarted and counted 1,000 draws.');
assert.equal(t.enter('QUIT').waiting,false);
site.close('GUEST1');
site.image();
