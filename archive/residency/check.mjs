// Read only. Reconstruct the earlier flat map from descriptors, ignoring
// the resident root, row allocator, pending slot and high-water hints.
import assert from 'node:assert/strict';
export function check(m){
 const read=a=>m.get(a),p=read(41060),id=read(p+124),domain=read(p+120),master=read(p+136);
 const word=m.cpu.scratch[0]>>>0,t=word&0xffffff;
 assert.equal(word>>>24,223);
 if(m.cohort){
  assert.ok([36,37,38].includes(t/4096));
  assert.equal(read(t+972),p);
 }else if(m.pooled){
  assert.ok([50,51,52,253].includes(t/4096));
  assert.equal(read(t+972),p);
 }else assert.equal(t,[0,50,51,52,244,245,246,247,248,249,250,253][id]*4096);
 assert.equal(read(t+960),domain+1);
 assert.equal(read(t+968),0);
 const expected=new Map();
 if(domain===1){expected.set(16,13);expected.set(32,master>>>12)}
 let count=1;
 for(let a=p+144;a<=p+2160;a+=16){
  const frame=read(a+8)>>>12;
  if(!frame)continue;
  count++;
  let n=read(a);
  if(m.cohort)assert.ok(frame===39||(frame>=50&&frame<=250&&frame!==53));
  else assert.ok(frame>=75&&frame<=(m.pooled?250:243));
  assert.ok(!m.busyFrames.has(frame<<12));
  if(domain>=2){
   if([512,516,528,529].includes(n))continue;
   n=new Map([[2344,512],[2347,516],[2345,528],[2346,529]]).get(n)??n;
  }
  if(n>=512||domain===1)expected.set(n,frame);
 }
 assert.equal(count,read(p+20));
 if(id===1&&domain===0){expected.set(2500,29);expected.set(2501,28)}
 if(id>=8&&id<=10){expected.set(16,22+2*(id-8));expected.set(17,23+2*(id-8))}
 if(id===7){
  if(m.cohort)for(let i=0;i<6;i++)expected.set(140+5*i,30+i);
  else for(let i=0;i<30;i++)expected.set(140+i,(i<10?30:44)+i);
  for(let i=0;i<5;i++)expected.set(20+i,40+i);
 }
 if(m.cohort&&id<=6&&domain===0)expected.set(2480,29+id);
 else if((id<=6||id===11)&&domain===0)
  for(let i=0;i<5;i++)expected.set(2480+i,[0,30,35,54,59,64,69,0,0,0,0,40][id]+i);
 const rows=new Set();
 for(let i=0;i<16;i++)assert.equal(read(t+896+4*i),0);
 let actual=0;
 for(let i=0;i<224;i++){
  const row=read(t+4*i);
  if(row===t+896)continue;
  assert.ok(row>=t+1024&&row<t+4032&&!(row&63));
  assert.ok(!rows.has(row));
  rows.add(row);
  for(let j=0;j<16;j++){
   const entry=read(row+j*4);
   if(!entry)continue;
   const n=i*16+j;
   assert.ok(expected.has(n),'unexpected page '+n+' user '+id+' domain '+domain);
   assert.equal(entry,0x80000000+j*4096+expected.get(n));
   actual++;
  }
 }
 assert.equal(actual,expected.size);
 assert.equal(read(t+964),t+1024+rows.size*64);
 for(const [n,f] of m.cpu.paging.cache)assert.equal(expected.get(n),f>>>12,'stale associative cell');
 return {id,domain,count,rows:rows.size,actual};
}
export const observed=Base=>class extends Base{
 slices(...args){
  const it=super.slices(...args);
  if(!this.observations){
   const stats=this.observations={dispatches:0,maxRows:0,entries:0,domains:{},cells:0,refresh:0,reuse:0,sameRootRefresh:0,retained:0,added:0,unchanged:0};
   const {cpu}=this,step=cpu.step.bind(cpu);
   const snapshots=new Map();
   let prior,refresh=false;
   cpu.step=()=>{
    if(cpu.state===2&&cpu.pc===36864+2700){
     refresh=true;stats.refresh++;
     if(prior===this.get(1988))stats.sameRootRefresh++;
    }
    if(cpu.state===2&&cpu.pc===36864+2426){
     const r=check(this);
     const root=cpu.scratch[0]&0xffffff;
     const pages=new Map();
     for(let i=0;i<224;i++){
      const a=this.get(root+i*4);
      if(a===root+896)continue;
      for(let j=0;j<16;j++){
       const word=this.get(a+j*4);
       if(word)pages.set(16*i+j,word);
      }
     }
     if(!refresh){
      const old=snapshots.get(root);
      assert.ok(old);
      for(const [n,v] of old)assert.equal(pages.get(n),v);
      assert.ok(pages.size<=old.size+1);
      if(pages.size>old.size)stats.added++;else stats.unchanged++;
     }
     if(refresh||prior!==root)assert.equal(cpu.paging.cache.size,0);
     snapshots.set(root,pages);
     refresh=false;
     if(root===prior)stats.reuse++;
     if(cpu.paging.cache.size)stats.retained++;
     prior=root;
     stats.dispatches++;stats.entries+=r.actual;
     stats.cells+=cpu.paging.cache.size;
     stats.maxRows=Math.max(stats.maxRows,r.rows);
     stats.domains[r.id+'/'+r.domain]=(stats.domains[r.id+'/'+r.domain]??0)+1;
    }
    step();
   };
  }
  return it;
 }
};
