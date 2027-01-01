// Observe adjacent completions without changing the selector or clock.
import assert from 'node:assert/strict';
export function windows(history){
 const counts={pages:history.length,adjacent:0,sameTrack:0,switch:0,otherDrum:0};
 let previous;
 for(const event of history){
  assert.equal(event.end-event.begin,5000000);
  if(previous){
   const gap=event.begin-previous.end;
   assert.ok(gap>=0);
   if(gap===0){
    counts.adjacent++;
    if(previous.drum!==event.drum)counts.otherDrum++;
    else if(((previous.site-1)>>2)===((event.site-1)>>2))counts.sameTrack++;
    else counts.switch++;
   }
  }
  previous=event;
 }
 assert.equal(counts.adjacent,counts.sameTrack+counts.switch+counts.otherDrum);
 return counts;
}
