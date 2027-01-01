import {installResolution} from '../../docs/imp-resolution.js';
import {group,single} from '../dcap/sources.mjs';
import {compileArchive,start} from '../../docs/imp-self.js';
import {frame,base,gla,file,linkObject} from '../../docs/imp-object.js';
import {listingCall} from '../../docs/imp-debug.js';
import {assemble} from '../../docs/usercode.js';
import {createHash} from 'node:crypto';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const compiler=compileArchive(Buffer.from(single('ERCC07.JALG01S'),'latin1'),0x810000);
// Test services. CPUTIME only supplies nonzero intervals to the compiler's
// final division. Do not report those values as measurements. Record each
// transfer before the compiler reuses its buffers, including overlapping writes.
const lib=compileArchive(Buffer.from(`%SYSTEMLONGREALFN CPUTIME
 INTEGER(16000)=INTEGER(16000)+1
 %RESULT=INTEGER(16000)
%END
%SYSTEMROUTINE LPUT(%INTEGER A,B,C,D)
 %INTEGER I,J,N
 I=INTEGER(16004)
 %STOP %IF I>=16000
 N=0
 N=B %IF 1<=A<=5 %OR A=7
 N=BYTEINTEGER(D)+1 %IF 11<=A<=15
 %STOP %IF N>512 %OR N<0
 %IF N>0 %THEN %START
  %CYCLE J=0,1,N-1
   BYTEINTEGER(5000000+32*I+J)=BYTEINTEGER(D+J)
  %REPEAT
 %FINISH
 INTEGER(4900000+I)=A
 INTEGER(4900004+I)=B
 INTEGER(4900008+I)=C
 INTEGER(4900012+I)=N
 INTEGER(16004)=I+16
%END
%ENDOFFILE
`),0x810000);
// Reuse the project's signed, rounding INT. The IMPI helper only accepts
// nonnegative integers. JALG calls INT on fractional operands too.
const numeric=readFileSync('docs/poprts.txt','ascii').match(/^POPINT LD[^]+?^WHOLE DS 2F/m)[0];
const int=assemble(' USING 0,12\n ORG 3200\n'+numeric+'\nBACK LM 4,14,16(11)\n BR 15');
assert.ok(int.bytes.length<3600);
function run(source,quiet=false){
 const services=new Map([['S#SIM2',3600],['S#NCODE',3604],['S#INT',3200]]);
 const at=2200000,globals=28000;
 for(const l of lib.links)if(l.kind===11)services.set(l.name,at+l.offset-base);
 const {cpu,v}=start(compiler,6400000,services);
 v.setUint32(3404,6400000);
 installResolution(cpu.memory.subarray(base,base+4096),readFileSync('docs/asss.txt','ascii'),readFileSync('docs/minperms.txt','ascii'));
 v.setUint32(gla+compiler.links.find(l=>l.name==='I#PERM').offset+4,18000);
 cpu.memory.set(int.bytes.slice(3200),base+3200);
 linkObject(cpu,{...lib,links:lib.links.filter(l=>l.kind!==11)},new Map(),frame,at,globals);
 for(const l of compiler.links)if(services.get(l.name)>4096)v.setUint32(gla+l.offset+4,globals);
 const reg=i=>gla+3072+4*i;
 v.setUint32(reg(46),file);
 v.setUint32(reg(14),4000000);
 v.setUint32(4000004,24);
 v.setUint32(reg(27),0x80002);
 v.setUint32(file,24+source.length);
 v.setUint32(file+4,24);
 cpu.memory.set(Buffer.from(source),file+24);
 while(!cpu.done&&cpu.steps<1e7){
  assert.ok(![base+3600,base+3604,base+1500].includes(cpu.pc));
  if(cpu.pc===base+1512){
   if(cpu.regs[0]===7)cpu.regs[0]=15;
   if(listingCall(cpu,v))continue;
  }
  try{cpu.step()}catch(e){throw Error(e.message+' at '+cpu.pc+' link '+(cpu.regs[15]&0xffffff))}
 }
 assert.ok(cpu.done);
 const listing=Buffer.from(cpu.memory.slice(6000000,v.getUint32(3400))).toString('latin1');
 const records=[];
 for(let i=0;i<v.getUint32(16004);i+=16){
  const [type,b,c,n]=[0,4,8,12].map(off=>v.getInt32(4900000+i+off));
  const data=Buffer.from(cpu.memory.slice(5000000+32*i,5000000+32*i+n));
  records.push({type,b,c,data});
 }
 assert.match(listing,/EDINBURGH ALGOL 60\(J\)/);
 if(!quiet)console.log(source.trim(),cpu.steps,v.getInt32(reg(24)),v.getInt32(reg(47)),listing.replace(/COMPILED IN[^]*/,'COMPILED').replace(/\s+/g,' ').trim());
 if(!quiet)console.log(records.map(r=>r.type>=11&&r.type<=15?r.data.subarray(1).toString('latin1'):r.type).join(' '));
 return {records,listing,count:v.getInt32(reg(47)),status:v.getInt32(reg(24))};
}
mkdirSync('build/continuity',{recursive:true});
function compile(n){
 const {records,status,listing}=run("'BEGIN' 'INTEGER' I; I:=2+"+n+"; 'END';\n");
 assert.equal(status,0);
 assert.match(listing,/5 STATEMENTS COMPILED/);
 assert.equal(records.at(-1).type,7);
 const sizes=Array.from({length:6},(_,i)=>records.at(-1).data.readInt32BE(4*i));
 assert.deepEqual(sizes,[472,72,0,56,0,600]);
 const code=Buffer.alloc(sizes[0]),written=new Set();
 for(const {type,b,c,data} of records){
  if(type!==1)continue;
  assert.equal(data.length,b);
  assert.ok(c>=0&&c+b<=code.length);
  data.copy(code,c);
  for(let j=0;j<b;j++)written.add(c+j);
 }
 assert.equal(written.size,code.length);
 console.log('Code SHA-256',createHash('sha256').update(code).digest('hex'));
 writeFileSync('build/continuity/jalg'+n+'.json',JSON.stringify(records.map(r=>({...r,data:r.data.toString('hex')}))));
 return code;
}
const a=compile(3),b=compile(4);
const changes=Array.from(a.keys()).filter(i=>a[i]!==b[i]).map(i=>[i,a[i],b[i]]);
assert.deepEqual(changes,[[411,5,6]]);
console.log('Changed bytes',changes);
const bad=run("'BEGIN' 'INTEGER' I; I:=; 'END';\n");
assert.equal(bad.status,8);
assert.match(bad.listing,/FAILED TO ANALYSE STATEMENT +3/);
assert.deepEqual(bad.records.map(r=>r.type),[0]);
if(process.argv.includes('--corpus')){
 const inputs=group('ERCC07.ALGOLBM');
 assert.equal(inputs.length,33);
 const expected=new Map([['alg13',[45,1488,1720]],['alg14',[24,1000,1264]],['alg15',[24,1144,1384]]]);
 console.error('member\tstatus\tfaults\tlast_request\tfirst_diagnostic');
 for(const [name,bytes] of inputs){
  const lines=bytes.toString('latin1').split('\n');
  const first=lines.indexOf('//ALGOL')+1,last=lines.findIndex((l,i)=>i>=first&&l.startsWith('//'));
  assert.ok(first>0&&last>first);
  const source=lines.slice(first,last).join('\n')+'\n';
  const {records,listing,status,count}=run(source,true);
  const end=records.at(-1);
  assert.equal(status,8);
  assert.notEqual(end.type,7);
  assert.ok(count>0);
  console.error([name,status,count,end.type,listing.match(/^\*[^\n]*/m)[0].trim()].join('\t'));
  if(count!==1)continue;
  assert.match(listing,/FAULT 19 .*OUTPUT/);
  const key=name.slice(8,-4);
  const trial=run(source.replace('OUTPUT(T)','OUTPUT(1,T)'),true);
  const close=trial.records.at(-1);
  assert.equal(trial.status,0);
  assert.equal(close.type,7);
  const totals=[trial.count,close.data.readUInt32BE(),close.data.readUInt32BE(20)];
  assert.deepEqual(totals,expected.get(key));
  expected.delete(key);
  console.log(name,'diagnostic OUTPUT(1,T), statements, code, total',...totals);
 }
 assert.equal(expected.size,0);
}
