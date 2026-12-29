import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compileArchive} from './docs/imp-self.js';
import {buildStudent} from './toal78.mjs';
import {bootStudent} from './archive/toal78/machine.mjs';
import {Terminal} from './docs/terminal.js';
import {commandRegisters} from './docs/shared-program.js';

// Compile the photographic text before supplying a single missing body.
const raw = readFileSync('archive/toal78/bcis.imp','ascii');
const missing = ['GETTIM','EXIST','SVC','WRITE','PRINTSTRING','OPT','DELIVER','DOTCO','LOADCO','DOLLARCO'];
assert.throws(() => compileArchive(Buffer.from(raw+'%ENDOFPROGRAM\n')), error => {
  const faults = error.log.split('\n').filter(line => line.startsWith('*'));
  assert.equal(faults.length, missing.length);
  assert.deepEqual(faults.map(line => line.match(/FAULT 28 \(ROUTINE BODY MISSING\)\s+(\w+)/)?.[1]).sort(),
    missing.sort());
  return true;
});
console.log('Uncompleted listing has exactly ten missing bodies and no other compiler faults.');
const image = await buildStudent(console.log);
assert.deepEqual(image.files.map(([name])=>name).sort(),['HELLO','PROBEO','TOALLIB']);
await assert.rejects(bootStudent({...image,catalogue:[]}),/Selected BASEFILE missing/);
const {site,director,first,enter} = await bootStudent(image);
const job = director.process, count = site.jobs.length, record = job.record;
function read(at,n) {
  const bytes = Buffer.alloc(n);
  site.transfer(job,at,bytes);
  return bytes;
}
assert.deepEqual(site.entry,{pc:0x200010,r0:131<<16});
assert.equal(site.fileWindow,33<<16);
const base=Buffer.from(image.catalogue[0][1].slice(1),'base64').subarray(8);
const code=base.readUInt32BE(4), pattern=base.readUInt32BE(8), linkage=base.readUInt32BE(12);
assert.equal(code,16);
assert.ok(code<pattern && pattern<linkage && linkage<base.length);
assert.equal(base.readUInt32BE(linkage),6);
const entries=new Set();
for(let at=base.readUInt32BE(linkage+4);at;at=base.readUInt32BE(linkage+at)) {
  const p=linkage+at;
  assert.ok(at>=28 && p+32<=base.length);
  const name=base.toString('ascii',p+21,p+21+base[p+20]);
  assert.ok(!entries.has(name),name);
  entries.add(name);
  assert.ok(base.readUInt32BE(p+4)<=base.readUInt32BE(p+12));
  assert.ok(base.readUInt32BE(p+12)<pattern-code);
  assert.ok(base.readUInt32BE(p+8)<linkage-pattern);
}
for(const name of ['S#GO','BCIS','IMP','LOGIN475']) assert.ok(entries.has(name),name);
console.log(entries.size+' entries in list 1');
assert.equal(base.readUInt32BE(0),base.length);
assert.equal(site.readersOf('BASEFILE'),1);
assert.equal(read(0x1260,6).toString(),'\x05LOCAL');
assert.equal(read(11538432-978*4,7).toString(),'\x06GUEST1');
assert.equal(read(11538432-893*4,4).readUInt32BE(),131<<16);
assert.match(first.message,/COMMAND INTERPRETER VERSION LOCAL/);
assert.equal(first.prompt,'\r\nCOMMAND:');
function expect(line,message,prompt=first.prompt) {
  const r=enter(line);
  if(message instanceof RegExp) assert.match(r.message,message);
  else assert.equal(r.message,message,line+': '+JSON.stringify(r.message));
  assert.equal(r.prompt,prompt);
  assert.equal(r.waiting,prompt!=='');
  assert.equal(job.record,record);
  assert.equal(site.jobs.length,count);
}
expect('#LISTSFI',/BASE FILE: TOALBASE\n/);
expect('ECHO(EDIN BURGH)','[EDINBURGH]\n');
expect('ECHO(WORD','','Param:');
expect('TWO)','[WORDTWO]\n');
expect('ECHO(MixedCase)','[MixedCase]\n');
expect('ECHO','[]\n');
expect('BAD-NAME',' BAD-NAME NOT VALID\n');
expect('.FOO','.FOO NOT VALID\n');
expect('$BAD','$BAD INVALID\n');
expect('#SHOW','#SHOW UNAVAILABLE\n');
expect('MISSING','Cannot load\n');
expect('ECHO('+'A'.repeat(63)+')','['+'A'.repeat(63)+']\n');
expect('ECHO('+'A'.repeat(64)+')','PARAM TOO LONG\n');
expect('LIST(HELLO)',readFileSync('archive/toal78/hello.imp','ascii'));
expect('IMP(HELLO,OBJ,LST)','Compiled OBJ\n');
expect('LIST(LST)',/COMPILER RELEASE 9 VERSION 18[^]*9 STATEMENTS COMPILED/);
expect('R(OBJ)',' 55\n');
expect('R(OBJ)',' 55\n');
expect('IMP(MISS,OBJ)','File not found - MISS\n');
expect('R(MISS)','Cannot load\n');
function input(name,lines) {
  expect('NEW('+name+')','','Source:');
  for(const line of lines) expect(line,'','Source:');
  expect('.END',name+' saved\n');
}
input('BAD',['%BEGIN','X=2','%ENDOFPROGRAM']);
expect('IMP(BAD,BADO)',/FAULT 16 .*X[^]*PROGRAM CONTAINS  1 FAULT/);
expect('R(BADO)','Cannot load\n');
input('TEST',['%BEGIN','WRITE(6*7,1)','NEWLINE','%ENDOFPROGRAM']);
expect('IMP(TEST,OBJ)','Compiled OBJ\n');
expect('R(OBJ)',' 42\n');
expect('DIVIDE(12)',' 21\n');
expect('DIVIDE','\nSIGNAL WEIGHT 104\n');
assert.equal(read(commandRegisters+512,4).readUInt32BE(),104);
expect('ECHO(OK)','[OK]\n');
expect('IMP(HELLO,OBJ)','Compiled OBJ\n');
expect('R(OBJ)',' 55\n');
assert.equal(read(11538432-978*4,7).toString(),'\x06GUEST1');
assert.equal(site.readersOf('BASEFILE'),1);
expect('#BASE','BASE FILE RESET TO MANAGR.BASEFILE\n');
expect('#LISTSFI',/BASE FILE: MANAGR.BASEFILE\n/);
expect('R(OBJ)',' 55\n');
assert.equal(site.readersOf('BASEFILE'),1);
assert.ok(base.equals(site.basefile.segments[0].subarray(0,base.length)));
assert.equal(site.basefile.writes,0);
expect('QUIT','','');
const reset=Array.from({length:7},(_,i)=>director.systemName(i+1));
assert.equal(reset[0],'MANAGR.BASEFILE');
assert.equal(reset[4],'MANAGR.BASELIB');
site.endTerminal(job);
const standard=new Terminal(JSON.stringify([['#SFI',JSON.stringify(reset)]]));
await standard.line('GUEST1');
assert.match(await standard.line('DEMO'),/PROCESS STARTED/);
assert.match(await standard.line('#LISTSFI'),/BASE FILE: MANAGR.BASEFILE/);
assert.equal(standard.director.command('FILES'),'FILES');
console.log('Private login at X200010, R0, SFI selection, reset and standard login passed.');
console.log('Resident BCIS, guest compilation, listing, R, syntax, continuation, guest LOAD, divide recovery and QUIT passed.');
