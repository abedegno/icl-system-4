// Disposable copy of the two-terminal disc. The existing running base,
// compiler and Director are the seed. No factory distribution() or linker.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {boot,command,save} from './archive/newcli/test-disc.mjs';
import {descriptor,indexPage,name} from './archive/toal78/index78.mjs';

mkdirSync('build/late-sysgen',{recursive:true});
const modules=Array.from({length:7},(_,i)=>['SRC'+i,'MOD'+i]);
modules.push(['JOIN','JOINO'],['PACK','PACKO'],['BCIS','BCIO']);
const extent=(raw,id)=>{
  const page=indexPage(raw,0),slot=descriptor(page,id);
  assert.ok(slot,id);
  return Buffer.from(page).readUInt16BE(slot+22)*4096;
};
const seed=boot().disc;
// Negative control. Preserve the file names, prefixes and directory, but
// leave no executable bytes for a failed compilation to fall back to.
for(const [,id] of modules){
  if(!descriptor(indexPage(seed,0),id))continue;
  const at=extent(seed,id);
  seed.fill(0,at,at+65528);
}
let machine=boot(seed);
async function generation(recipe,out){
  const u=await machine.login('GUEST1');
  command(u,'.CPULIMIT(5,0)');
  command(u,'USERLIB(BUILD)','USERLIB BUILD\n');
  command(u,'PARM(NODIAG)');
  for(const [src,id] of modules){
    command(u,'IMP('+src+','+id+')','Compiled '+id+'\n');
    console.log(out,'compiled',id);
  }
  // The support objects export R and LOAD. Keep them out of the
  // application search path before using the freshly installed system.
  command(u,'USERLIB(SS#LIB)','USERLIB \n');
  command(u,'LINK('+recipe+')','Linked '+out+'\n');
  command(u,'#SETBASE('+out+')','BASEFILE SET TO '+out+'\n');
  const raw=save(machine,u);
  assert.equal(name(indexPage(raw,0),16),out);
  const at=extent(raw,out);
  const size=Buffer.from(raw.subarray(at,at+4)).readUInt32BE();
  assert.ok(size>0 && size<=65528);
  const image=Buffer.from(raw.subarray(at,at+size));
  machine=boot(raw);
  const fresh=await machine.login('GUEST1');
  command(fresh,'#LISTSFI',new RegExp('BASE FILE: '+out+'\\n'));
  command(fresh,'IMP(HELLO,ANSWER)','Compiled ANSWER\n');
  command(fresh,'R(ANSWER)',' 55\n');
  command(fresh,'OBEYFILE(RECHECK)',' 55\n');
  console.log(out,'cold boot and HELLO passed',size);
  const saved=save(machine,fresh);
  writeFileSync('build/late-sysgen/'+out+'.disc',saved);
  machine=boot(saved);
  return image;
}
const prep=await machine.login('GUEST1');
command(prep,'NEW(RECHECK)');
command(prep,'R(ANSWER)');
command(prep,'.END','RECHECK saved\n');
machine=boot(save(machine,prep));
const first=await generation('RELINK','NEXTBASE');
const second=await generation('AGAIN','LASTBASE');
assert.deepEqual(second,first);
console.log('Two identical guest-built BASEFILE generations');
