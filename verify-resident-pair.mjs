// Mount the guest-created RDU alongside a separate two-account file store.
import {readFileSync,writeFileSync} from 'node:fs';
import {DiscMachine} from './archive/toal78/disc.mjs';
import {command} from './archive/newcli/test-disc.mjs';
import {indexPage,descriptor} from './archive/toal78/index78.mjs';
import assert from 'node:assert/strict';
const dir='build/late-sysgen/';
const pack=readFileSync(dir+'public.disc'),sys=readFileSync(dir+'resident.disc');
pack.set(sys.subarray(0,16384));
pack.set(sys.subarray(65536,7*65536),65536);
const p=indexPage(pack,0),slot=descriptor(p,'LASTBASE');
const first=p.readUInt16BE(slot+22)*4096;
const second=p.readUInt16BE(slot+16)*4096;
const end=0x200000+pack.readUInt32BE(first+8);
assert.ok(end>0x210000 && end<0x220000);
const cold=d=>new DiscMachine(d,{wide:true,libraries:true,resident:true});
for(const order of [['GUEST1','GUEST2'],['GUEST2','GUEST1']]){
 const s=cold(pack);
 const users=[];
 for(const name of order){
  const t=await s.login(name);
  users.push(t);
  let hits=0;
  t.director.process.trace=pc=>{if(pc>=0x210000 && pc<end)hits++};
  command(t,'#LISTSFI',/LASTBASE/);
  assert.ok(hits>0);
  console.log(name,hits,'instructions in segment 33');
  t.director.process.trace=undefined;
 }
 assert.equal(s.cpu.memory[s.indexFrames+slot+12],2);
 assert.ok(s.basefile.frame(second)!==undefined);
 for(const t of users){
  command(t,'IMP(HELLO,RESULT)','Compiled RESULT\n');
  command(t,'R(RESULT)',' 55\n');
 }
 for(const t of users){command(t,'QUIT');s.close(order[users.indexOf(t)]);}
 assert.equal(s.cpu.memory[s.indexFrames+slot+12],0);
}
writeFileSync(dir+'resident-pair.disc',pack);
