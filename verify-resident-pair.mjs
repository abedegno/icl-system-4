// Mount the guest-created RDU alongside a separate two-account file store.
import {readFileSync,writeFileSync} from 'node:fs';
import {DiscMachine} from './archive/toal78/disc.mjs';
import {command} from './archive/newcli/test-disc.mjs';
import {indexPage,descriptor} from './archive/toal78/index78.mjs';
import assert from 'node:assert/strict';
const dir='build/late-sysgen/';
const pack=readFileSync(dir+'public.disc'),sys=readFileSync(dir+'resident.disc');
const cold=d=>new DiscMachine(d,{wide:true,libraries:true,resident:true});
assert.throws(()=>cold(pack),/lacks the late-A Director and index IPL reads/);
pack.set(sys.subarray(0,16384));
pack.set(sys.subarray(65536,7*65536),65536);
const p=indexPage(pack,0),slot=descriptor(p,'LASTBASE');
const first=p.readUInt16BE(slot+22)*4096;
const second=p.readUInt16BE(slot+16)*4096;
const end=0x200000+pack.readUInt32BE(first+8);
assert.ok(end>0x210000 && end<0x220000);
for(const order of [['GUEST1','GUEST2'],['GUEST2','GUEST1']]){
 const s=cold(pack);
 const mem=Buffer.from(s.cpu.memory.buffer);
 assert.equal(s.systemReads.length,11);
 assert.match(s.systemReads[9],/16384 bytes into 032000/);
 assert.match(s.systemReads[10],/8192 bytes into 04E000/);
 for(let n=0;n<255;n++)assert.equal(mem.readUInt32BE(0x3b004+4*n),0x3c000+64*n);
 for(let n=0;n<23;n++)assert.equal(mem.readUInt32BE(0x39008+32*n),0x9000+4096*n);
 const users=[];
 for(const name of order){
  const t=await s.login(name);
  users.push(t);
  let hits=0,extension=0;
  const bank=(name==='GUEST1'?0:2)+users.length-1;
  t.director.process.trace=pc=>{
   if(pc>=0x210000 && pc<end){
    hits++;
    for(const at of [0x3c0e4,0x3c120,0x3c124,0x3c128])
     assert.equal(mem.readUInt32BE(at),0,'Director page exposed to BCIS');
   }
   if(pc>=0x4a000 && pc<0x4b000){
    extension++;
    assert.equal(mem.readUInt32BE(0x3c0e4),0x80009031);
    assert.equal(mem.readUInt32BE(0x3c120),0x8000804e);
    assert.equal(mem.readUInt32BE(0x3c124),0x8000904f);
    assert.equal(mem.readUInt32BE(0x3c128),0x8000a032+bank);
   }
  };
  command(t,'#LISTSFI',/LASTBASE/);
  assert.ok(hits>0 && extension>0);
  for(const [at,source,size] of [[22,2612,4],[3010,2616,4],[3976,2600,12]]){
   const start=0x6c000+bank*4096+source;
   assert.ok(pack.subarray(start,start+size).equals(t.director.process.terminal.subarray(at,at+size)));
  }
  console.log(name,hits,'instructions in segment 33,',extension,'in Director extension',bank);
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
// Damage only the first user's gate record on a disposable pack.
const damaged=Buffer.from(pack);
damaged[0x6c000+2608]^=1;
const bad=cold(damaged);
await assert.rejects(bad.login('GUEST1'),/Page transfer failed/);
writeFileSync(dir+'resident-pair.disc',pack);
