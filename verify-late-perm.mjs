// The verification assembler is only an oracle. The guest assembles both decks.
import assert from 'node:assert/strict';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {boot,command,save} from './archive/newcli/test-disc.mjs';
import {stage} from './archive/newcli/stage.mjs';
import {indexPage,descriptor} from './archive/toal78/index78.mjs';
import {assemble,emasOperations} from './docs/usercode.js';
const raw=Buffer.from(boot().disc);
const read=f=>readFileSync(f,'latin1');
const min=read('docs/minperms.txt'),port=read('docs/permrts.txt');
stage(raw,'DEMOX',()=> ' PRINT OFF\n'+min);
stage(raw,'FLSRC',()=> ' PRINT OFF\n'+port);
stage(raw,'PACK',pack=>{
  const ass=pack.slice(pack.indexOf('%ROUTINE ASSEMBLE('),pack.indexOf('! RECONSTRUCTED READER')).trimEnd();
  assert.ok(ass.endsWith('%END'),ass.slice(-100));
  const svc=pack.slice(pack.indexOf('%INTEGERFN SERVICE('),pack.indexOf('%ROUTINE ENTRY('));
  return read('archive/newcli/asm-trial.imp').replace('! INCLUDE ASSEMBLE',()=>ass.replace('NAMES=127','NAMES=511').replace('REFS=1024','REFS=2048'))
    .replace('! INCLUDE SERVICE',()=>svc);
});
async function assembleGuest(){
  const s=boot(raw),u=await s.login('GUEST1');
  command(u,'.CPULIMIT(5,0)');
  command(u,'PARM(NODIAG)');
  command(u,'IMP(PACK,ASMO)','Compiled ASMO\n');
  console.log('Guest built assembler');
  console.log(command(u,'R(ASMO)',/ 0 2936\s+0 8164/));
  return Buffer.from(save(s,u));
}
mkdirSync('build/late-sysgen',{recursive:true});
const path='build/late-sysgen/permtrial.disc';
const disc=process.argv.includes('--resume')?readFileSync(path):await assembleGuest();
writeFileSync(path,disc);
const p=Buffer.from(indexPage(disc,0));
for(const [id,deck] of [['MINCODE',min],['PORTCODE',port]]){

  const slot=descriptor(p,id);
  assert.ok(slot,id);
  const off=p.readUInt16BE(slot+22)*4096;
  if(id==='PORTCODE'){
    const runtime=65536+24+16384+48+131072+120+16;
    assert.equal(disc.readUInt32BE(off),8208);
    for(const [to,from,len] of [[4096,16,256],[4608,528,980],[8192,4112,512],[3000,7112,100]]){
      assert.equal(raw.compare(disc,off+from,off+from+len,runtime+to,runtime+to+len),0,'runtime '+to);
    }
    console.log('PERMRTS installed fragments agree');
    continue;
  }
  const expected=Buffer.from(assemble(deck,emasOperations(read('docs/asss.txt'))).bytes);
  const result=disc.subarray(off,off+expected.length);
  // ASSS aligns the last fullword literal after =H'264' without
  // initialising the two skipped pool bytes. Preserve them on the disc.
  assert.equal(expected.length,2936);
  assert.ok(result.subarray(0,1438).equals(expected.subarray(0,1438)));
  assert.ok(result.subarray(1440).equals(expected.subarray(1440)));
  console.log(id,'all defined bytes agree. Pool padding',result.subarray(1438,1440).toString('hex'));
}
