// After npm run build. The host supplies connected files and a resident PERM.
import {assemble} from './docs/usercode.js';
import {installResolution} from './docs/imp-resolution.js';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compileArchive,start} from './docs/imp-self.js';
import {base,origin,gla,frame} from './docs/imp-object.js';

const compile = s=>compileArchive(Buffer.from(s+'\n'),0x810000);
const loader=compileArchive(readFileSync('src/load475.imp'),0x810000);
const entry=name=>origin+loader.links.find(l=>l.kind===11 && l.name===name).offset;
const {cpu,v}=start({...loader,links:loader.links.filter(l=>l.kind!==11)},8388608);
const put=(a,n)=>v.setUint32(a,n);
const get=a=>v.getUint32(a);
const str=(a,s)=>cpu.memory.set([s.length,...Buffer.from(s)],a);
const nameAt=a=>Buffer.from(cpu.memory.subarray(a+1,a+1+cpu.memory[a])).toString();
const root=16000,com=16128,floor=262144;
put(root,17000);
put(com+12,18000);
put(18004,base);
put(18008,30000);
put(18012,base);
str(18020,'I#PERM');
let cell=19000,here=4000000;
function mount(name,o,index=17000) {
  const h=cell;
  cell+=32;
  put(h,get(index));
  put(index,h);
  str(h+12,name);
  put(h+4,here);
  for(const n of [...o.sections.map(s=>s.length),o.links.length]) {
    put(here,n);
    here+=4;
  }
  for(const bytes of [...o.sections,o.linkRecords]) {
    cpu.memory.set(bytes,here);
    here+=bytes.length;
  }
  put(h+8,here);
  return h;
}
function call(pc,gp=gla,r0=0,code=pc) {
  cpu.pc=cpu.regs[14]=pc;
  cpu.regs[0]=r0;
  cpu.regs[10]=code;
  cpu.regs[11]=frame;
  cpu.regs[12]=base;
  cpu.regs[13]=gp;
  cpu.regs[15]=40;
  const limit=cpu.steps+1000000;
  while(cpu.pc!==40 && cpu.steps<limit) cpu.step();
  assert.equal(cpu.pc,40);
}
function load(name,type='E',flag=0) {
  str(frame+64,name);
  const a=22000;
  [type.charCodeAt(0),a,a+16,a+20,a+24].forEach((n,i)=>put(frame+80+i*4,n));
  for(let i=0;i<=24;i+=4) put(a+i,0xdeadbeef);
  call(entry('S#LOAD'));
  assert.equal(get(a+24),flag,name);
  if(flag || type==='D') assert.equal(get(a+4),0xdeadbeef);
  assert.equal(get(a+12),0xdeadbeef);
  return {pc:get(a),gp:get(a+4),ep:get(a+8),level:get(a+16),unsat:get(a+20)};
}
function unload(level) {
  put(frame+64,level);
  call(entry('S#UNLOAD'),gla,level);
}
const simple=compile(`%EXTERNALROUTINE BUMP
%EXTERNALINTEGER VALUE=41
VALUE=VALUE+1
%END
%ENDOFFILE`);
mount('SIMPLE',simple);
const bump=load('BUMP');
assert.equal(bump.level,floor);
const value=load('VALUE','D');
assert.equal(get(value.pc),41);
call(bump.ep,bump.gp,0,bump.pc);
assert.equal(get(value.pc),42);
unload(bump.level);
assert.equal(get(com+12),18000);
assert.equal(get(com+20),0);
console.log('BUMP OK');

const gate=assemble(readFileSync('src/load475.uc','utf8'));
cpu.memory.set(gate.bytes,24000);
put(24000+gate.symbols.get('BINDER'),entry('S#BIND'));
// R4-R14 image, as saved in SINT's DLENV. The gate uses R13 and R14.
const env=23900;
put(env+4*(13-4),gla);
put(env+4*(14-4),24000);
put(root+4,env);
put(root+8,24000+gate.symbols.get('MISSING'));
put(root+12,24000);
const dyn=compile(`%EXTERNALROUTINE TRY
%DYNAMICROUTINESPEC ADD(%INTEGER N)
ADD(7)
%END
%ENDOFFILE`);
const add=compile(`%EXTERNALROUTINE ADD(%INTEGER N)
%EXTERNALINTEGER SUM=0
SUM=SUM+N
%END
%ENDOFFILE`);
mount('TRYOBJ',dyn);
mount('ADDOBJ',add);
const d=load('TRY');
const slot=d.gp+dyn.links.find(l=>l.kind===13).offset;
assert.equal(get(slot),slot);
assert.equal(get(slot+4),env);
assert.equal(get(get(com+32)+4),slot);
assert.equal(get(com+20),0);
const before=load('TRY').level;
call(d.ep,d.gp,0,d.pc);
assert.notEqual(get(slot),slot);
const sum=load('SUM','D');
assert.equal(get(sum.pc),7);
call(d.ep,d.gp,0,d.pc);
assert.equal(get(sum.pc),14);
unload(before);
assert.equal(get(slot),slot);
assert.equal(get(com+20),0);
call(d.ep,d.gp,0,d.pc);
assert.equal(get(load('SUM','D').pc),7);
unload(0);
console.log('Dynamic OK');

