import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compileArchive} from './docs/imp-self.js';
import {buildStudent} from './toal78.mjs';
import {bootStudent} from './archive/toal78/machine.mjs';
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
const {site,director,first,enter} = await bootStudent(image);
const job = director.process, count = site.jobs.length, record = job.record;
function read(at,n) {
  const bytes = Buffer.alloc(n);
  site.transfer(job,at,bytes);
  return bytes;
}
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
expect('QUIT','','');
console.log('Resident BCIS, guest compilation, listing, R, syntax, continuation, guest LOAD, divide recovery and QUIT passed.');
