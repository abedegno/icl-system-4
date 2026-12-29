// Exercise the same Usercode as the private login against original GLAPs.
// This harness supplies only the external symbol dictionary and placement.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Machine} from './docs/machine.js';
import {assemble,emasOperations} from './docs/usercode.js';

const read=name=>readFileSync(name,'latin1');
const ops=emasOperations(read('docs/asss.txt'));
const file=0x10000, symbols=0x3000, limit=0x38000;
const body=assemble(`HERE EQU *
 USING HERE,10
TABLE DC F'0'
SYMBOLS DC F'${symbols}'
LIMIT DC F'0'
 DC F'${limit}'
BADFILE IDL 0,0
NEXT IDL 0,0
`+read('archive/toal78/links.uc'));
const machine=new Machine({bytes:body.bytes,codeEnd:0x3ffff},0x260000);
const mem=Buffer.from(machine.memory.buffer), reg=machine.regs;
const pos=label=>body.symbols.get(label);
const word=p=>mem.readUInt32BE(p);
function run(from,to) {
  machine.pc=from;
  for(let n=0;n<20000;n++) {
    if(machine.pc===to) return;
    if(machine.pc===pos('BADFILE')) throw Error('Link rejected');
    machine.step();
  }
  throw Error('Linker stalled');
}
function load(data,gla) {
  mem.set(data,file);
  reg[3]=file;
  reg[5]=file+word(file+12);
  reg[9]=gla;
  reg[10]=0;
  run(pos('LINKS'),pos('NEXT'));
  assert.ok(mem.subarray(file,file+data.length).equals(data));
}
function define(name,i) {
  const p=symbols+i*28;
  mem[p]=name.length;
  mem.write(name,p+1,'ascii');
  for(let j=0;j<3;j++) mem.writeUInt32BE(0x5000+0x100*i+4*j,p+12+j*4);
  return mem.subarray(p+12,p+24);
}
let previous=0;
for(const [name,imports,gla] of [
  ['minperms',['S#IOCP'],0x20000],['intperms',['S#I8IOCP','S#I8DIAG'],0x21000]
]) {
  const data=Buffer.from(assemble(read('docs/'+name+'.txt'),ops).bytes);
  const l=data.readUInt32BE(12);
  mem.fill(0,symbols,symbols+256);
  const expected=imports.map(define);
  load(data,gla);
  let node=data.readUInt32BE(l+8);
  for(const descriptor of expected) {
    assert.ok(node);
    const at=gla+node;
    assert.ok(mem.subarray(at+4,at+16).equals(descriptor));
    assert.equal(word(at+16),at);
    node=word(at);
  }
  assert.equal(node,0);
  const top=gla+word(file+l+24);
  assert.equal(word(top),previous);
  assert.equal(word(top+4),limit);
  previous=top;
}
// Controlled fixture for lists absent from those two listings.
const fixture=Buffer.alloc(256);
const put=(at,x)=>fixture.writeUInt32BE(x,at);
const id=(at,s)=>{put(at+16,0x80000000);fixture[at+20]=s.length;fixture.write(s,at+21,'ascii');};
const g=32,l=160,a=0x22000;
[256,16,g,l].forEach((x,i)=>put(i*4,x));
put(l,6);
put(l+12,32); id(g+32,'LATER');
put(l+16,32); id(l+32,'DATA'); put(l+36,16); put(l+40,8);
put(l+20,64); id(g+64,'DATA'); put(g+72,8);
put(g+64,0xffffffff); // non-positive link terminates the list
const dest=define('LATER',0);
load(fixture,a);
assert.equal(word(a+68),a+16);
assert.equal(word(a+36),a+32);
assert.equal(word(a+44),pos('FIRSTREF'));
reg[12]=word(a+36); reg[13]=word(a+40); reg[14]=word(a+44);
reg[15]=0x8172;
run(reg[14],dest.readUInt32BE(8));
assert.equal(reg[15],0x8172);
assert.ok(mem.subarray(a+36,a+48).equals(dest));
// An unknown native reference enters the same gate as a dynamic
// IMP call. This test stops at FIRST before running the catalogue load.
mem.fill(0,symbols,symbols+256);
mem.writeUInt32BE(2457632,2457604);
mem.writeUInt32BE(0x6820,2457612);
load(fixture,a);
assert.equal(word(a+48),a+32);
reg[12]=word(a+36); reg[13]=word(a+40); reg[14]=word(a+44);
reg[15]=0x8172;
run(word(a+44),0x6820);
assert.deepEqual([reg[12],reg[13],reg[15]],[a+36,2457632,0x8172]);
put(g+72,9);
assert.throws(()=>load(fixture,a),/Link rejected/);
console.log('Original MINPERMS and INTPERMS imports and stack chain, plus deferred and data fixtures passed.');
