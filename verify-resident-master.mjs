// Only the guest writes the maps and chooses when to transfer them.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DiscMachine} from './archive/toal78/disc.mjs';
import {command} from './archive/newcli/test-disc.mjs';
import {indexPage,descriptor} from './archive/toal78/index78.mjs';
const pack=readFileSync('build/late-sysgen/resident-pair.disc');
const index=indexPage(pack,0),base=descriptor(index,'LASTBASE');
const cold=()=>new DiscMachine(pack,{wide:true,libraries:true,resident:true});
const s=cold(),cpu=s.cpu,mem=Buffer.from(cpu.memory.buffer);
const channel=cpu.startDevice,transfers=[[],[]];
cpu.startDevice=n=>{
 if(n!==297 && n!==298)return channel(n);
 const reader=(cpu.regs[4]-0xa000)/4096;
 assert.ok(reader===0 || reader===1);
 assert.equal(cpu.state,2);
 assert.equal(cpu.regs[5],0x34000+4096*reader);
 transfers[reader].push(n);
 return channel(n);
};
const users=[await s.login('GUEST1'),await s.login('GUEST2')];
const saved=i=>Buffer.from(s.disc.slice(0xa000+4096*i,0xb000+4096*i));
for(const [i,t] of users.entries()){
 const job=t.director.process,r=job.record;
 const other=saved(1-i);
 assert.deepEqual(transfers[i].slice(0,2),[298,297]);
 for(let j=0;j<5;j++){
  transfers[i].length=0;
  const old=saved(i),period=old.readUInt32BE(64);
  // A bit for page 4095 cannot arise in this relocated address space.
  // Leave it in the expired period to detect failure to clear on reuse.
  s.disc[0xa000+i*4096+2048+512*(period%4)+511]|=1;
  assert.equal(old.readUInt32BE(520),0xa000+i*4096);
  assert.equal(old.readUInt32BE(524),0x6c000);
  assert.equal(old.readUInt32BE(640),index.readUInt16BE(base+22)*4096);
  assert.equal(old.readUInt32BE(644),index.readUInt16BE(base+16)*4096);
  assert.ok(old.subarray(128,240).equals(mem.subarray(r+8,r+120)));
  assert.ok(old.subarray(256,368).some(Boolean));
  // Lose both the master frame and the queued GPR/FP copy. Check the
  // scratch pad before P1 executes its first instruction on return.
  mem.fill(0,0x34000+i*4096,0x35000+i*4096);
  mem.fill(0xa5,r+24,r+120);
  const step=cpu.step;
  let resumed=false;
  cpu.step=function(){
   if(!resumed && this.state===1){
    resumed=true;
    for(let k=0;k<16;k++)assert.equal(this.scratch[96+k]>>>0,old.readUInt32BE(144+4*k));
    assert.ok(mem.subarray(r+24,r+120).equals(old.subarray(144,240)));
   }
   return step.call(this);
  };
  try{command(t,'#LISTSFI',/LASTBASE/);}finally{cpu.step=step;}
  assert.ok(resumed);
  assert.deepEqual(transfers[i],[297,298]);
  const next=saved(i),slot=period%4;
  assert.equal(next.readUInt32BE(64),period+1);
  assert.equal(next.readUInt32BE(68),2048+512*slot);
  assert.equal(next[2048+512*slot+511]&1,0);
  for(let k=0;k<4;k++){
   const start=2048+k*512;
   if(k!==slot)assert.ok(next.subarray(start,start+512).equals(old.subarray(start,start+512)));
   else assert.ok(next[start+6]&8,'Shared Director page 52 missing');
  }
  assert.ok(saved(1-i).equals(other));
 }
 console.log('Reader',i,'restored five disc contexts and wrapped the history ring');
}
for(const op of [297,298]){
 const b=cold(),start=b.cpu.startDevice;
 b.cpu.startDevice=n=>n===op?1:start(n);
 await assert.rejects(b.login('GUEST1'),/Page transfer failed/);
 assert.equal(b.systemPageReads,0);
}
// A successful channel command must not admit the other user's page.
const mixed=cold(),transfer=mixed.cpu.startDevice;
mixed.cpu.startDevice=n=>{
 const rc=transfer(n);
 if(n===297 && !rc)mixed.cpu.memory[mixed.cpu.regs[5]+47]^=1;
 return rc;
};
await assert.rejects(mixed.login('GUEST1'),/Page transfer failed/);
assert.equal(mixed.systemPageReads,0);
