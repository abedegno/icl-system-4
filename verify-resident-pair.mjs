// Mount the guest-created RDU alongside a separate two-account file store.
import {readFileSync,writeFileSync} from 'node:fs';
import {q} from './docs/runq.js';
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
 assert.match(s.systemReads[9],/1496 bytes into 032A28/);
 assert.match(s.systemReads[10],/8192 bytes into 04E000/);
 for(let n=0;n<255;n++)assert.equal(mem.readUInt32BE(0x3b004+4*n),0x3c000+64*n);
 for(let n=0;n<23;n++)assert.equal(mem.readUInt32BE(0x39008+32*n),0x9000+4096*n);
 // Observe channel traffic only. P2 supplies the request and chooses a frame.
 const users=[],events=[],start=s.cpu.startDevice;
 const word=at=>mem.readUInt32BE(at);
 const saved=new Map(),prior=new Map(),recycled=new Set();
 assert.ok(mem.subarray(0x32000,0x32a28).every(b=>!b));
 s.cpu.startDevice=selector=>{
  if([288,289,290].includes(selector)){
   const slot=word(q('REQUEST'));
   if(selector!==290){
    if(prior.has(slot) && word(slot+4)!==0x4a000)recycled.add(prior.get(slot));
    if(word(slot+4)===0x4a000)prior.set(slot,word(slot));
    else prior.delete(slot);
   }
   if(word(slot+4)===0x4a000){
    assert.ok(slot>=0x39000 && slot<0x39000+23*32 && !(slot%32));
    const frame=word(slot+8);
    assert.ok(frame>=0x9000 && frame<0x20000);
    const owner=word(slot),offset=s.cpu.regs[4];
    const result=start(selector);
    assert.equal(result,0);
    const data=mem.subarray(0x7000,0x8000);
    if(selector===288)assert.ok(data.equals(sys.subarray(offset,offset+4096)));
    if(selector===290)saved.set(owner,Buffer.from(data));
    if(selector===289)assert.ok(saved.has(owner) && data.equals(saved.get(owner)));
    events.push({selector,owner,frame,offset});
    return result;
   }
  }
  return start(selector);
 };
 for(const name of order){
  const t=await s.login(name);
  users.push(t);
  let hits=0,extension=0;
  const bank=(name==='GUEST1'?0:2)+users.length-1;
  t.director.process.trace=pc=>{
   if(pc>=0x210000 && pc<end){
    hits++;
    assert.equal(word(0x3c128)>>>31,0);
    for(const at of [0x3c0e4,0x3c120,0x3c124])
     assert.equal(mem.readUInt32BE(at),0,'Director page exposed to BCIS');
   }
   if(pc>=0x4a000 && pc<0x4b000){
    extension++;
    assert.equal(mem.readUInt32BE(0x3c0e4),0x80009031);
    assert.equal(mem.readUInt32BE(0x3c120),0x8000804e);
    assert.equal(mem.readUInt32BE(0x3c124),0x8000904f);
    const entry=word(0x3c128),frame=entry&4095;
    assert.equal(entry,0x8000a000+frame);
    assert.ok(frame>=9 && frame<32);
    const slot=0x39000+32*(frame-9);
    assert.equal(word(slot),t.director.process.record);
    assert.equal(word(slot+4),0x4a000);
    assert.ok(mem.subarray(frame*4096,frame*4096+64).equals(pack.subarray(0x6c000+4096*bank,0x6c040+4096*bank)));
   }
  };
  command(t,'#LISTSFI',/LASTBASE/);
  assert.ok(hits>0 && extension>0);
  for(const [at,source,size] of [[22,2612,4],[3010,2616,4],[3976,2600,12]]){
   const start=0x6c000+bank*4096+source;
   assert.ok(pack.subarray(start,start+size).equals(t.director.process.terminal.subarray(at,at+size)));
  }
  const reads=events.filter(e=>e.owner===t.director.process.record && e.selector===288);
  assert.ok(reads.length>0);
  assert.ok(reads.every(e=>e.offset===0x6c000+4096*bank));
  console.log(name,hits,'instructions in segment 33,',extension,'in Director extension',bank);
  t.director.process.trace=undefined;
 }
 assert.equal(s.cpu.memory[s.indexFrames+slot+12],2);
 assert.ok(s.basefile.frame(second)!==undefined);
 for(const t of users){
  command(t,'IMP(HELLO,RESULT)','Compiled RESULT\n');
  command(t,'R(RESULT)',' 55\n');
 }
 for(const t of users){
  const ios=events.filter(e=>e.owner===t.director.process.record).map(e=>e.selector);
  const count=sel=>ios.filter(n=>n===sel).length;
  console.log('Director transfers',{rduReads:count(288),privateWrites:count(290),privateReads:count(289)});
  assert.ok(recycled.has(t.director.process.record),'No reuse of a Director frame');
  assert.equal(ios[0],288);
  const dirty=ios.indexOf(290);
  assert.ok(dirty>0 && ios.indexOf(289,dirty)>dirty);
  assert.ok(!ios.slice(dirty).includes(288));
 }
 for(const t of users){command(t,'QUIT');s.close(order[users.indexOf(t)]);}
 assert.equal(s.cpu.memory[s.indexFrames+slot+12],0);
 assert.ok(pack.subarray(0x6c000,0x70000).equals(sys.subarray(0x6c000,0x70000)));
}
// Damage only the second account's gate record on a disposable pack.
const damaged=Buffer.from(pack);
damaged[0x6c000+2*4096+2608]^=1;
const bad=cold(damaged);
await assert.rejects(bad.login('GUEST2'),/Page transfer failed/);
// A channel failure must release the claimed slot before P2 stops.
const broken=cold(pack),channel=broken.cpu.startDevice;
const ram=Buffer.from(broken.cpu.memory.buffer);
let failedSlot;
broken.cpu.startDevice=selector=>{
 if(selector!==288)return channel(selector);
 failedSlot=ram.readUInt32BE(q('REQUEST'));
 assert.equal(ram.readUInt32BE(failedSlot+4),0x4a000);
 return 1;
};
await assert.rejects(broken.login('GUEST1'),/Page transfer failed/);
assert.ok(failedSlot);
assert.equal(ram.readUInt32BE(failedSlot),0);
assert.equal(ram.readUInt32BE(0x3c128)>>>31,0);
writeFileSync(dir+'resident-pair.disc',pack);
