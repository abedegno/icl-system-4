import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {SharedProgram,commandRegisters} from './docs/shared-program.js';
import {residentTerminal} from './docs/shared-run.js';
import {flags} from './docs/states.js';
import {supervisor} from './docs/paged-imp.js';

const {bci}=JSON.parse(readFileSync('docs/shared475.json'));
const site=new SharedProgram(16);
const users=['GUEST1','GUEST2'].map(name=>residentTerminal(site,bci,name));
for(const t of users) {
  await t.line(t.user);
  await t.line('DEMO');
}
const [a,b]=users;
const owner=a.director.process, record=owner.record;
const count=site.jobs.length;
const source=`%BEGIN
%SYSTEMROUTINESPEC SUSPEND
%SYSTEMROUTINESPEC QUIT
%INTEGER N
N=21
WRITE(N,1)
SUSPEND
WRITE(N*2,1)
QUIT
PRINT SYMBOL(65)
%ENDOFPROGRAM
`;
a.director.saveSource('TEST',source);
// Inject a processor indication at the actual entry to the shared text.
// No instruction or file is modified to manufacture the exception.
let injected=false;
owner.trace=pc=>{
  if(pc===44*65536+16 && !injected) {
    injected=true;
    site.cpu.request(flags.divide);
  }
};
await assert.rejects(a.line('IMP TEST,OBJ'),/Compiler fault/);
owner.trace=undefined;
assert.ok(injected);
const fault=new Uint8Array(4);
site.transfer(owner,commandRegisters+512,fault);
assert.equal(new DataView(fault.buffer).getUint32(0),104);
assert.equal(site.readersOf('#IMP918'),0);
assert.ok(!a.director.files().includes('OBJ'));
const task=a.line('IMP TEST,OBJ');
const interrupted=assert.rejects(task,/Operator interrupt/);
for(let i=0; !site.interrupt(owner); i++){
  assert.ok(i<500);
  await new Promise(resolve=>setTimeout(resolve,0));
}
await interrupted;
const dump=new Uint8Array(104);
site.transfer(owner,commandRegisters+512,dump);
assert.equal(new DataView(dump.buffer).getUint32(0),128);
assert.equal(site.readersOf('#IMP918'),0);
assert.ok(!a.director.files().includes('OBJ'));
assert.match(await a.line('IMP TEST,OBJ'),/COMPILED SUCCESSFULLY/);
assert.equal(await a.line('RUN OBJ'),' 21');
assert.equal(a.prompt,'INT:');
assert.equal(await a.line('//RESUME 2'),'');
assert.equal(a.prompt,'INT:');
b.director.interpreterFile=()=>{throw Error('Host fetched interpreter')};
assert.match(await b.line('IMPI'),/version 8\.5/);
assert.equal(owner.directorFrame,supervisor.dirFrame);
assert.equal(b.last.directorFrame,owner.directorFrame);
assert.equal(await b.line('WRITE(10,1)'),' 10');
assert.equal(await a.line('//RESUME'),' 42');
assert.equal(a.phase,'command');
assert.equal(await a.line('RUN OBJ'),' 21');
assert.equal(await a.line('//QUIT'),'');
assert.equal(a.phase,'command');
assert.equal(await a.line('RUN OBJ'),' 21');
assert.equal(await a.line('//RESUME 1'),' 42');
assert.match(await b.line('%ENDOFPROGRAM'),/#CLOSE#/);
assert.equal(site.jobs.length,count);
assert.equal(owner.record,record);
console.log('IMP interrupt, SUSPEND, RESUME and QUIT passed with concurrent guest-loaded IMPI.');
