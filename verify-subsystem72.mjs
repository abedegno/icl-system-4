// Only this trial uses the October 1972 library model. The native
// compiler and MINPERM are later equipment used to exercise the rules.
import {compileArchive,run918} from './docs/imp-self.js';
import {origin,gla,base,frame,linkObject} from './docs/imp-object.js';
import {assemble} from './docs/usercode.js';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const compile=bytes=>compileArchive(Buffer.from(bytes),0x810000);
const module=compile(readFileSync('archive/subsystem72/library.imp'));
// Stop at the first instruction with the standard standalone IOCP installed.
// Each subsequent step is driven by the trial, including pauses for PROMPT.
const loadable=m=>({...m,links:m.links.filter(l=>l.kind!==11)});
const {cpu}=run918(loadable(module)).next().value;
const v=new DataView(cpu.memory.buffer);
const entry=origin+module.links.find(l=>l.kind===11&&l.name==='LIB72').offset;
const call=12000;
function request(op,lib=1,key='',arg=0,expected=0){
 assert.ok(key.length<=15 && lib>=1 && lib<=15);
 v.setUint32(call,op);
 v.setUint32(call+4,lib);
 cpu.memory.set([key.length,...Buffer.from(key)],call+8);
 v.setUint32(call+28,arg);
 invoke(entry,gla);
 assert.equal(v.getUint32(call+24),expected,key);
 const text=p=>Buffer.from(cpu.memory.subarray(p+1,p+1+cpu.memory[p])).toString();
 return [text(call+48),text(call+32)].filter(Boolean).join('/');
}
function invoke(at,data,read){
 cpu.pc=cpu.regs[10]=cpu.regs[14]=at;
 cpu.regs[11]=frame;
 cpu.regs[12]=base;
 cpu.regs[13]=data;
 cpu.regs[15]=40;
 const limit=cpu.steps+2000000;
 while(cpu.pc!==40 && cpu.steps<limit){
  if(cpu.pc===base+1900)read();
  assert.notEqual(cpu.pc,base+1500);
  cpu.step();
 }
 assert.equal(cpu.pc,40);
}
const find=(key,lib=1)=>request(3,lib,key);
function build(lib,id,source,expected=0){
 request(1,lib,id);
 const object=compile(source);
 cpu.memory.set(Buffer.from(object.main,"latin1"),call+64);
 cpu.memory.set(object.linkRecords,400000);
 request(2,lib,id,object.links.length,expected);
 return object;
}
const routines=(...names)=>names.map(n=>'%EXTERNALROUTINE '+n+'\n%END\n').join('')+'%ENDOFFILE\n';
request(0);
build(2,'CMDS',routines('FLIST','IMP','LIBINFO','ENTRIES'));
build(3,'MATH',routines('SIN'));
build(4,'GUIDE',routines('HELP'));
assert.equal(find('FLIST'),'MANAGR.BASELIB/CMDS');
assert.equal(find('SIN'),'MANAGR.SYSLIB/MATH');
assert.equal(find('HELP'),'MANAGR.HELPLIB/GUIDE');
build(1,'TEST','%BEGIN\n%ENDOFPROGRAM\n');
assert.equal(find('TEST'),'SS#LIB/TEST');
assert.equal(find('S#GO'),'');
build(1,'TEST',routines('FLIST','EXTRA'));
assert.equal(find('FLIST'),'SS#LIB/TEST');
assert.equal(find('TEST'),'');
build(1,'OTHER',routines('FIRST','EXTRA'),1);
assert.equal(find('FIRST'),'');
assert.equal(find('EXTRA'),'SS#LIB/TEST');
assert.throws(()=>build(1,'TEST','%BEGIN\nBAD = 3\n%ENDOFPROGRAM\n'),e=>/FAULT/.test(e.log));
assert.equal(find('EXTRA'),'');
assert.equal(find('FLIST'),'MANAGR.BASELIB/CMDS');
// The illustrated search order on printed page 19.
const names=['LIB1','LIB11','LIB111','LIB12'];
for(const [i,name] of names.entries()){
 request(4,5+i,name);
 build(5+i,'CHECK',routines('WHICH'));
}
for(const [parent,child] of [[5,6],[5,8],[6,7]])request(5,parent,'',child);
for(const [i,name] of names.entries()){
 assert.equal(find('WHICH',5),name+'/CHECK');
 request(1,5+i,'CHECK');
}
assert.equal(find('WHICH',5),'');
request(5,7,'',5);
request(3,5,'WHICH',0,1);
console.log('1972 default tree, depth-first lookup, main and routine entries, duplicate rollback and failed replacement passed.');

