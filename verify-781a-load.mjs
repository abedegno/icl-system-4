// External observers only. Do not change the guest clock or scheduling policy.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {Cold,format} from './docs/781a/cold.js';
import {instructionNs} from './docs/meter.js';
import {request,panel} from './docs/781a/unit-record.js';
import {startBackup,finishBackup} from './docs/781a/online.js';
import {accounts} from './docs/781a/accounts.js';
const hash=s=>createHash('sha256').update(s).digest('hex');
const image=readFileSync('build/781a/day.bin');
const source=i=>['%BEGIN','%INTEGER X','X=0',...Array(8).fill('X=X+1'),'WRITE(X+'+i+',1)','%ENDOFPROGRAM'];
const clock=()=>Date.UTC(1974,0,15,22);
function trial(n,terminal,tape){
 const m=new Cold(format(image),clock);
 for(let i=1;i<=n;i++){
  for(const l of ['GUEST'+i,'DEMO','EDIT(S)',...source(i),'.','CHERISH(S)','EDIT(J)','IMP(S,O)','RUN(O)','.','DETACH(J)','LOGOUT'])m.lines(l);
 }
 if(terminal){m.lines('GUEST6');m.lines('DEMO');}
 assert.equal(panel(m).jobs.length,n);
 const {cpu,drums}=m,start=cpu.steps,epoch=drums.now;
 const ns=[0,0,0,0,0],ops={},turns=Array(n).fill(0),devices={},completed={},latency=[];
 let depth=0,interruptNs=0;
 const shared=new Set(),waits=[],started=Array(n).fill(null);

 let maxBusy=0;
 const step=cpu.step.bind(cpu),issue=drums.request.bind(drums),io=m.io.bind(m);
 cpu.step=()=>{
   const state=cpu.state,count=cpu.steps;
   step();
   if(cpu.steps!==count){
     const cost=instructionNs(cpu.opcode,cpu.operandByte);
     ns[state]+=cost;
     if(state===3)interruptNs+=cost;
   }
 };
 drums.request=(site,kind,fn)=>{
   const key=((site-1)>>9)+'-'+kind;
   devices[key]=(devices[key]??0)+1;
   issue(site,kind,fn);
   depth=Math.max(depth,drums.pending.length+Number(!!drums.active));
 };
 m.io=()=>{
   const s=40960,op=m.get(s+64),p=m.get(s+68),slot=m.get(s+72);
   const id=(p-65536)/2176,dirty=m.get(slot+12)&1;
   const key=['','discRead','drumRead',dirty?'dirty':'stage','checkpoint','move'][op];
   ops[key]=(ops[key]??0)+1;
   if(op>=2&&m.get(slot+4)>1536)ops.overflow=(ops.overflow??0)+1;
   if(id>=0&&id<n&&(!(terminal&&n===6&&id===5)||m.get(p+8)===1)&&(op<3||op===3&&dirty))turns[id]++;
   io();
   maxBusy=Math.max(maxBusy,m.busyFrames.size);
   assert.ok(drums.pending.length<=2048);
 };
 assert.equal(drums.pending.length,0);
 assert.ok(!drums.active);
 request(m,{action:'night',lines:terminal?[n===6?'STOP':'METER']:[]});
 if(tape)startBackup(m,true,1,null);
 for(const _ of m.slices(10000)){
   for(let i=0;i<n;i++){
     const p=65536+i*2176;
     if(m.get(p)===1){
       started[i]??=cpu.steps;
     }else if(started[i]!==null){
       waits.push([i+1,cpu.steps-started[i]]);
       started[i]=null;
     }
   }
 }
 if(tape)finishBackup(m);
 if(terminal)assert.match(m.output[0],n===6?/SYSTEM NAME:/:/CPU=/);
 assert.ok(panel(m).jobs.every(j=>j.rc===0&&j.state===3));
 for(const {drum,kind} of drums.history){
   const key=drum+'-'+kind;
   completed[key]=(completed[key]??0)+1;
 }
 assert.deepEqual(devices,completed);
 const jobs=accounts(m).filter(r=>r.serial&&r.kind===1).sort((a,b)=>a.owner-b.owner);
 assert.equal(jobs.length,n);
 for(let i=1;i<=n;i++){
   const t=m.trace.filter(t=>t.id===i&&t.ownerJob);
   const cats=t.filter((v,k)=>!k||v.category!==t[k-1].category);
   for(const [k,v] of cats.entries())if(k&&v.reason>=1&&v.reason<=4)
     assert.equal(m.get(41216+48*cats[k-1].category+20+4*v.reason),v.category);
   if(n===6&&!tape)assert.deepEqual(cats.map(v=>v.category),[1,17,20]);
   assert.equal(jobs[i-1].turns,turns[i-1]);
   latency.push({first:t[0].step-start,last:t.at(-1).step-start,peak:Math.max(...t.map(v=>v.held)),
    maxGap:Math.max(...t.slice(1).map((v,k)=>v.step-t[k].step)),cats:cats.map(v=>[v.category,v.reason]),
    charged:jobs[i-1].turns,observed:turns[i-1]});
 }
 const elapsed=drums.now-epoch,wait=elapsed-ns[1],supervisor=ns[2]+ns[3]+ns[4];
 for(const t of m.trace)if(t.compilerRefs>1&&t.compiler)shared.add(t.compiler);
 const result={maxBusy,shared:[...shared],queueSteps:turns.map((_,i)=>waits.filter(w=>w[0]===i+1).reduce((sum,w)=>sum+w[1],0)),n,terminal,tape,warmup:start,steps:cpu.steps-start,ns,interruptNs,elapsed,wait,model:elapsed+supervisor,
  peak:Math.max(...m.trace.map(t=>t.resident)),depth,devices,ops,interrupts:m.channel.interrupts,latency};
 assert.ok(wait>=0);
 assert.equal(ns[1]+supervisor+wait,result.model);
 cpu.step=step;m.io=io;drums.request=issue;
 result.outputs=[];
 if(terminal&&n<6)m.lines("LOGOUT");
 for(let i=1;i<=n;i++){
   m.lines('GUEST'+i);m.lines('DEMO');
   const line=m.lines('RUN(O)')[0];
   assert.equal(line,' '+(8+i)+'\nCOMMAND:');
   result.outputs.push(hash(line));
   m.lines('LOGOUT');
 }
 console.log(JSON.stringify(result));
 return result;
}
console.log(JSON.stringify({image:hash(image),sources:Array.from({length:6},(_,i)=>hash(source(i+1).join('\n')+'\n'))}));
if(process.argv.includes('--handoff'))trial(6,true,false);
else for(const n of [6,1,2,3,4,5]){
 const a=trial(n,false,false);
 assert.deepEqual(trial(n,false,false),a);
 if(n<6)trial(n,true,false);
 else {trial(n,false,true);trial(6,true,false);}
}
