// Two independent Director selections and a named read grant on a cold disc.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {command,source,save,boot} from './archive/newcli/test-disc.mjs';
import {DiscMachine} from './archive/toal78/disc.mjs';
import {indexPage,descriptor} from './archive/toal78/index78.mjs';
const pack=readFileSync('build/late-sysgen/wide.disc');
const cold=d=>new DiscMachine(d,{libraries:true,wide:true});
const p=Buffer.from(indexPage(pack,0)),slot=descriptor(p,'NEXTBASE');
const extra=p.readUInt16BE(slot+16)*4096;
for(const alt of [0,p.readUInt16BE(slot+22),p.readUInt16BE(slot+16)+1]){
  const corrupt=Buffer.from(pack);
  indexPage(corrupt,0).writeUInt16BE(alt,slot+16);
  assert.throws(()=>cold(corrupt),/Bad continuation|Bad file descriptor/);
}
function service(u,lines) {
  source(u,'ADMIN',['%BEGIN',...lines,'*BAL_15,256','BYTEINTEGER(1038)=0','WRITE(INTEGER(1048),1)','NEWLINE','%ENDOFPROGRAM']);
  command(u,'IMP(ADMIN,ADMINO)','Compiled ADMINO\n');
  command(u,'R(ADMINO)',' 0\n');
}
const first=cold(pack),user=await first.login('GUEST1');
service(user,['STRING(1048)="NEXTBASE"','STRING(1057)="GUEST2"','INTEGER(1064)=8','BYTEINTEGER(1038)=119','BYTEINTEGER(1037)=168']);
const select=boot(save(first,user)),guest=await select.login('GUEST2');
service(guest,['INTEGER(1048)=1','STRING(1052)="GUEST1.NEXTBASE"','BYTEINTEGER(1037)=161']);
command(guest,'QUIT');
select.close('GUEST2');
const shared=cold(select.image());
const a=await shared.login('GUEST1'),b=await shared.login('GUEST2');
const count=()=>shared.cpu.memory[shared.indexFrames+slot+12];
assert.equal(count(),2);
assert.ok(shared.basefile.frame(extra)!==undefined);
for(const t of [a,b]){
 command(t,'PARM');
 command(t,'IMP(HELLO,RESULT)','Compiled RESULT\n');
 command(t,'R(RESULT)',' 55\n');
}
command(a,'QUIT');
shared.close('GUEST1');
assert.equal(count(),1);
command(b,'R(RESULT)',' 55\n');
command(b,'QUIT');
shared.close('GUEST2');
assert.equal(count(),0);
console.log('Both readers connected to the same two-segment BASEFILE and released it independently');
