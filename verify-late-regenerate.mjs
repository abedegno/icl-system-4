// Rebuild the inactive base from the mounted catalogue. No source imports.
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {DiscMachine} from './archive/toal78/disc.mjs';
import {command,save} from './archive/newcli/test-disc.mjs';
import {descriptor,indexPage,segment} from './archive/toal78/index78.mjs';
const dir='build/late-sysgen/';
const path=process.argv[2]??'reinstalled';
const pack=readFileSync(dir+path+'.disc');
const cold=d=>new DiscMachine(d,{libraries:true,wide:true});
const first=cold(pack),a=await first.login('GUEST1');
command(a,'#SETBASE(NEXTBASE)','BASEFILE SET TO NEXTBASE\n');
const second=cold(save(first,a)),b=await second.login('GUEST1');
command(b,'#LISTSFI',/NEXTBASE/);
command(b,'.CPULIMIT(10,0)');
command(b,'PARM(NODIAG)');
command(b,'USERLIB(BUILD)','USERLIB BUILD\n');
for(const spec of ['SRC6,MOD6','BCIS,BCIO','SRC1,MOD1','PACK,PACKO','SRC0,MOD0','SRC2,MOD2','SRC3,MOD3','SRC4,MOD4','SRC5,MOD5','JOIN,JOINO']){
 console.log(spec);
 command(b,'IMP('+spec+')','Compiled '+spec.split(',')[1]+'\n');
}
command(b,'USERLIB(SS#LIB)','USERLIB \n');
command(b,'IMP(RETIRE,RETO)','Compiled RETO\n');
command(b,'R(RETO)',' 0\n');
command(b,'LINK(AGAIN)','Linked LASTBASE\n');
command(b,'#SETBASE(LASTBASE)','BASEFILE SET TO LASTBASE\n');
const result=Buffer.from(save(second,b));
function base(raw){
 const p=indexPage(raw,0),id=descriptor(p,'LASTBASE');
 assert.equal(p.readUInt16BE(id+18),32);
 const at=p.readUInt16BE(id+22)*4096,tail=p.readUInt16BE(id+16)*4096;
 return Buffer.concat([raw.subarray(at,at+segment),raw.subarray(tail,tail+segment-8)]).subarray(0,raw.readUInt32BE(at));
}
assert.ok(base(pack).equals(base(result)),'Changed linked image');
const last=cold(result),u=await last.login('GUEST1');
command(u,'#LISTSFI',/LASTBASE/);
command(u,'IMP(HELLO,ANSWER)','Compiled ANSWER\n');
command(u,'R(ANSWER)',' 55\n');
writeFileSync(dir+path+'-base.disc',result);
console.log('Relinked and selected identical LASTBASE',base(result).length);
