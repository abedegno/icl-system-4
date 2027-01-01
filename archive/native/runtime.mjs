import {readFileSync} from 'node:fs';
import {ir} from './sources.mjs';
import {compileArchive,start,run918} from '../../docs/imp-self.js';
import {base,frame,gla,linkObject} from '../../docs/imp-object.js';
import {installResolution} from '../../docs/imp-resolution.js';
import {single} from '../dcap/sources.mjs';
import assert from 'node:assert/strict';
const part=(s,a,b)=>s.split('\n').slice(a-1,b).join('\n');
const ji=single('ERCC07.JIOCP01S');
const cases=[part(ji,1985,1995),part(ji,2026,2028)].join('\n').replaceAll('%RESULT=0','%RETURN');
const streams=readFileSync('archive/native/streams.imp','ascii').replace(/'[^']*'|[a-z]+/g,t=>t.startsWith("'")?t:t.toUpperCase());
function compile(text){
 try{return compileArchive(Buffer.from(text,'latin1'),0x810000)}
 catch(e){console.log(e.log?.slice(0,1200));throw e}
}
const lib=compile([streams.replace('! INSERT CASES',cases),part(ir,463,465),part(ir,1146,1166).replace('%STRING(255) S,','%STRINGNAME S,'),''].join('\n'));

function execute(main,library,cards=[]){
 const at=2100000,data=28000;
 const entries=new Map(library.links.filter(l=>l.kind===11).map(l=>[l.name,at+l.offset-base]));
 const {cpu,v}=start(main,6010000,entries);
 linkObject(cpu,{...library,links:library.links.filter(l=>l.kind!==11)},new Map(),frame,at,data);
 for(const l of main.links)if(entries.has(l.name))v.setUint32(gla+l.offset+4,data);
 installResolution(cpu.memory.subarray(base,base+4096),readFileSync('docs/asss.txt','ascii'),readFileSync('docs/minperms.txt','ascii'));
 for(const [object,address] of [[main,gla],[library,data]]){
  const perm=object.links.find(l=>l.kind===12&&l.name==='I#PERM');
  if(perm)v.setUint32(address+perm.offset+4,18000);
 }
 v.setUint32(16000,cards.length);
 for(const [i,line] of cards.entries()){
  assert.ok(line.length<=80);
  cpu.memory.set(Buffer.from(line.padEnd(80)),5800000+80*i);
 }
 for(const n of [2,25,26])v.setUint32(16400+4*n,5000000+20000*n);
 while(!cpu.done&&cpu.steps<2000000)cpu.step();
 const output=n=>Buffer.from(cpu.memory.slice(5000000+20000*n,v.getUint32(16400+4*n))).toString('latin1');

 assert.ok(cpu.done);
 return {output,v,cpu};
}
const source=single('ERCC07.PALGCONS');
const main=compile(source);
const trial=execute(main,lib,["'BEGIN' 'INTEGER' I; I:=2+3; WRITE(I,1); 'END';","%STOP;"]);
assert.equal(trial.v.getUint32(16004),2);
assert.equal(trial.v.getUint32(16008),25);
assert.equal(trial.v.getUint32(16012),0);
assert.equal(trial.v.getUint32(16016),140);
const body=Buffer.from(trial.output(25),'latin1');
assert.equal(body.toString('hex'),readFileSync('archive/fidelity/results/palg.txt','utf8').split('\n')[0].split(' ').at(-1));
const task=compile('%BEGIN\n'+body.toString('ascii')+'%ENDOFPROGRAM\n');
const result=run918(task);
let step;
do{step=result.next()}while(!step.done);
assert.equal(step.value.output,' 5');
console.log('PALGCONS',trial.cpu.steps,'steps, stream 25',body.toString('hex'));
console.log('System 4 output',step.value.output);
const invalid=compile(`%BEGIN
%EXTERNALROUTINESPEC CLOSESTREAM(%INTEGER S)
CLOSESTREAM(99)
%ENDOFPROGRAM
`);
assert.equal(execute(invalid,lib).v.getUint32(16012),24);
// Fixed inputs test the FORTE interface. The 2900 MOVE instruction cannot
// be copied into System 4 code. The replacement only handles disjoint fields.
const timing=compile(`%ROUTINE MOVE(%INTEGER N,A,B)
 %INTEGER I
 %CYCLE I=0,1,N-1
  BYTEINTEGER(B+I)=BYTEINTEGER(A+I)
 %REPEAT
%END
%LONGREALFN CPUTIME
 %RESULT=17
%END
%ROUTINE DATE AND TIME(%STRINGNAME D,T)
 D="1974/03/05"
 T="08.09.10"
%END
`+part(ir,1080,1114)+'\n%ENDOFFILE\n');
const probe=compile(`%BEGIN
%EXTERNALROUTINESPEC CPUTIM(%LONGREALNAME X)
%EXTERNALROUTINESPEC CTIME(%LONGREALNAME X)
%EXTERNALROUTINESPEC HDATE(%LONGREALNAME X)
CPUTIM(LONGREAL(17000))
CTIME(LONGREAL(17008))
HDATE(LONGREAL(17016))
%ENDOFPROGRAM
`);
const clock=execute(probe,timing);
const bytes=Buffer.from(clock.cpu.memory.slice(17000,17024));
assert.equal(bytes.subarray(0,8).toString('hex'),'4211000000000000');
assert.equal(bytes.toString('ascii',8),'08:09:1005/03/74');
console.log('CPUTIM CTIME HDATE',bytes.toString('hex'));
