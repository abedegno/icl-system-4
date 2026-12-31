// The late pack has no recovered IPL formatter. Transfer two guest-produced
// files into the fixed scatter layout in archive/toal78/format.mjs.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {DiscMachine} from './archive/toal78/disc.mjs';
import {area,indexPage,descriptor,segment} from './archive/toal78/index78.mjs';
import {command,source} from './archive/newcli/test-disc.mjs';
import {switchBytes} from './verify-late-gaps.mjs';
const dir='build/late-sysgen/';
const load=id=>readFileSync(dir+id+'.disc');
const target=load('wide2-tools'),runtime=load('runtime'),src=load('compiler');
const system=segment+24+16384+48+131072+120;
const compiler=system+1835008-1754112;
const page=indexPage(src,0),slot=descriptor(page,'SYS918');
assert.ok(slot);
assert.equal(page.readUInt16BE(slot+18),32);
const first=page.readUInt16BE(slot+22)*4096,second=page.readUInt16BE(slot+16)*4096;
const prefix=(area(0)+81)*segment+2048+8*(first/segment-area(0));
const object=Buffer.concat([src.subarray(prefix,prefix+8),src.subarray(first,first+segment),
  src.subarray(second,second+segment-8)]);
const length=object.readUInt32BE(0);
assert.equal(length,113648);
assert.equal(object.readUInt32BE(8),109280);
assert.equal(object.readUInt32BE(12),112304);
const differences=[];
for(let i=0;i<length;i++)if(target[compiler+i]!==object[i])differences.push(i);
assert.deepEqual(differences.filter(i=>!switchBytes.includes(i)),[]);
console.log('Differences in unpatched switch slots',differences);
if(process.argv.includes('--again')){
 const next=load('second-compiler');
 const p=indexPage(next,0),s=descriptor(p,'SYS918');
 assert.ok(s);
 const a=p.readUInt16BE(s+22)*4096,b=p.readUInt16BE(s+16)*4096;
 const h=(area(0)+81)*segment+2048+8*(a/segment-area(0));
 const secondObject=Buffer.concat([next.subarray(h,h+8),next.subarray(a,a+segment),next.subarray(b,b+segment-8)]);
 const changed=[];
 for(let i=0;i<length;i++)if(object[i]!==secondObject[i])changed.push(i);
 assert.deepEqual(changed,[]);
 console.log('Two byte-identical 113,648-byte guest compiler generations');
}
target.fill(0,compiler,compiler+length);
target.set(object.subarray(0,length),compiler);
target.fill(0,system,system+33296);
target.set(runtime.subarray(system,system+33296),system);
const system475=new DiscMachine(target,{libraries:true,wide:true});
for(let i=0;i<2;i++){
 const offset=i*segment;
 const n=Math.min(length-offset,segment);
 assert.ok(object.subarray(offset,offset+n).equals(system475.store.segments[i].subarray(0,n)));
}
const u=await system475.login('GUEST1');
command(u,'#LISTSFI',/LASTBASE/);
command(u,'IMP(HELLO,PROOF)','Compiled PROOF\n');
command(u,'R(PROOF)',' 55\n');
source(u,'TEST',['%BEGIN','%INTEGER I','I=71','%MONITOR','%ENDOFPROGRAM']);
command(u,'IMP(TEST,TESTO)','Compiled TESTO\n');
command(u,'R(TESTO)',/I = 71/);
command(u,'ECHO(READY)','[READY]\n');
writeFileSync(dir+'rebuilt.disc',target);
console.log('Rebuilt runtime, shared compiler, command library, diagnostics and LASTBASE ran together');
