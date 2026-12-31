// Two independent Director selections and a named read grant on a cold disc.
import {stage} from './archive/newcli/stage.mjs';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {command,source,save,boot} from './archive/newcli/test-disc.mjs';
import {DiscMachine} from './archive/toal78/disc.mjs';
import {indexPage,descriptor} from './archive/toal78/index78.mjs';
const pack=readFileSync('build/late-sysgen/'+(process.argv[2]??'reinstalled')+'.disc');
const cold=d=>new DiscMachine(d,{libraries:true,wide:true});
const p=Buffer.from(indexPage(pack,0)),slot=descriptor(p,'LASTBASE');
const extra=p.readUInt16BE(slot+16)*4096;
function service(u,lines) {
  source(u,'ADMIN',['%BEGIN',...lines,'*BAL_15,256','BYTEINTEGER(1038)=0','WRITE(INTEGER(1048),1)','NEWLINE','%ENDOFPROGRAM']);
  command(u,'IMP(ADMIN,ADMINO)','Compiled ADMINO\n');
  command(u,'R(ADMINO)',' 0\n');
}
const first=cold(pack),user=await first.login('GUEST1');
// Release the compiler source decks on the disposable public copy only.
// Retain all decks on the engineering pack for subsequent generations.
const release=descriptor(p,'IP0')?[
 '%INTEGER I','%CYCLE I=0,1,6','INTEGER(1052)=0','BYTEINTEGER(1056)=0',`STRING(1048)="IP".TOSTRING('0'+I)`,
 'BYTEINTEGER(1037)=163','*BAL_15,256','%STOP %IF INTEGER(1048)#0','%REPEAT'
]:[];
service(user,[...release,'STRING(1048)="LASTBASE"','STRING(1057)="GUEST2"','INTEGER(1064)=8','BYTEINTEGER(1038)=119','BYTEINTEGER(1037)=168']);
const select=boot(save(first,user)),guest=await select.login('GUEST2');
service(guest,['INTEGER(1048)=1','STRING(1052)="GUEST1.LASTBASE"','BYTEINTEGER(1037)=161']);
command(guest,'QUIT');
select.close('GUEST2');
function move(text){
  return text.replaceAll("X'00210002'","X'00800002'").replaceAll('33<<16','128<<16').replaceAll('BYTEINTEGER(PARM+17)=33','BYTEINTEGER(PARM+17)=128')
    .replaceAll('REQUEST(169,33,','REQUEST(169,128,').replaceAll('WIN=2162688','WIN=8388608');
}

const raw=Buffer.from(select.image());
for(const id of ['LIBSRC','FLSRC'])stage(raw,id,move,1);
const shared=cold(raw),b=await shared.login('GUEST2');
command(b,'PARM(NODIAG)');
command(b,'USERLIB(TOOLS)','USERLIB TOOLS\n');
command(b,'IMP(LIBSRC,LIBOBJ)','Compiled LIBOBJ\n');
command(b,'IMP(FLSRC,FLOBJ)','Compiled FLOBJ\n');
command(b,'USERLIB(SS#LIB)','USERLIB \n');
command(b,'QUIT');
shared.close('GUEST2');
const disc=shared.image(),last=cold(disc);
for(const id of ['GUEST1','GUEST2']){
 const t=await last.login(id);
 command(t,'#LISTSFI',/LASTBASE/);
 console.log(id,command(t,'FLIST',/HELLO/).split('\n').length-1);
}
assert.equal(last.cpu.memory[last.indexFrames+descriptor(indexPage(disc,0),'LASTBASE')+12],2);
assert.ok(last.basefile.frame(extra)!==undefined);
writeFileSync('build/late-sysgen/pair.disc',disc);
