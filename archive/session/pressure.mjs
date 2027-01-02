import assert from 'node:assert/strict';
import {Session,media,clock} from './target.mjs';
const m=new Session(media(),clock);
m.lines('GUEST1','GUEST4');m.lines('DEMO','DEMO');m.operator('AUTO');
// Artificial unavailable positions. Never impersonate a process in the pseudo area.
const held=[];
for(let i=102;i<=1536;i++){
 const address=45052+4*i;
 if(!m.get(address)){m.set(address,1);held.push(address)}
}
m.set(40996,m.get(40996)+held.length);
let peak=0,moves=0,strict=false;
const io=m.io.bind(m);
m.io=()=>{
 peak=Math.max(peak,m.get(41068));
 if(m.get(41040)===2)strict=true;
 if(m.get(41024)===5)moves++;
 io();
};
for(const x of ['EDIT(S)','%BEGIN','WRITE(43,1)','%ENDOFPROGRAM','.','IMP(S,O)']){
 const r=m.lines(x,x);
 if(x.startsWith('IMP'))assert.deepEqual(r,Array(2).fill('SAVED\nCOMMAND:'));
}
console.log({peak,moves,strict,held:held.length,remaining:m.get(41068)});
// The reservation bypassed RELEASE. Invalidate the guest site search hint too.
assert.ok(m.get(31888)>1536&&m.get(31888)<=2048);m.set(31888,1);
for(const a of held){assert.equal(m.get(a),1);m.set(a,0)}
m.set(40996,m.get(40996)-held.length);
assert.deepEqual(m.lines('RUN(O)','RUN(O)'),Array(2).fill(' 43\nCOMMAND:'));
console.log({peak,moves,strict,remaining:m.get(41068)});
assert.ok(peak&&moves&&strict);
assert.equal(m.get(41068),0);
