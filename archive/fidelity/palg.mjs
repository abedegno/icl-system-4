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
function convert(cards){
 const {cpu,v}=start(program,6010000,services);
 linkObject(cpu,{...lib,links:lib.links.filter(x=>x.kind!==11)},new Map(),frame,at,globals);
 for(const l of program.links)if(entries.has(l.name))v.setUint32(gla+l.offset+4,globals);
 installResolution(cpu.memory.subarray(base,base+4096),readFileSync('docs/asss.txt','ascii'),readFileSync('docs/minperms.txt','ascii'));
 // NRES1 needs its own 256-byte scratch table via UPERMREF+8.
 const perm=program.links.find(l=>l.name==='I#PERM');
 assert.equal(perm.offset,92);
 v.setUint32(gla+perm.offset+4,17000);
 assert.ok(cards.length<=2500);
 for(const [i,line] of cards.entries()){
  assert.ok(line.length<=80);
  cpu.memory.set(Buffer.from(line.padEnd(80),'latin1'),5800000+80*i);
 }
 v.setUint32(16000,cards.length);
 v.setUint32(16004,0);
 let stream=0;
 const cursor=6000000;
 const output=new Map();
 function flush(){
  const end=v.getUint32(3400);
  assert.ok(cursor<=end&&end<=6004096);
  if(end>cursor)output.set(stream,(output.get(stream)??'')+Buffer.from(cpu.memory.subarray(cursor,end)).toString('latin1'));
  // Return the listing space to MINPERM once the bytes have been consumed.
  v.setUint32(3400,cursor);
 }
 while(!cpu.done&&cpu.steps<25000000){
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
  if(cpu.pc===base+152){
   flush();
   const n=v.getUint32(16004);
   return {fault:'P38',n,output,cpu};
  }
  try{cpu.step()}catch(error){
   if(error.message!=='Unmapped address')throw error;
   flush();
   return {fault:error.message,n:v.getUint32(16004),output,cpu};
  }
 }
 flush();
 assert.ok(cpu.done);
 assert.equal(v.getUint32(16004),cards.length);
 assert.match(output.get(2),/ALGOL60 TO IMP\(AA\) CONVERTER/);
 for(const line of cards)assert.ok(output.get(2).includes(line.padEnd(80)));
 return {output,cpu};
}
const card="'BEGIN' 'INTEGER' I; I:=2+3; WRITE(I,1); 'END';";
const {output,cpu,fault}=convert([card]);
assert.equal(fault,undefined);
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

// Keep the archived input separate from the two diagnostic variations.
const corpus=group('ERCC07.ALGOLBM');
if(process.argv.includes('--corpus'))audit(corpus);
const decks=corpus.filter(([name])=>/^algolbm_alg1[3458]\.txt$/.test(name));
assert.equal(decks.length,4);
for(const [name,bytes] of decks){
 const lines=bytes.toString('latin1').split('\n');
 const start=lines.indexOf('//ALGOL')+1, end=lines.indexOf('//RUN');
 assert.ok(start>0 && end>start);
 const cards=lines.slice(start,end);
 assert.equal(cards[10].trim(),'T:=CPUTIME;');
 const original=convert(cards);
 assert.equal(original.fault,'P38');
 assert.equal(original.n,11);
 assert.equal(original.output.get(25),'%BEGIN\n');
 console.log(name,'original, P38 at source card 11',cards[10].trim());

 const edited=cards.slice();
 edited[10]=" 'BEGIN' T:=CPUTIME; 'END';";
 const before=convert(edited);
 const after=convert([...edited,';']);
 assert.equal(before.fault,undefined);
 assert.equal(after.fault,undefined);
 const stream=after.output.get(25);
 assert.equal(stream,before.output.get(25)+'%END\n');
 assert.equal(stream.length,({13:2403,14:327,15:446,18:3776})[name.slice(-6,-4)]);
 if(!/alg1[45]\./.test(name)){
  assert.throws(()=>compileArchive(Buffer.from('%BEGIN\n'+Buffer.from(stream,'latin1').toString('ascii')+'%ENDOFPROGRAM\n'),0x810000),e=>{
   const faults=e.log.match(/CONTAINS +(\d+) FAULTS/);
   assert.ok(faults);
   console.log(name,'edited, stream 25',stream.length,'bytes, IMP faults',faults[1]);
   return true;
  });
  continue;
 }
 console.log(name,'edited, stream 25',stream.length,'bytes including final %END');
 process.stdout.write(Buffer.from(stream,'latin1').toString('ascii'));
 checkKernel(name,Buffer.from(stream,"latin1").toString("ascii"));
}

