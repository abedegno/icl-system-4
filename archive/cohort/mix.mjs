// A local ordering of the published command proportions. Neither the
// application bodies nor the think times of the original ERTE are known.
import {boot,each,login} from './six.mjs';
import {meter,program} from '../figure7/trial.mjs';
import assert from 'node:assert/strict';
const m=boot();login(m);
const overlap=process.argv.includes('--advance');
const hardware={requests:{},wait:0,drain:0,busy:0,peak:0};
for(const name of ['wait','request','drain']){
 const d=m.drums,original=d[name].bind(d);
 d[name]=(...args)=>{
  if(name==='request'){
   const kind=args[1];
   hardware.requests[kind]=(hardware.requests[kind]??0)+1;
   hardware.peak=Math.max(hardware.peak,d.pending.length+1+Number(!!d.active));
  }else{
   hardware[name]++;
   if(name==='drain'&&(d.active||d.pending.length))hardware.busy++;
  }
  return original(...args);
 };
}
const measured=meter(m,overlap),counts=[0,0,0,0],cpu=[0,0,0,0,0],p1ByBurst=[0,0,0,0];
let wait=0,total=0,steps=0;
function issue(type,lines,count=true){
 const r=measured(()=>m.lines(...lines));
 if(count)counts[type]+=lines.filter(Boolean).length;
 cpu.forEach((_,i)=>cpu[i]+=r.times[i]);
 p1ByBurst[type]+=r.times[1]; wait+=r.wait;total+=r.total;steps+=r.steps;
 return r.output;
}
const text=Array.from({length:11},(_,i)=>'ABCD EFGH IJK'.slice(0,i<8?13:12));
assert.equal(text.join('').length,140);
const sizes=[50,100,125,175,925],cycles=[23,21,25,42,41];
function edit(file,sources){
 const decks=sources.map(s=>['EDIT('+file+')',...s,'.']);
 for(let i=0;i<Math.max(...decks.map(d=>d.length));i++){
  const output=issue(0,decks.map(d=>d[i]??null),i===0);
  for(const [j,d] of decks.entries())if(i===d.length-1)assert.equal(output[j],'SAVED\nCOMMAND:');
 }
}
edit('D',sizes.map(()=>text));
edit('S',sizes.map((s,i)=>program(s,cycles[i])));
const result=issue(1,each(i=>i===6?'FLIST':'IMP(S,O)'));
counts[1]--;counts[3]++;
assert.deepEqual(result.slice(0,5),sizes.map(()=>'SAVED\nCOMMAND:'));
assert.equal(result[5],'COMMAND:');
for(const n of [5,3]){
 const out=issue(2,Array(n).fill('RUN(O)'));
 for(let i=0;i<n;i++)assert.equal(out[i],' '+(sizes[i]-7)*cycles[i]+'\nCOMMAND:');
}
for(const n of [6,6,6,6,2]){
 const out=issue(3,Array(n).fill('FLIST'));
 for(let i=0;i<n;i++)assert.equal(out[i],i===5?'COMMAND:':'D\nO\nS\nCOMMAND:');
}
assert.deepEqual(counts,[10,5,8,27]);
assert.equal(cpu.reduce((x,y)=>x+y)+wait,total);
assert.equal(p1ByBurst.reduce((x,y)=>x+y),cpu[1]);
console.log(JSON.stringify({overlap,hardware,sizes,cycles,counts,p1ByBurst,cpu,wait,total,steps,share:100*cpu[1]/total},null,2));