// Printed pp. 20 and 29. TEST1 and PAL11 occur in LIBINFO. Their
// contents are unspecified, so use the two examples and a main program.
const file='TEST1';
const examples=build(1,file,readFileSync('archive/subsystem72/examples.imp'));
build(1,'PAL11','%BEGIN\n%ENDOFPROGRAM\n');
const shell=compile(readFileSync('archive/subsystem72/console.imp'));
const modules=[[module,origin,gla],[shell,2100000,27000],[examples,2200000,29000]];
const exports=new Map();
for(const [m,code,data] of modules)
 for(const l of m.links)if(l.kind===11)exports.set(l.name,[code+l.offset,data]);
// IMP compiled with the archive options also issues IOCP(7,string).
// Copy that counted string to the same bounded output as the IOCP(5) path.
cpu.memory.set(assemble(` LA 2,7
 CR 0,2
 BC 7,1850(12)
 ST 15,60(11)
 L 2,3400
 SR 3,3
 IC 3,0(1)
 LTR 3,3
 BC 8,2256(12)
 LA 1,1(1)
 C 2,3404
 BC 10,1500(12)
 MVC 0(1,2),0(1)
 LA 2,1(2)
 BCT 3,2230(12)
 ST 2,3400
 LM 7,15,28(11)
 BCR 15,15`).bytes,base+2200);
const services=new Map([['S#IOCP',2200]]);
for(const l of module.links)if(l.name==='S#IOCP')v.setUint32(gla+l.offset+8,base+2200);
for(const [name,[code]] of exports)services.set(name,code-base);
for(const [m,code,data] of modules.slice(1)){
 linkObject(cpu,loadable(m),services,frame,code,data);
 for(const l of m.links)if(l.kind===12 && exports.has(l.name))
  v.setUint32(data+l.offset+4,exports.get(l.name)[1]);
}
const put=(at,s)=>cpu.memory.set([s.length,...Buffer.from(s)],at);
const get=at=>Buffer.from(cpu.memory.subarray(at+1,at+1+cpu.memory[at])).toString();
put(call+96,'ERCC03');
put(call+112,file);
function command(line,expected,status=0,reply){
 assert.ok(line.length>0 && line.length<=63);
 put(12128,line);
 put(12300,'');
 const start=v.getUint32(3400);
 const output=()=>Buffer.from(cpu.memory.subarray(start,v.getUint32(3400))).toString();
 let echo='';
 invoke(...exports.get('COMMAND'),()=>{
  assert.ok(reply && !echo);
  const prompt=get(12300);
  assert.equal(prompt,'Y OR N:');
  assert.equal(output(),expected);
  echo=prompt+reply+'\n';
  cpu.memory.set(Buffer.from(reply+'\n'),v.getUint32(3412));
 });
 assert.equal(v.getUint32(call+24),status,line);
 assert.equal(output(),expected,line);
 assert.equal(Boolean(echo),Boolean(reply));
 if(status===0)process.stdout.write('COMMAND:'+line+'\n'+output()+echo);
}
command('LIBINFO (SS#LIB)','FILES :\nERCC03.TEST1\nERCC03.PAL11\nLIBRARIES :\nMANAGR.BASELIB\n');
command('LIBINFO(MANAGR.BASELIB)','FILES :\nMANAGR.CMDS\nLIBRARIES :\nMANAGR.SYSLIB\nMANAGR.HELPLIB\n');
command('ENTRIES(SS#LIB,TEST1)','MYDESTRO\nDISPATCH\n');
command('ENTRIES(SS#LIB, ERCC03.PAL11)','PAL11\n');
command('ENTRIES(MANAGR.BASELIB,MANAGR.CMDS)','FLIST\nIMP\nLIBINFO\nENTRIES\n');
command('ENTRIES(SS#LIB,PALX"11)','PAL11\n');
command('ENTRIES(SS#LIB,MANAGR.TEST1)','',1);
command('ENTRIES(SS#LIB,MISSING)','',1);
command('LIBINFO(UNKNOWN)','',1);
command('MYDESTROY(TOM,ALEC,DICK)','DO YOU REALLY WANT TO DESTROY THESE FILES?\n',0,'NO');
assert.equal(v.getUint32(12320),0);
command('DISPATCH',['FILE1','FILE1','FILE2','FILE3'].map(f=>f+' DOES NOT EXIST\n').join(''));
assert.equal(v.getUint32(12324),4);
assert.deepEqual([0,1,2,3].map(i=>get(12400+i*64)),['FILE1,.LP','FILE1,.CP','FILE2,.PP','FILE3,.TT']);
request(1,1,file);
command('DISPATCH','',1);
command('LIBINFO(SS#LIB)','FILES :\nERCC03.PAL11\nLIBRARIES :\nMANAGR.BASELIB\n');
