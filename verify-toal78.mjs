import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compileArchive} from './docs/imp-self.js';
import {buildStudent,writeStudentPage} from './toal78.mjs';
import {bootStudent,nextLogin} from './archive/toal78/machine.mjs';
import {residentTerminal} from './docs/shared-run.js';
import {timePage} from './docs/core.js';
import './verify-toal-lists.mjs';
const com=(131<<16)+4096;
const stock=JSON.parse(readFileSync('docs/shared475.json')).bci;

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
if(process.argv.includes('--browser')) writeStudentPage(image);
for(const name of ['HELLO','PROBEO','TOALLIB','BCIS','ENTRY','PACK','PACKO','JOIN','JOINO','RELINK','AGAIN','SRC0','SRC6','MOD0','MOD6'])
  assert.ok(image.files.some(([key])=>key===name),name);
await assert.rejects(bootStudent({...image,catalogue:[]}),/Selected BASEFILE missing/);
const {site,director,first,enter} = await bootStudent({...image,catalogue:[]},image.machine);
const job = director.process, record = job.record;
let count = site.jobs.length;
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
assert.equal(read(com-978*4,7).toString(),'\x06GUEST1');
assert.equal(read(com-893*4,4).readUInt32BE(),131<<16);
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
assert.equal(read(com+512,4).readUInt32BE(),104);
expect('ECHO(OK)','[OK]\n');
expect('IMP(HELLO,OBJ)','Compiled OBJ\n');
expect('R(OBJ)',' 55\n');
assert.equal(read(com-978*4,7).toString(),'\x06GUEST1');
assert.equal(site.readersOf('BASEFILE'),1);
expect('.NOSHIFT','');
expect('echo(yes)','[YES]\n');
expect('.SHIFT','');
expect('$MON',/ MSECS .* PTS/);
expect('$MON','');
input('SPIN',['%BEGIN','%INTEGER I','%CYCLE I=1,1,1000000','%REPEAT','%ENDOFPROGRAM']);
expect('IMP(SPIN,LOOP)','Compiled LOOP\n');
expect('.CPULIMIT(,1)','');
expect('R(LOOP)','SIGNAL WT 132    TIME EXCEEDED\n');
expect('.CPULIMIT(,30)','');
const b=residentTerminal(site,stock,'GUEST2');
count++;
await b.line('GUEST2');
assert.match(await b.line('DEMO'),/PROCESS STARTED/);
assert.equal(site.readersOf('MANAGR.BASEFILE'),1);

b.director.saveSource('OTHER','%BEGIN\nWRITE(17,1)\nNEWLINE\n%ENDOFPROGRAM\n');
let overlap=false;
const frames=[];
for(const [i,d] of [director,b.director].entries()) d.process.trace=pc=>{
  if(pc===44*65536+16) {
    frames[i]=new DataView(site.cpu.memory.buffer).getUint32(timePage(pc>>>12))&4095;
    if(site.readersOf('#IMP918')===2) overlap=true;
  }
}
const reply=b.line('IMP(OTHER,OBJ)');
assert.equal(enter('IMP(HELLO,OBJ)').message,'Compiled OBJ\n');
assert.match(await reply,/COMPILED SUCCESSFULLY/);
assert.ok(overlap && frames[0] && frames[0]===frames[1]);
job.trace=b.director.process.trace=undefined;
assert.equal(enter('R(OBJ)').message,' 55\n');
assert.equal((await b.line('R(OBJ)')).trim(),'17');
assert.match(await b.line('LOGOFF'),/PROCESS STOPPED/);
console.log('Concurrent private and standard logins shared IMP frame',frames[0]);
expect('#SETBASE(HELLO)','HELLO IS NOT AN OBJECT FILE\n');
expect('LINK','','LINK:');
expect('.END','','OBJECT:');
expect('EMPTY','Invalid LINK request\n');
expect('#BASE','BASE FILE RESET TO MANAGR.BASEFILE\n');
expect('#LISTSFI',/BASE FILE: MANAGR.BASEFILE\n/);
expect('R(OBJ)',' 55\n');
assert.equal(site.readersOf('BASEFILE'),1);
assert.ok(base.equals(site.basefile.segments[0].subarray(0,base.length)));
assert.equal(site.basefile.writes,0);
expect('.PROMPT(Next:)','','Next:');
expect('QUIT','','');
const reset=Array.from({length:7},(_,i)=>director.systemName(i+1));
assert.equal(reset[0],'MANAGR.BASEFILE');
assert.equal(reset[4],'MANAGR.BASELIB');
site.retainCatalogue(job,'GUEST1');
site.endTerminal(job);
const standard=residentTerminal(site,stock,'GUEST1',[['#SFI',JSON.stringify(reset)]]);
await standard.line('GUEST1');
assert.match(await standard.line('DEMO'),/PROCESS STARTED/);
assert.match(await standard.line('#LISTSFI'),/BASE FILE: MANAGR.BASEFILE/);
assert.equal((await standard.line('R(OBJ)')).trim(),'55');
console.log('Private login at X200010, R0, SFI selection, reset and standard login passed.');
console.log('Resident BCIS, guest compilation, listing, R, syntax, continuation, guest LOAD, divide recovery and QUIT passed.');

// Repeat the build in BCIS with no host-injected modules or link records.
const second=await bootStudent(JSON.parse(JSON.stringify(image)));
const cmd=(line,message,prompt=second.first.prompt)=>{
  const r=second.enter(line);
  assert.equal(r.message,message,line);
  assert.equal(r.prompt,prompt,line);
};
cmd('.CPULIMIT(5,0)','');
cmd('IMP(BCIS,BCIO)','Compiled BCIO\n');
cmd('IMP(PACK,PACKO)','Compiled PACKO\n');
cmd('LINK(RELINK)','Linked NEXTBASE\n');
cmd('#SETBASE(NEXTBASE)','BASEFILE SET TO NEXTBASE\n');
cmd('QUIT','','');
const saved=name=>Buffer.from(second.director.read(name,true).slice(1),'base64').subarray(8);
assert.deepEqual(saved('NEXTBASE'),base);
assert.ok(!second.director.files().includes('NEXTBOOT'));
const third=await nextLogin(second);
assert.equal(third.site,second.site);
assert.notEqual(third.director.process,second.director.process);
assert.match(third.enter('#LISTSFI').message,/BASE FILE: NEXTBASE/);
assert.equal(third.enter('IMP(HELLO,OBJ)').message,'Compiled OBJ\n');
assert.equal(third.enter('R(OBJ)').message,' 55\n');
console.log('Guest BCIS and PACK rebuild matched BASEFILE byte for byte. NEXTBASE compiled and ran HELLO.');
