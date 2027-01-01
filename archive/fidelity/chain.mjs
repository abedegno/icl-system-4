// Experimental control flow only. P2 retains the phase and verifies each
// commit. On failure return to the operator without starting another phase.
import assert from 'node:assert/strict';
export function chain(source){
 const start='\n rescue=0\n',end=' say("PACK READY") %if phase=5\n';
 for(const mark of [start,end])assert.equal(source.split(mark).length,2);
 return source.replace(start,'\nagain:'+start).replace(end,end+' ->again %if phase#5 %and a="ALL"\n');
}
