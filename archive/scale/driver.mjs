// Cross-machine fixture. SIMH assembles and runs script.s. The transport
// between terminal lines is local, without assumptions about wire framing.
import {Scale,name,execute} from '../../docs/781a/scale.js';
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const sim=process.env.PDP11||'build/toal78/layout/simh-master/BIN/pdp11';
const oct=x=>x.toString(8),labels={},code=[];
let pc=0o1000;
for(const row of readFileSync('archive/scale/script.s','ascii').split('\n')){
 let text=row.split(';')[0].trim();
 if(!text)continue;
 if(text.includes(':')){
  const [label,s]=text.split(':');labels[label]=oct(pc);text=s.trim();
 }
 code.push('d '+oct(pc)+' '+text);
 pc+=2+2*(text.split('#').length-1)+2*Number(text.includes('-1('));
}
function gate(records){
 assert.ok(records.length<=32);
 const input=records.map(([a,b,s])=>a+'\0'+s+'\0').join('');
 const reply=records.map(([a,b])=>b+'\0').join('');
 assert.ok(input.length<2048&&reply.length<2048);
 const load=(start,bytes)=>Array.from(bytes,(c,i)=>'d -b '+oct(start+i)+' '+oct(c.charCodeAt(0)));
 const length=records.reduce((n,[a,b,s])=>n+s.length+2,0);
 const commands=['set cpu 11/45','set cpu 56k','show cpu',...code.map(s=>s.replace(/@([a-z]+)/g,(_,id)=>labels[id])),
  'd 760 '+oct(records.length),'d 762 0',...load(0o2000,input),...load(0o6000,reply),
  'g 1000','e 762',...Array.from({length},(_,i)=>'e -b '+oct(0o12000+i)),'quit',''];
 const r=spawnSync(sim,['-q'],{input:commands.join('\n'),encoding:'utf8',timeout:30000});
 if(r.error)throw r.error;
 assert.equal(r.status,0);assert.match(r.stdout,/11\/45/);assert.match(r.stdout,/56KB/i);assert.match(r.stdout,/HALT instruction/);
 const out=[...r.stdout.matchAll(/^([0-7]+):\s+([0-7]+)$/gm)].map(a=>parseInt(a[2],8));
 assert.equal(out.length,length+1,r.stdout.slice(0,240));
 if(out.shift()!==0)throw Error('PDP-11 rejected prompt');
 return records.map(()=>{
  const n=out.shift();
  const line=String.fromCharCode(...out.splice(0,n));
  assert.equal(out.shift(),0);
  return line;
 });
}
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
