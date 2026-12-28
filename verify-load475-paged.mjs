// Run after npm run build. All user objects are compiled in the guest.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Terminal} from './docs/terminal.js';
import {assemble} from './docs/usercode.js';

const initial=readFileSync('docs/load475.json','utf8');
const t=new Terminal(initial);
const tty=t.director.process;
const word=at=>{
  const bytes=new Uint8Array(4);
  t.system.transfer(tty,at,bytes);
  return new DataView(bytes.buffer).getUint32(0);
};
const line=s=>t.line(s);
async function login(term) {
  await term.line('GUEST1');
  assert.match(await term.line('DEMO'),/PROCESS STARTED/);
}
async function compile(source,object) {
  assert.match(await line('IMP '+source+','+object),/COMPILED SUCCESSFULLY/);
}
async function program(name,source) {
  await line('NEW '+name);
  for(const l of source.split('\n')) await line(l);
  await line('.END');
  await compile(name,name+'O');
}
await login(t);
await compile('GREET','GOBJ1');
await compile('TEST','TOBJ1');
await line('USERLIB(LIB1)');
await line('INSERTFILE(GOBJ1)');
assert.equal(await line('RR(SAY)'),'HELLO');
assert.equal(await line('R(TOBJ1)'),'BEFORE HELLOHELLO');
const boundary=word(2457620);
assert.ok(boundary>2490368 && boundary<2490624);
console.log('Guest IMP, USERLIB, INSERTFILE, RR and R passed.');

await program('STATIC',`%BEGIN
%EXTERNALROUTINESPEC SAY
SAY
%ENDOFPROGRAM`);
await program('OPTION',`%BEGIN
%EXTERNALROUTINESPEC ABSENT
%INTEGER A
A=1
ABSENT %IF A=0
PRINTSYMBOL(65)
%ENDOFPROGRAM`);
assert.equal(await line('R(OPTIONO)'),'Unsatisfied reference ABSENT\nA');
assert.equal(await line('R(STATICO)'),'HELLO');
await line('USERLIB(EMPTY)');
assert.equal(await line('R(STATICO)'),'Illegal call on routine SAY');
assert.equal(await line('R(TOBJ1)'),'Illegal call on routine SAY');
assert.equal(await line('R(ABSENT)'),'Cannot load ABSENT');
assert.equal(await line('R(GREET)'),'Cannot load GREET');
assert.equal(await line('R(GOBJ1)'),'Cannot load GOBJ1');
assert.equal(await line('RR(SAY)'),'Cannot load SAY');
await line('APPENDLIB(LIB1)');
assert.equal(await line('R(STATICO)'),'HELLO');
assert.equal(word(2457620),boundary);
console.log('Missing, unused and wrong-kind references and appended library passed.');

const peer=t.system.submit('PEER',`%BEGIN
%INTEGER I
%CYCLE I=1,1,1000000
%REPEAT
%PRINTTEXT 'COMPLETE'
%ENDOFPROGRAM`, '',true);
const cpu=t.system.cpu;
const step=cpu.step;
const gate=2461696+2048+assemble(readFileSync('src/load475-port.uc','ascii')).bytes.length;
// Port entry 256 runs once per request. The six-byte Director trace
// retains only the last three pairs. Count all four pairs here.
const events=[];
const jobs=t.system.jobs.length;
const before=tty.faults;
t.director.calls.length=0;
cpu.step=function(){
  const pc=this.pc, p1=this.state===1;
  step.call(this);
  if(p1 && !this.pageFault) {
    if(pc===256) events.push('service');
    if(pc===gate) events.push('bind');
    if(pc===2621440+24) events.push('main');
  }
};
try {
  assert.equal(await line('R(TOBJ1)'),'BEFORE HELLOHELLO');
} finally {
  cpu.step=step;
}
assert.deepEqual(events,['service','service','service','service','service','service','main','bind','service','service']);
assert.equal(t.system.jobs.length,jobs);
assert.equal(t.director.process,tty);
assert.equal(word(2457620),boundary);
assert.deepEqual(t.director.calls,[169,170,169,170,169,170]);
assert.ok(tty.faults>before);
assert.ok(peer.instructions>0);
assert.equal(peer.status,'ready');
console.log('Concurrent job steps',peer.instructions,'terminal faults',tty.faults-before);
while(peer.status==='ready') assert.ok(t.system.runSlice());
assert.equal(peer.status,'finished',peer.error);
assert.equal(peer.output,'COMPLETE');
const saved=t.snapshot();
const fresh=new Terminal(saved);
await login(fresh);
await fresh.line('USERLIB(EMPTY)');
assert.equal(await fresh.line('R(TOBJ1)'),'BEFORE HELLOHELLO');
// A later compilation must replace the old code even when the library
// still points to the same file. This also detects stale first-call slots.
await fresh.line('EDIT GREET');
for (const s of ['%EXTERNALROUTINE SAY','PRINTSTRING("NEW")','%END','%ENDOFFILE','.END'])
  await fresh.line(s);
assert.match(await fresh.line('IMP GREET,GOBJ1'),/COMPILED SUCCESSFULLY/);
assert.equal(await fresh.line('R(TOBJ1)'),'BEFORE NEWNEW');
console.log('Cold catalogue reload and replacement of the provider passed.');
