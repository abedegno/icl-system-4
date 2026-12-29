// Exercise the intact external entries, with test doubles only at the
// missing system interfaces. See imp11.mjs for the same linkage convention.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compile918,start} from './docs/imp-self.js';
import {linkObject,gla,origin,base} from './docs/imp-object.js';
import {installResolution} from './docs/imp-resolution.js';
import {assemble} from './docs/usercode.js';
import {build77} from './ios77.mjs';
const read=file=>readFileSync(file,'latin1');
const fixture=id=>({...compile918(read('examples/ecsc03/'+id+'.imp')),id});
const modules=[fixture('test'),...build77(process.argv[2]),fixture('probe')];
let pc=origin,g=gla;
const defs=new Map(),stack=131072;
for(const o of modules) {
  Object.assign(o,{pc,g});
  for(const {kind,name,offset,extra} of o.links) if(kind===11 || kind===14) {
    assert.ok(!defs.has(name),name);
    defs.set(name,{kind,pc,g,at:(kind===11?pc:g)+offset,extra});
  }
  const [body,data,,shared,local]=o.sections;
  pc+=body.length+shared.length;
  g+=data.length+local.length;
}
assert.ok(pc<3000000 && g<stack);
const local=o=>({...o,links:o.links.filter(l=>l.kind>=16||['I#PERM','S#IOCP'].includes(l.name))});
const {cpu,v}=start(local(modules[0]),8388608,new Map(),stack);
for(const o of modules.slice(1)) linkObject(cpu,local(o),new Map(),stack,o.pc,o.g);
const streams=assemble(read('examples/imp11/streams.uc'));
cpu.memory.set(streams.bytes,3500000);
const missing=new Map();
for(const o of modules) for(const {kind,offset,name,extra} of o.links) {
  if(name==='S#IOCP') {
    v.setUint32(o.g+offset,3500000);
    v.setUint32(o.g+offset+8,3500000+streams.symbols.get('IOCP'));
    continue;
  }
  // NRES1 uses the PERM GLA for its 256-byte translate table.
  // Aliasing this with a module GLA can overwrite its own linkage.
  if(name==='I#PERM') {
    v.setUint32(o.g+offset+4,950000);
    continue;
  }
  if(kind!==12 && kind!==15) continue;
  const pos=o.g+offset, d=defs.get(name);
  if(kind===15) {
    assert.equal(d?.kind,14,name);
    assert.equal(d.extra,extra,name);
    v.setUint32(pos,d.at+v.getInt32(pos));
  } else {
    if(d) assert.equal(d.kind,11,name);
    const addr=d?.at ?? 4000000+2*missing.size;
    if(!d) missing.set(addr,name);
    v.setUint32(pos,d?.pc ?? base);
    v.setUint32(pos+4,d?.g ?? gla);
    v.setUint32(pos+8,addr);
  }
}
installResolution(cpu.memory.subarray(base,base+4096),read('docs/asss.txt'),read('docs/minperms.txt'));
const str=p=>Buffer.from(cpu.memory.subarray(p+1,p+1+cpu.memory[p])).toString('latin1');
const visited=new Set(), entries=new Map([...defs].map(([name,d])=>[d.at,name]));
while(!cpu.done) {
  if(cpu.steps>500000 || missing.has(cpu.pc)) throw Error('Unexpected call '+missing.get(cpu.pc)+' at '+cpu.pc+' after '+[...visited]);
  if(entries.has(cpu.pc)) visited.add(entries.get(cpu.pc));
  cpu.step();
}
assert.equal(v.getUint32(5300000),1);
for(const name of ['PERMS','PERMIT','HTOI','PERMISSI','PAD','RESTRICT','NEWNAME','DISCONNE','OFFERFIL','ACCEPTFI','CNNCT','TTY'])
  assert.ok(visited.has(name),name);
const labels=['NO MODE','W','R','R W','SW','SW W','SW R','SW R W',
  'SR','SR W','SR R','SR R W','SR SW','SR SW W','SR SW R','ALL'];
labels.forEach((label,i)=>assert.equal(str(5200000+16*i),label+' '));
const output=Buffer.from(cpu.memory.subarray(6000000,v.getUint32(3400))).toString('latin1');
assert.match(output,/LIST +SELF +ALL +PUBLIC +SR +\n GUEST2 +SR /);
assert.match(output,/LIST +OTHER +HAS NO SPECIAL ACCESS/);
assert.equal(output.split('CODE  200000 100 65536 6 1').length-1,2);
console.log(output.trim());
const op=['','PERMIT','CLEARUSE','DISCONNECT','RENAME','NEWGEN','OFFER','ACCEPT','FHP','CONNECT'];
const expected=[
  ['PERMIT','CODE','GUEST1',15],['PERMIT','CODE','',8],
  ['PERMIT','OBJ','GUEST2',8],['PERMIT','OBJ','GUEST2',0],['PERMIT','OBJ','GUEST2',32],
  ['PERMIT','LIST','',0],['PERMIT','LIST','GUEST1',15],['PERMIT','LIST','GUEST2',32],
  ['CLEARUSE','A','',0],['RENAME','A','ABSENT',0],
  ['CLEARUSE','B','',0],['CLEARUSE','EXISTS','',0],['DISCONNECT','EXISTS','',0],
  ['NEWGEN','B','EXISTS',0],['CLEARUSE','OBJ','',0],['DISCONNECT','OBJ','',0],
  ['OFFER','OBJ','GUEST2',0],['ACCEPT','GUEST2.OBJ','NEW',0],['FHP','NEW','',1],
  ['CONNECT','CODE','',6],['CONNECT','CODE','',0],
];
assert.equal(v.getUint32(4999996),expected.length);
for(const [i,call] of expected.entries()) {
  const p=5000000+40*i;
  assert.deepEqual([op[v.getUint32(p)],str(p+4),str(p+20),v.getUint32(p+36)],call);
}
console.log('All 16 permission displays and',expected.length,'recorded service calls passed.');
