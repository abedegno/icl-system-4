import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { prepareReaders, runReaders } from './docs/shared-run.js';
import { programBase } from './docs/shared-program.js';

const {bci}=JSON.parse(readFileSync('docs/shared475.json','utf8'));
const machine=await prepareReaders(bci);
const {site,users}=machine;
const object=site.store.segments[0];
const original=object.slice();
const log=[];
const trial=await runReaders(machine,async n=>{
  if(log.at(-1)!==n) log.push(n);
});
console.log(machine.listing,trial,log);
const [a,b]=trial.rows;
assert.equal(trial.peak,2);
assert.ok(trial.turns>=3);
assert.equal(trial.remaining,0);
assert.equal(trial.reads,1);
assert.equal(trial.writes,0);
assert.equal(a.code,b.code);
assert.equal(a.code,site.store.frame(0));
assert.equal(a.globals,b.globals);
assert.ok(a.physical && b.physical && a.physical!==b.physical);
assert.deepEqual(site.cpu.memory.slice(a.code,a.code+4096),original.slice(0,4096));
for(const row of trial.rows) {
  assert.ok(row.steps>=row.overlap && row.overlap>0);
  assert.equal(row.output,'12');
  assert.deepEqual(row.services,[218,169,170,218]);
}
// Identical users can finish the loop before either one disconnects.
// Stagger a second run to exercise execution after the first release.
let firstSteps=0,both=false,alone=false;
users[0].process.trace=pc=>{
  if(pc>=programBase+16 && pc<programBase+264) firstSteps++;
};
const early=users[0].scheduled('R(COUNTO)');
while(firstSteps<20000) assert.ok(site.runSlice());
users[1].process.trace=pc=>{
  if(pc<programBase+16 || pc>=programBase+264) return;
  if(site.readersOf('COUNTO')===2) both=true;
  if(both && site.readersOf('COUNTO')===1) alone=true;
};
const late=users[1].scheduled('R(COUNTO)');
assert.deepEqual((await Promise.all([early,late])).map(reply=>reply.message),['12','12']);
assert.ok(both && alone);
for(const user of users) user.process.trace=undefined;
assert.deepEqual(log,[0,1,2,1,0]);
assert.deepEqual(object,original);

// Exercise the guest Director directly, including malformed requests.
function request(d,op,mode=6,segment=44,name='MANAGR.COUNTO') {
  const p=new Uint8Array(32);
  const v=new DataView(p.buffer);
  v.setUint16(0,op);
  p[12]=name.length;
  p.set(new TextEncoder().encode(name),13);
  v.setUint16(28,segment);
  v.setUint16(30,mode);
  const result=d.exchangeBlock(p);
  return [12,16,20].map(i=>result.getUint32(i));
}
const [first,second]=users;
assert.equal(request(first,169,7)[0],1);
assert.equal(request(first,169,6,43)[0],1);
assert.equal(request(first,169,6,44,'MANAGR.MISSING')[0],3);
assert.equal(request(first,169)[0],0);
assert.equal(request(first,169)[0],5);
assert.equal(request(second,170)[0],2);
assert.equal(site.readers,1);
assert.deepEqual(request(first,170),[0,44,1]);
assert.equal(site.readers,0);
assert.equal(first.interpret('R(ABSENT)').message,'Cannot load ABSENT');
assert.equal(first.interpret('R(COUNTO)').message,'12');
assert.equal(site.store.reads,1);
assert.equal(site.readers,0);
assert.equal(programBase,44*65536);

// Compile a real store into the connected file. It must leave the code
// frame intact and drop only the reader that attempted the store.
const violation=await prepareReaders(bci,`%BEGIN
INTEGER(${programBase+16})=0
%ENDOFPROGRAM`);
const text=violation.site.store.segments[0].slice(0,4096);
assert.throws(()=>violation.users[0].interpret('R(COUNTO)'),/Shared program connection violation/);
assert.equal(violation.site.readers,0);
assert.equal(violation.site.store.writes,0);
const code=violation.site.store.frame(0);
assert.deepEqual(violation.site.cpu.memory.slice(code,code+4096),text);
console.log('Guest store rejected. Original code intact.');

// Force replacement of executable pages while both readers are active.
const large=await prepareReaders(bci,`%BEGIN
${("%PRINTTEXT '"+'A'.repeat(52)+"'\n").repeat(300)}%ENDOFPROGRAM`,4);
const report=await runReaders(large);
console.log('Pressure',large.listing,report.reads,large.site.store.evictions);
assert.ok(large.site.store.evictions>0);
assert.deepEqual(report.rows.map(row=>row.output),['A'.repeat(4095),'A'.repeat(4095)]);
assert.equal(report.writes,0);
assert.equal(report.remaining,0);

// Reader slots and file connections survive the other user's logout.
assert.equal(request(first,169)[0],0);
assert.equal(request(second,169)[0],0);
site.endTerminal(first.process);
assert.equal(site.readers,1);
assert.deepEqual(request(second,170),[0,44,1]);
assert.equal(site.readers,0);
