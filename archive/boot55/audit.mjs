import assert from 'node:assert/strict';

// Reconcile the control records with the live System 4 tables at dispatch.
export function inspect(m,p){
 const roots=new Set(),rows=new Set(),code=new Map();
 let peak=0;
 for(let i=0;i<56;i++){
  const proc=65536+128*i,t=m.get(60000+4*i);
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
   if(n<1000||n>1026)continue;
   if(proc===p)assert.equal(m.cpu.store.storageKey(frame)>>>4,3);
   if(!code.has(n))code.set(n,{frame,users:0});
   const page=code.get(n);
   assert.equal(frame,page.frame);
   peak=Math.max(peak,++page.users);
  }
 }
 for(const [n,page] of code)assert.equal(m.get(44200+4*(n-999)),page.users);
 for(let row=m.get(63356);row;row=m.get(row)){
  assert.ok(row>=199168&&row<217088&&row%64===0&&!rows.has(row));
  rows.add(row);
 }
 assert.equal(rows.size,280);
 return peak;
}
