// Separate sensitivity control from Adams, Figure 5.1 and preceding text.
// Transfer bytes at the usual instant. Hold notifications for prepages and
// writes until the chain finishes. Demand pages still unblock individually.
// The count is the existing device boundary. No historical interrupt code
// or 781A-specific inter-drum ordering is assumed.
import assert from 'node:assert/strict';
export function notifications(m){
 const d=m.drums,select=d.select.bind(d),request=d.request.bind(d);
 const held=[],stats={chains:0,deferred:0,earlyDemand:0};
 d.request=(site,kind,complete)=>{
  const proc=m.get(41028),async=m.get(41080)===0;
  request(site,kind,()=>{
   complete();
   if(async&&d.chain.length){
    if(kind==='demand')stats.earlyDemand++;
    else{
     m.set(proc+92,m.get(proc+92)+1);
     held.push(proc);
     stats.deferred++;
    }
   }
  });
 };
 d.select=()=>{
  select();
  if(!d.active||d.chain.length)return;
  const complete=d.active.complete;
  d.active.complete=()=>{
   complete();
   stats.chains++;
   for(const proc of held){
    const count=m.get(proc+92);
    assert.ok(count>0);
    m.set(proc+92,count-1);
   }
   held.length=0;
  };
 };
 return ()=>{
  assert.equal(held.length,0);
  assert.ok(!d.pending.length&&!d.active);
  return stats;
 };
}
