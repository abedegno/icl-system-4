// Only this trial uses the October 1972 library model. The native
// compiler and MINPERM are later equipment used to exercise the rules.
import {compileArchive,start} from './docs/imp-self.js';
import {origin,gla,base,frame} from './docs/imp-object.js';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const compile=bytes=>compileArchive(Buffer.from(bytes),0x810000);
const module=compile(readFileSync('archive/subsystem72/library.imp'));
const {cpu,v}=start({...module,links:module.links.filter(l=>l.kind!==11)},8388608);
const entry=origin+module.links.find(l=>l.kind===11&&l.name==='LIB72').offset;
const call=12000;
function request(op,lib=1,key='',arg=0,expected=0){
 assert.ok(key.length<=15 && lib>=1 && lib<=15);
 v.setUint32(call,op);
 v.setUint32(call+4,lib);
 cpu.memory.set([key.length,...Buffer.from(key)],call+8);
 v.setUint32(call+28,arg);
 cpu.pc=cpu.regs[10]=cpu.regs[14]=entry;
 cpu.regs[11]=frame;
 cpu.regs[12]=base;
 cpu.regs[13]=gla;
 cpu.regs[15]=40;
 const limit=cpu.steps+2000000;
 while(cpu.pc!==40 && cpu.steps<limit)cpu.step();
 assert.equal(cpu.pc,40);
 assert.equal(v.getUint32(call+24),expected,key);
 const text=p=>Buffer.from(cpu.memory.subarray(p+1,p+1+cpu.memory[p])).toString();
 return [text(call+48),text(call+32)].filter(Boolean).join('/');
}
const find=(key,lib=1)=>request(3,lib,key);
function build(lib,id,source,expected=0){
 request(1,lib,id);
 const object=compile(source);
 cpu.memory.set(Buffer.from(object.main,"latin1"),call+64);
 cpu.memory.set(object.linkRecords,400000);
 request(2,lib,id,object.links.length,expected);
}
const routines=(...names)=>names.map(n=>'%EXTERNALROUTINE '+n+'\n%END\n').join('')+'%ENDOFFILE\n';
request(0);
build(2,'CMDS',routines('FLIST','IMP'));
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
