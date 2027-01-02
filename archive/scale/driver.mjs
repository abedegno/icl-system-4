// Cross-machine fixture. SIMH assembles and runs script.s. The transport
// between terminal lines is local, without assumptions about wire framing.
import {Scale,name,execute} from '../../docs/781a/scale.js';
import {gate} from './gate.mjs';
import assert from 'node:assert/strict';
assert.throws(()=>gate([['COMMAND:','PASSWORD:','IMP']]),/rejected prompt/);
const stagger=process.argv.includes('--stagger');
const small=process.argv.includes("--small");
const ids=Array.from({length:stagger?32:16},(_,i)=>i+1),m=new Scale(ids.length,small?{core:137,drums:2}:{});
m.open(ids);
const log=[];
let prior;
function elapse(seconds){
 m.drums.advance(seconds*1e9);
 m.set(2016,Math.floor(m.drums.now/1e9));
}

for(const [prompt,send] of [['SYSTEM NAME:',name],['PASSWORD:','DEMO'],['COMMAND:','FLIST'],['S COMMAND:','IMP'],['>','%BEGIN'],['>',i=>'WRITE('+i+',1)'],['>','%ENDOFPROGRAM'],['>','.']]){
 if(stagger&&prompt==='PASSWORD:')continue;
 const replies=prior??m.replies();prior=null;
 const lines=gate(ids.map((i,j)=>[prompt,replies[j],typeof send==='string'?send:send(i)]));
 const chars=lines.map(s=>s.length+1);
 // Sensitivity only. The report supplies means, not a station trace.
 if(stagger&&prompt==='SYSTEM NAME:'){
  const start=m.drums.now,times=[];
  prior=[];
  for(let j=0;j<ids.length;j++){
   const gap=(start+j*10e9-m.drums.now)/1e9;
   assert.ok(gap>=0);elapse(gap);
   times.push((m.drums.now-start)/1e9);
   const event=[];event[j]=lines[j];m.send(event);
   const challenge=m.replies()[j];
   event[j]=gate([['PASSWORD:',challenge,'DEMO']])[0];
   elapse((event[j].length+1)/2.5);
   m.send(event);
   prior.push(m.replies()[j]);
  }
  log.push({prompt,times});continue;
 }
 const delay=(stagger?Math.max(0,12/2):12)+Math.max(...chars)/2.5;
 elapse(delay);
 const t=m.drums.now;
 m.send(lines);
 log.push({prompt,characters:chars.reduce((a,b)=>a+b),delay,responseNs:m.drums.now-t});
}
const answers=execute(m.objects());assert.deepEqual(answers,ids);
if(small){
 assert.equal(m.real,1024);
 assert.ok(m.transfers.every(r=>r.device!==290));
 assert.ok(m.held<=137);
}
console.log(JSON.stringify({core:m.get(41012),real:m.real,pseudo:m.pseudo,peak:m.peak,log,answers},null,2));