function resident(n,pc,gp,ep) {
  const node=cell;
  cell+=32;
  put(node,get(com+12));
  put(com+12,node);
  put(node+4,pc);
  put(node+8,gp);
  put(node+12,ep);
  str(node+20,n);
}
for(const n of ['S#LOAD','S#UNLOAD']) resident(n,origin,gla,entry(n));
cpu.memory.set(assemble(` ST 15,60(11)
 LR 1,0
 SLL 1,2
 AR 1,13
 LM 9,15,36(11)
 BCR 15,15`).bytes,23800);
resident('S#COMREG',23800,com,23800);
function extract(file,start,end) {
  const lines=readFileSync(file,'latin1').split('\n');
  return lines.slice(start-1,end).join('\n');
}
installResolution(cpu.memory.subarray(base,base+4096),readFileSync("docs/asss.txt","latin1"),readFileSync("docs/minperms.txt","latin1"));
const rSource=extract('archive/ecsc98-1980/io.imp',812,838);
const cmd=compile(`%TRUSTEDPROGRAM
%SYSTEMINTEGERMAPSPEC COMREG(%INTEGER I)
%ROUTINE MESSAGE(%STRING(255) S,%STRING(8) MON)
 *PUT_0
%END
%STRINGFN FAULTMESSAGE(%INTEGER FLAG)
 %RESULT=""
%END
%ROUTINE STREAMS(%STRING(255) S)
%END
%ROUTINE SELECT INPUT(%INTEGER I)
%END
%ROUTINE SELECT OUTPUT(%INTEGER I)
%END
%ROUTINE CLOSE
%END
${rSource}
%ENDOFFILE`);
mount('COMMAND',cmd);
const main=compile(`%BEGIN
%EXTERNALROUTINESPEC BUMP
%EXTRINSICINTEGER VALUE
BUMP
INTEGER(23000)=VALUE
%ENDOFPROGRAM`);
mount('TEST',main);
const r=load('R');
assert.equal(r.unsat,0);
const saved=load('R').level;
put(com+144,1234);
// Local P6 returns through the main frame saved by R in COMREG(36).
cpu.memory.set(assemble(` L 1,2016(12)\n L 1,0(1)\n LM 4,15,16(1)\n BCR 15,15`).bytes,base+2000);
put(base+24,0x47f0c7d0);
put(base+2016,com+144);
str(frame+64,'TEST');
call(r.ep,r.gp,0,r.pc);
assert.equal(get(23000),42);
assert.equal(get(com+144),1234);
assert.equal(load('R').level,saved);
assert.equal(get(com+20),0);
unload(0);
console.log('R OK');

const rr=compile(`%TRUSTEDPROGRAM
%ROUTINE MESSAGE(%STRING(255) S,%STRING(8) MON)
 *PUT_0
%END
${extract('archive/ecsc98-1980/servb.imp',578,597)}
%EXTERNALROUTINE TESTRR
 RR("ECHO","EDINBURGH",INTEGER(23004))
%END
%ENDOFFILE`);
mount('RRCMD',rr);
mount('ECHOOBJ',compile(`%EXTERNALROUTINE ECHO(%STRING(255) ARG)
STRING(23008)=ARG
%END
%ENDOFFILE`));
const rc=load('TESTRR');
const prior=load('TESTRR').level;
put(23004,99);
call(rc.ep,rc.gp,0,rc.pc);
assert.equal(get(23004),0);
assert.equal(nameAt(23008),'EDINBURGH');
assert.equal(load('TESTRR').level,prior);
unload(0);
console.log('RR OK');

const dummy=compile(`%TRUSTEDPROGRAM
%SYSTEMINTEGERMAPSPEC COMREG(%INTEGER I)
%OWNINTEGER D LOAD ENV=12345,MISSING EP=24000
${extract('archive/impis.txt',8993,9006)}
%EXTERNALROUTINE DUMMY
 CREATE DUMMY REFS(COMREG(7))
%END
%ENDOFFILE`);
mount('DUMMYS',dummy);
const fixer=load('DUMMY');
const partial=compile(`%EXTERNALROUTINE OPTIONAL(%INTEGER I)
%EXTERNALROUTINESPEC NOWHERE
%EXTRINSICINTEGER CACHE
CACHE=33
NOWHERE %IF I#0
%END
%ENDOFFILE`);
mount('PARTIAL',partial);
const opt=load('OPTIONAL');
const missing=opt.gp+partial.links.find(l=>l.name==='NOWHERE').offset;
assert.ok(opt.unsat);
assert.equal(get(com+28),opt.unsat);
assert.equal(get(opt.unsat),0);
assert.equal(get(opt.unsat+4),missing);
assert.equal(nameAt(get(missing+12)),'NOWHERE');
assert.equal(nameAt(opt.unsat+20),'NOWHERE');
put(frame+64,0);
call(opt.ep,opt.gp,0,opt.pc);
assert.equal(get(load('CACHE','D').pc),33);
put(frame+64,1);
assert.throws(()=>call(opt.ep,opt.gp,1,opt.pc),/IDL reached/);
call(fixer.ep,fixer.gp,0,fixer.pc);
assert.equal(get(com+28),0);
assert.deepEqual([get(missing),get(missing+4),get(missing+8)],[missing,12345,24000]);
unload(opt.level);
assert.equal(get(com+28),0);
assert.equal(get(com+20),0);
unload(0);
console.log('CREATE DUMMY REFS OK');

