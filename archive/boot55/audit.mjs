import assert from 'node:assert/strict';

// Reconcile the control records with the live System 4 tables at dispatch.
export function inspect(m,p){
 const roots=new Set(),rows=new Set(),code=new Map();
 const queued=new Set();
 for(let priority=1;priority<=5;priority++){
  let last=0;
  for(let r=m.get(64720+4*priority);r;r=m.get(64800+4*((r-65536)/128))){
   assert.ok(r>=65536&&r<=72960&&r%128===0&&!queued.has(r));
   queued.add(r);
   assert.equal(m.get(r),1);
   assert.equal(m.get(41216+48*m.get(r+4)+4),priority);
   if(last)assert.ok(m.get(last+16)<m.get(r+16));
   last=r;
  }
  assert.equal(m.get(64740+4*priority),last);
 }
 let peak=0;
 for(let i=0;i<59;i++){
  const proc=65536+128*i,t=m.get(60000+4*i);
  assert.equal(queued.has(proc),m.get(proc)===1);
  assert.equal(!!t,m.get(proc)>=2);
  if(!t)continue;
  assert.ok(t>=188416&&t<199168&&(t-188416)%768===0);
  assert.equal(m.get(t+708),proc);
  assert.ok(!roots.has(t));
  roots.add(t);
  for(let a=t;a<t+640;a+=4){
   const row=m.get(a);
   if(row===t+640)continue;
   assert.ok(row>=199168&&row<217088&&row%64===0&&!rows.has(row));
   rows.add(row);
  }
  for(let slot=m.get(60512+4*i)+16;slot<=m.get(60256+4*i);slot+=16){
   const frame=m.get(slot+8),n=m.get(slot);
   if(!frame)continue;
   if(proc===p)assert.ok(!m.busyFrames.has(frame),'Dispatch with pending DMA');
   const entry=m.get(m.get(t+4*(n>>4))+4*(n&15));
   assert.equal(entry&4095,frame>>12);
   const shared=n>=1000&&n<=1026||n>=48&&n<=50;
   if(proc===p){
    assert.ok(frame>=55*4096&&frame<1048576&&frame%4096===0);
    // Inspect both word banks in all eight blocks, since ISK ORs marker bits.
    const at=frame/256;
    for(let j=at;j<at+16;j++)assert.equal(m.cpu.store.keys[j]>>>4,shared?3:2);
   }
   if(!shared)continue;
   if(!code.has(n))code.set(n,{frame,users:0});
   const page=code.get(n);
   assert.equal(frame,page.frame);
   page.users++;
   if(n>=1000)peak=Math.max(peak,page.users);
  }
 }
 for(const [n,page] of code)assert.equal(m.get(44200+4*(n>=1000?n-999:n-20)),page.users);
 for(let row=m.get(63356);row;row=m.get(row)){
  assert.ok(row>=199168&&row<217088&&row%64===0&&!rows.has(row));
  rows.add(row);
 }
 assert.equal(rows.size,280);
 return peak;
}

// Local selector model. Check recorded transfers before the next CPU run.
export function checkSelector(m){
 let last=0;
 for(const {begin,end,drum,sector,site} of m.drums.history){
  assert.ok(begin>=last);
  assert.equal(end-begin,5000000);
  assert.equal((begin+m.drums.phases[drum])%20000000,5000000*sector);
  assert.equal(sector,(site-1)&3);
  assert.equal(drum,(site-1)>>9);
  last=end;
 }
 assert.ok(last<=m.drums.now);
}
