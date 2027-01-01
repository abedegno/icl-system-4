import {installResolution} from '../../docs/imp-resolution.js';
import {compileArchive,start,run918} from '../../docs/imp-self.js';
import {base,gla,frame,linkObject} from '../../docs/imp-object.js';
import {group} from '../dcap/sources.mjs';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const program=compileArchive(group('ERCC07.PALGCONS')[0][1],0x810000);
assert.equal(program.count,429);
const lib=compileArchive(readFileSync(new URL('cards.imp',import.meta.url)),0x810000);
const at=2100000,globals=28000;
const entries=new Map(lib.links.filter(x=>x.kind===11).map(x=>[x.name,x.offset]));
const services=new Map([...entries].map(([name,n])=>[name,at+n-base]));
const {cpu,v}=start(program,6010000,services);
linkObject(cpu,{...lib,links:lib.links.filter(x=>x.kind!==11)},new Map(),frame,at,globals);
for(const l of program.links)if(entries.has(l.name))v.setUint32(gla+l.offset+4,globals);
installResolution(cpu.memory.subarray(base,base+4096),readFileSync('docs/asss.txt','ascii'),readFileSync('docs/minperms.txt','ascii'));
// NRES1 needs its own 256-byte scratch table via UPERMREF+8.
const perm=program.links.find(l=>l.name==='I#PERM');
assert.equal(perm.offset,92);
v.setUint32(gla+perm.offset+4,17000);
const card="'BEGIN' 'INTEGER' I; I:=2+3; WRITE(I,1); 'END';";
cpu.memory.set(Buffer.from(card.padEnd(80)),16004);
v.setUint32(16000,1);
let stream=0, cursor=6000000;
const output=new Map();
function flush(){
 const end=v.getUint32(3400);
 assert.ok(cursor<=end&&end<=6004096);
 if(end>cursor)output.set(stream,(output.get(stream)??'')+Buffer.from(cpu.memory.subarray(cursor,end)).toString('latin1'));
 cursor=end;
}
while(!cpu.done&&cpu.steps<200000){
 if(cpu.pc===base+1512){
  flush();
  const op=cpu.regs[0],n=cpu.regs[1]&0xffffff;
  if(op===3)cpu.regs[0]=5;
  else if(op!==5){
   if(op===8)assert.equal(n,1);
   else if(op===9)stream=n;
   else if(op===7){
    const text=cpu.memory.slice(n+1,n+1+cpu.memory[n]);
    output.set(stream,(output.get(stream)??'')+Buffer.from(text).toString('latin1'));
   }else throw Error('Unsupported IOCP '+op);
   const link=cpu.regs[15];
   for(let i=7;i<=14;i++)cpu.regs[i]=v.getInt32(cpu.regs[11]+i*4);
   cpu.pc=link&0xffffff;
   continue;
  }
 }
 if(cpu.pc===base+1500)throw Error('unsupported call');
 cpu.step();
}
flush();
assert.ok(cpu.done);
assert.equal(v.getUint32(16000),0);
assert.match(output.get(2),/ALGOL60 TO IMP\(AA\) CONVERTER/);
assert.ok(output.get(2).includes(card.padEnd(80)));
const raw=Buffer.from(output.get(25),'latin1');
const text=raw.toString('ascii');
assert.equal(text,'%BEGIN\n   %INTEGER I\n   I = 2+3\n   WRITE(I,1)\n%END\n');
assert.deepEqual([...raw].filter(b=>b>127),[160,189,160]);
console.log('PALGCONS',program.count,'statements',cpu.steps,'steps. Stream 25',raw.toString('hex'));
console.log(text);
// The converter emits a block. Supply an outer block and standalone terminator.
const block=compileArchive(Buffer.from('%BEGIN\n'+text+'%ENDOFPROGRAM\n'),0x810000);
const run=run918(block);
let r;
do{r=run.next()}while(!r.done);
assert.equal(r.value.output,' 5');
console.log('IMP 9/18 output',r.value.output);