// The head index appends two libraries. A child of the first should win
// even though the second is shallower. A and B import each other.
put(17004,17016);
put(17020,17032);
put(17024,17048);
mount('SECOND',compile(`%EXTERNALROUTINE OTHER
%EXTERNALINTEGER ANSWER=99
%END
%ENDOFFILE`),17048);
const mutual=compile(`%EXTERNALROUTINE OTHER
%EXTERNALROUTINESPEC INITIAL
%EXTERNALINTEGER ANSWER=40
ANSWER=ANSWER+2
INITIAL %IF ANSWER=0
%END
%ENDOFFILE`);
mount('FIRST',mutual,17032);
mount('USER',compile(`%EXTERNALROUTINE INITIAL
%EXTERNALROUTINESPEC OTHER
OTHER
%END
%ENDOFFILE`));
const initial=load('INITIAL');
assert.equal(initial.unsat,0);
call(initial.ep,initial.gp,0,initial.pc);
const answer=load('ANSWER','D');
assert.equal(get(answer.pc),42);
const outer=load('BUMP');
assert.equal(outer.level,answer.level);
unload(outer.level+1);
assert.equal(load('BUMP').gp,outer.gp);
unload(outer.level);
assert.equal(load('INITIAL').level,answer.level);
assert.equal(get(answer.pc),42);
load('VALUE','E',1);
load('BUMP','D',1);
load('ABSENT','F',1);
load('ABSENT','E',1);
load('ABSENT','X',1);
const bad=compile(`%EXTERNALROUTINE BAD
%EXTERNALINTEGER EXTRA=0
%EXTRINSICINTEGERARRAY ANSWER(1:4)
EXTRA=ANSWER(1)
%END
%ENDOFFILE`);
mount('BADOBJ',bad);
const heads=()=>Array.from({length:6},(_,i)=>get(com+12+i*4));
const old=heads();
load('BAD','E',1);
assert.deepEqual(heads(),old);
assert.equal(load('INITIAL').level,answer.level);
const nested=load('TRY');
call(nested.ep,nested.gp,0,nested.pc);
unload(initial.level);
assert.equal(load('BUMP').level,floor);
assert.equal(get(load('VALUE','D').pc),41);
unload(0);
assert.equal(get(com+32),0);
console.log('Recursive library search, mutual imports, rollback and nested UNLOAD OK');

// March SINT's wrapper ignores both trailing results before FLAG.
mount('MARCH',compile(`%TRUSTEDPROGRAM
${extract('archive/impi85/impis_sint.txt',1418,1423)}
%EXTERNALROUTINE MARCH
 LOAD EXTERNAL("BUMP",'E',23100,INTEGER(23112))
 LOAD EXTERNAL("VALUE",'D',23116,INTEGER(23120))
%END
%ENDOFFILE`));
const march=load('MARCH');
call(march.ep,march.gp,0,march.pc);
assert.equal(get(23112),0);
assert.equal(get(23120),0);
call(get(23108),get(23104),0,get(23100));
assert.equal(get(get(23116)),42);
unload(0);
console.log('March SINT LOAD EXTERNAL OK');

// A failed first call must leave the deferred descriptor intact.
const deferred=compile(`%EXTERNALROUTINE DEFER
%DYNAMICROUTINESPEC UNKNOWN
UNKNOWN
%END
%ENDOFFILE`);
mount('DEFEROBJ',deferred);
const pending=load('DEFER');
const site=pending.gp+deferred.links.find(l=>l.kind===13).offset;
assert.equal(pending.unsat,0);
const descriptor=cpu.memory.slice(site,site+16);
assert.throws(()=>call(pending.ep,pending.gp,0,pending.pc),/Unsupported RR opcode/);
assert.deepEqual(cpu.memory.slice(site,site+16),descriptor);
unload(0);

// Break the last linkage record after the export has been installed.
const malformed=mount('BROKEN',simple);
const firstLink=get(malformed+8)-simple.links.length*24;
put(get(malformed+8)-24,99);
const baseline=heads();
load('BROKEN','F',1);
assert.deepEqual(heads(),baseline);
put(firstLink+8,0x7fffffff);
load('BROKEN','F',1);
assert.deepEqual(heads(),baseline);
console.log('Deferred failure and invalid linkage records OK');
