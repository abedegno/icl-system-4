// Continue from a disc saved by verify-late-sysgen.mjs. The user COMPILER
// command, library selection and the rebuild inputs must survive by themselves.
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {DiscMachine} from './archive/toal78/disc.mjs';
import {boot as standard,command,save,source} from './archive/newcli/test-disc.mjs';
import {descriptor,indexPage,name} from './archive/toal78/index78.mjs';
const trial=process.argv[2]==='wide';
const selected=trial?'LASTBASE':process.argv[2]??'LASTBASE';
const boot=trial?data=>new DiscMachine(data,{libraries:true,wide:true}):standard;
const file=trial?'wide2':selected;
assert.ok(['NEXTBASE','LASTBASE'].includes(selected));
const raw=readFileSync('build/late-sysgen/'+file+'.disc');
const page=indexPage(raw,0);
assert.equal(name(page,16),selected);
const tools=[['PROBES','PROBEO'],['LIBSRC','LIBOBJ'],['FLSRC','FLOBJ'],
  ['MONRT','MONRTO'],['PDIAGS','PDIAGO']];
for(const [,id] of tools){
  const p=descriptor(page,id);
  assert.ok(p,id);
  const offset=page.readUInt16BE(p+22)*4096;
  raw.fill(0,offset,offset+65528);
}
const s=boot(raw),u=await s.login('GUEST1');
command(u,'.CPULIMIT(5,0)');
command(u,'PARM(NODIAG)');
for(const [src,dst] of tools){
  if(src==='LIBSRC')command(u,'USERLIB(TOOLS)','USERLIB TOOLS\n');
  command(u,'IMP('+src+','+dst+')','Compiled '+dst+'\n');
  console.log('Recompiled',dst);
}
command(u,'USERLIB(SS#LIB)','USERLIB \n');
const rebuilt=save(s,u);
const cold=boot(rebuilt),v=await cold.login('GUEST1');
command(v,'#LISTSFI',new RegExp('BASE FILE: '+selected+'\\n'));
command(v,'FLIST',/PDIAGO\n/);
command(v,'LIBANAL(TOOLS)',/MONRTO/);
command(v,'ECHO(READY)','[READY]\n');
source(v,'PROOF',['%BEGIN','%INTEGER X','X=37','%MONITOR','%ENDOFPROGRAM']);
command(v,'IMP(PROOF,PROOFO)','Compiled PROOFO\n');
command(v,'R(PROOFO)',/ENTERED FROM LINE 4[\s\S]*X = 37/);
writeFileSync('build/late-sysgen/'+file+'-tools.disc',rebuilt);
console.log('Cold boot, FLIST, LIBANAL, ECHO, compiler and PDIAGS passed');