// Compare the emitted arithmetic with independent results. No timing stubs.
function checkKernel(name,source){
 const compile=s=>compileArchive(Buffer.from('%BEGIN\n'+s+'%ENDOFPROGRAM\n'),0x810000);
 assert.throws(()=>compile(source),e=>{
  const faults=e.log.split('\n').filter(l=>l.includes('FAULT 16'));
  assert.deepEqual(faults.map(l=>l.trim().split(/ +/).at(-1)),['CPUTIME','OUTPUT']);
  return /CONTAINS +2 FAULTS/.test(e.log);
 });
 // A separate declaration-only experiment using ALG00S intrinsics 26 and 43.
 // The different JALG01S declaration also requires a stream argument.
 const typed=compile('%SYSTEMREALFNSPEC CPUTIME\n%SYSTEMROUTINESPEC OUTPUT(%LONGREAL X)\n'+source);
 const imports=typed.links.filter(l=>l.kind===12).map(l=>l.name);
 assert.deepEqual(imports,['S#CPUTIM','S#OUTPUT','I#PERM']);
 console.log(name,'later declarations only:',typed.count,'statements, imports',imports.join(' '));
 const kernel=source.replace('   %ROUTINE CPUTIM(%REAL %NAME T)\n      T = CPUTIME\n   %END\n','')
  .replace(/^   (?:%REAL T|CPUTIM\(T\)|OUTPUT\(T\))\n/gm,'');
 const obj=compile(kernel);
 const {cpu,v}=start(obj,6010000);
 const partition=name.includes('14');
 const expected=[];
 function visit(m,n,depth){
  for(let z=1;z<=Math.min(m,n);z++){
   expected.push([depth,z]);
   if(z<n)visit(z,n-z,depth+1);
  }
 }
 let count=0,postStore=-1;
 if(partition){
  visit(30,30,1);
  // 9/18 emitted ST 1,100(2,9) immediately before the IF.
  const line=kernel.split('\n').findIndex(l=>l.includes('%IF Z'))+2;
  postStore=2000000+[...obj.addresses].find(([,n])=>n===line)[0];
  assert.deepEqual([...cpu.memory.slice(postStore-4,postStore)],[0x50,0x12,0x90,0x64]);
 }
 while(!cpu.done&&cpu.steps<16000000){
  cpu.step();
  if(cpu.pc===postStore){
   const [depth,z]=expected[count++];
   assert.equal(cpu.regs[2],4*depth);
   assert.equal(v.getInt32(cpu.regs[9]+100+4*depth),z);
  }
 }
 assert.ok(cpu.done);
 if(partition)assert.equal(count,expected.length);
 else{
  // Find the descending sequence in the stack left by the completed block.
  const sorted=Buffer.alloc(8000);
  for(let i=0;i<2000;i++)sorted.writeInt32BE(2000-i,4*i);
  const stack=Buffer.from(cpu.memory.buffer,frame,16384);
  assert.equal(stack.indexOf(sorted),136);
  count=2000;
 }
 console.log(name,'fault 16 CPUTIME and OUTPUT. Kernel only:',cpu.steps,'steps,',count,partition?'stores checked':'sorted elements checked');
}

// Emit a separate TSV on stderr so the short transcript remains comparable.
function audit(corpus){
 assert.equal(corpus.length,33);
 const totals={read:0,P38:0,'Unmapped address':0};
 console.error('member\tcards\tread\tstop\tstream25_bytes\tlongest_input\tIMP_faults_with_extra_semicolon');
 for(const [name,b] of corpus){
  const lines=b.toString('latin1').split('\n');
  const start=lines.indexOf('//ALGOL')+1;
  const end=lines.findIndex((l,i)=>i>=start&&l.startsWith('//'));
  assert.ok(start>0&&end>start);
  const cards=lines.slice(start,end);
  // INPUT discards spaces and keeps the semicolon itself. IN(0) is length.
  const units=cards.join('').replaceAll(' ','').split(';');
  const longest=Math.max(units.pop().length,...units.map(s=>s.length+1));
  const result=convert(cards);
  const reason=result.fault??'read';
  totals[reason]++;
  let faults='-';
  if(reason==='Unmapped address'){
   assert.match(name,/alg46\.txt$/);
   assert.equal(result.n,32);
   assert.equal(result.cpu.pc,2003228);
   assert.equal(longest,430);
   const abridged=cards.slice();
   const comment=abridged.splice(18,10," 'COMMENT';").join('').replaceAll(' ','');
   assert.ok(comment.startsWith("'COMMENT'")&&comment.endsWith(';')&&comment.length===430);
   const trial=convert(abridged);
   assert.equal(trial.fault,undefined);
   assert.equal(trial.output.get(25).length,2828);
  }
  if(reason==='read'){
   const extra=convert([...cards,';']);
   assert.equal(extra.fault,undefined);
   const source=Buffer.from(extra.output.get(25),'latin1').toString('ascii');
   assert.throws(()=>compileArchive(Buffer.from('%BEGIN\n'+source+'%ENDOFPROGRAM\n'),0x810000),e=>{
    faults=e.log.match(/CONTAINS +(\d+) FAULTS/)?.[1];
    return Number(faults)>0;
   });
  }
  console.error([name,cards.length,result.n??cards.length,reason,result.output.get(25).length,longest,faults].join('\t'));
 }
 assert.deepEqual(totals,{read:22,P38:9,'Unmapped address':2});
}
