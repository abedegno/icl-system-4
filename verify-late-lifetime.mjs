// Exercise a dynamic call twice inside a command and across two commands.
// A common code address alone says nothing about the lifetime of the GLA.
import assert from 'node:assert/strict';
import {boot,command,save,source} from './archive/newcli/test-disc.mjs';
import {indexPage,descriptor} from './archive/toal78/index78.mjs';
const site=boot(),owner=await site.login('GUEST1');
command(owner,'USERLIB(COUNTS)','USERLIB COUNTS\n');
command(owner,'PERMITLIB(COUNTS,GUEST2,RS)');
source(owner,'COUNT',['%EXTERNALROUTINE STEP','%OWNINTEGER N=0',
  'N=N+1','WRITE(N,1)','%END','%ENDOFFILE']);
source(owner,'CALLER',['%EXTERNALROUTINE TWICE(%STRING(63) S)',
  '%DYNAMICROUTINESPEC STEP','STEP','STEP','NEWLINE','%END','%ENDOFFILE']);
command(owner,'IMP(COUNT,COUNTO)','Compiled COUNTO\n');
command(owner,'IMP(CALLER,CALLO)','Compiled CALLO\n');
const raw=save(site,owner);
const s=boot(raw),a=await s.login('GUEST1'),b=await s.login('GUEST2');
const page=indexPage(raw,0),slot=descriptor(page,'COUNTO');
assert.ok(slot);
const readers=()=>s.cpu.memory[s.indexFrames+slot+12];
for(const u of [a,b]){
  command(u,'USERLIB(LOCAL)','USERLIB LOCAL\n');
  command(u,'APPENDLIB(GUEST1.COUNTS)');
}
for(const u of [a,b,a,b]){
  let active=false;
  u.director.process.trace=pc=>{
    if((pc>>>16)>=222 && (pc>>>16)<=228 && readers()===1)active=true;
  };
  const output=command(u,'TWICE',/ 1 2\n/);
  u.director.process.trace=undefined;
  assert.equal(output,' 1 2\n');
  assert.ok(active);
  assert.equal(readers(),0);
}
console.log('Dynamic STEP retained private state within TWICE and released it on each return');
