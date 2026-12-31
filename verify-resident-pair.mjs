// Mount the guest-created RDU alongside a separate two-account file store.
import {readFileSync,writeFileSync} from 'node:fs';
import {volume} from './docs/terminal-volume.js';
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
 assert.match(s.systemReads[9],/5592 bytes into 032A28/);
 assert.match(s.systemReads[10],/8192 bytes into 04E000/);
 for(let n=0;n<255;n++)assert.equal(mem.readUInt32BE(0x3b004+4*n),0x3c000+64*n);
 for(let n=0;n<23;n++)assert.equal(mem.readUInt32BE(0x39008+32*n),0x9000+4096*n);
 // Observe channel traffic only. P2 supplies the request and chooses a frame.
 const users=[],events=[],start=s.cpu.startDevice;
 const word=at=>mem.readUInt32BE(at);
 let generation=0;
 const saved=new Map(),prior=new Map(),recycled=new Set();
 assert.ok(mem.subarray(0x32000,0x32a28).every(b=>!b));
 s.cpu.startDevice=selector=>{
  if([288,289,290].includes(selector)){
   const slot=word(q('REQUEST'));
   if(selector!==290){
    if(prior.has(slot) && word(slot+4)!==0x24000)recycled.add(prior.get(slot));
    if(word(slot+4)===0x24000)prior.set(slot,word(slot));
    else prior.delete(slot);
   }
   if(word(slot+4)===0x34000){
    for(let i=0;i<23;i++)assert.notEqual(word(0x39000+i*32),0x4100,'Duplicate shared Director');
    assert.equal(selector,288,'Code must never be privately written or read');
    assert.equal(s.cpu.regs[4],0x6c000);
    generation++;
   }
   if(word(slot+4)===0x24000){
    assert.ok(slot>=0x39000 && slot<0x39000+23*32 && !(slot%32));
    const frame=word(slot+8);
    assert.ok(frame>=0x9000 && frame<0x20000);
    const owner=word(slot),offset=s.cpu.regs[4];
    const result=start(selector);
    assert.equal(result,0);
    const data=mem.subarray(0x7000,0x8000);
    assert.notEqual(selector,288);
    if(selector===290)saved.set(owner,Buffer.from(data));
    if(selector===289 && saved.has(owner))assert.ok(data.equals(saved.get(owner)));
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
    assert.equal(word(0x3c080),0);
    assert.equal(word(0x3c090)>>>31,0);
    if(hits===1)for(const at of [0x20000,0x24000])
     assert.throws(()=>s.cpu.paging.guard(at,false),/Protected Director/);
    assert.equal(word(0x3c0d0)>>>31,0);
    for(const at of [0x3c0e4,0x3c120,0x3c124])
     assert.equal(mem.readUInt32BE(at),0,'Director page exposed to BCIS');
   }
   if(pc>=0x34000 && pc<0x35000){
    if(!extension)assert.throws(()=>s.cpu.paging.guard(pc,true),/Read-only Director/);
    if(!extension){
     assert.equal(word(0x3c080),0x80000034+users.length-1);
     for(let page=1;page<16;page++)if(page!==4){
      assert.equal(word(0x3c080+4*page),0);
      assert.throws(()=>s.cpu.paging.guard(0x20000+4096*page,false),/Unallocated master/);
     }
    }
    extension++;
    assert.equal(mem.readUInt32BE(0x3c0e4),0x80009031);
    assert.equal(mem.readUInt32BE(0x3c120),0x8000804e);
    assert.equal(mem.readUInt32BE(0x3c124),0x8000904f);
    const entry=word(0x3c0d0),frame=entry&4095;
    assert.equal(entry,0x80004000+frame);
    assert.ok(frame>=9 && frame<32);
    const slot=0x39000+32*(frame-9);
    assert.equal(word(slot),0x4100);
    assert.equal(word(slot+4),0x34000);
    assert.ok(mem.subarray(frame*4096,frame*4096+64).equals(pack.subarray(0x6c000,0x6c040)));
   }
  };
  command(t,'#LISTSFI',/LASTBASE/);
  assert.ok(hits>0 && extension>0);
  for(const [at,source,size] of [[22,2612,4],[3010,2616,4],[3976,2600,12]]){
   const start=0x6c000+source;
   assert.ok(pack.subarray(start,start+size).equals(t.director.process.terminal.subarray(at,at+size)));
  }
  console.log(name,hits,'instructions in segment 33,',extension,'in shared Director, template',bank);
  t.director.process.trace=undefined;
 }
 assert.equal(s.cpu.memory[s.indexFrames+slot+12],2);
 assert.ok(s.basefile.frame(second)!==undefined);
 for(const t of users){
  command(t,'IMP(HELLO,RESULT)','Compiled RESULT\n');
  command(t,'R(RESULT)',' 55\n');
 }
 for(const t of users)command(t,'USERLIB(LOCAL)','USERLIB LOCAL\n');
 // Queue both permission commands before dispatch. Require both traces to use the
 // same frame in the same read generation, with distinct live data pages.
 const samples=new Map();
 let shared=false;
 for(const [reader,t] of users.entries()){
  const d=t.director,job=d.process;
  const bank=(order[reader]==='GUEST1'?0:2)+reader;
  d.put(volume.symbols.LINE,new TextEncoder().encode('PERMITLIB(LOCAL,'+order[1-reader]+',RS)\n'));
  job.trace=pc=>{
   if(pc<0x34000 || pc>=0x35000 || !(word(0x3c090)>>>31))return;
   const frame=(word(0x3c0d0)&4095)*4096;
   const data=(word(0x3c090)&4095)*4096;
   const offset=0x6cf00+bank*64;
   const master=0x34000+4096*reader;
   assert.equal(word(0x3c080),0x80000000+master/4096);
   assert.ok(mem.subarray(master,master+40).equals(pack.subarray(offset,offset+40)));
   assert.equal(word(master+524),0x6c000);
   assert.equal(word(master+44),word(job.record+4));
   assert.ok(word(master+48)>0 && word(master+48)<=word(job.record+0x36000));
   assert.equal(word(0x3c128),0);
   assert.ok(mem.subarray(data,data+40).equals(pack.subarray(offset,offset+40)));
   assert.ok(mem.subarray(frame,frame+4096).equals(pack.subarray(0x6c000,0x6d000)));
   const prior=samples.get(1-reader);
   if(prior && prior.frame===frame && prior.generation===generation &&
     word(0x39000+32*(prior.data/4096-9))===prior.record &&
     word(0x39004+32*(prior.data/4096-9))===0x24000){
    assert.notEqual(prior.data,data);
    assert.notEqual(word(prior.data+40),word(data+40));
    if(!shared)console.log('Shared Director',frame.toString(16),'private',prior.data.toString(16),data.toString(16),'generation',generation);
    shared=true;
   }
   samples.set(reader,{frame,data,generation,record:job.record});
  };
  s.resumeTerminal(job);
 }
 while(users.some(t=>t.director.process.status==='ready'))assert.ok(s.runSlice());
 for(const t of users){
  t.director.process.trace=undefined;
  assert.equal(t.director.response().message,'');
 }
 assert.equal(generation,s.systemPageReads);
 assert.ok(generation>1,'Expected code eviction and reload');
 for(let i=0;i<2;i++){
  const idx=indexPage(pack,i);
  const start=s.indexFrames+4096*i;
  const current=mem.subarray(start,start+idx.length);
  const link=current.readUInt16BE(descriptor(current,'LOCAL')+20);
  assert.ok(link>=3200);
  assert.equal(current.readUInt16BE(link),0x8000+9-i);
 }
 assert.ok(shared,'No simultaneous shared code and private data');
 for(const t of users){
  const ios=events.filter(e=>e.owner===t.director.process.record).map(e=>e.selector);
  const count=sel=>ios.filter(n=>n===sel).length;
  console.log('Private transfers',{writes:count(290),reads:count(289)});
  assert.ok(recycled.has(t.director.process.record),'No reuse of a Director frame');
  assert.equal(ios[0],289);
  const dirty=ios.indexOf(290);
  assert.ok(dirty>0 && ios.indexOf(289,dirty)>dirty);
  assert.ok(!ios.slice(dirty).includes(288));
 }
 for(const t of users){command(t,'QUIT');s.close(order[users.indexOf(t)]);}
 assert.equal(s.cpu.memory[s.indexFrames+slot+12],0);
 assert.ok(pack.subarray(0x6c000,0x70000).equals(sys.subarray(0x6c000,0x70000)));
}
// Damage only the shared gate record on a disposable pack.
const damaged=Buffer.from(pack);
damaged[0x6c000+2608]^=1;
const bad=cold(damaged);
await assert.rejects(bad.login('GUEST2'),/Page transfer failed/);
// A channel failure must release the claimed slot before P2 stops.
const broken=cold(pack),channel=broken.cpu.startDevice;
const ram=Buffer.from(broken.cpu.memory.buffer);
let failedSlot;
broken.cpu.startDevice=selector=>{
 if(selector!==288)return channel(selector);
 failedSlot=ram.readUInt32BE(q('REQUEST'));
 assert.equal(ram.readUInt32BE(failedSlot+4),0x34000);
 return 1;
};
await assert.rejects(broken.login('GUEST1'),/Page transfer failed/);
assert.ok(failedSlot);
assert.equal(ram.readUInt32BE(failedSlot),0);
assert.equal(ram.readUInt32BE(0x3c0d0)>>>31,0);
writeFileSync(dir+'resident-pair.disc',pack);
