// Adams's timing envelope with local command decks. Time is device time.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Boot55} from '../../docs/781a/boot55.js';
import {format} from '../../docs/781a/cold.js';

const m=new Boot55(format(readFileSync('build/boot55/system.bin')));
const stations=Number(process.argv.find(x=>x.startsWith('--stations='))?.split('=')[1]??32);
assert.ok(Number.isInteger(stations)&&stations>=2&&stations<=55);
const second=1e9,settle=Math.max(480,10*stations),finish=settle+31*60;
const epoch=m.drums.now,clock=()=>(m.drums.now-epoch)/second;
function idle(t){
 m.waitUntil(Math.ceil(epoch+t*second)+1);
 m.set(2016,Math.floor(m.drums.now/second));
}
const records=Array.from({length:stations},(_,i)=>{
 const commands=['EDIT(S)','%BEGIN','WRITE('+(i+1)+',1)','%ENDOFPROGRAM','.','IMP(S,O)','RUN(O)','LIST(S)','RUN(O)','RUN(O)'];
 const reply=['>','>','>','>','SAVED\nCOMMAND:','SAVED\nCOMMAND:',' '+(i+1)+'\nCOMMAND:',
  '%BEGIN\nWRITE('+(i+1)+',1)\n%ENDOFPROGRAM\nCOMMAND:',' '+(i+1)+'\nCOMMAND:',' '+(i+1)+'\nCOMMAND:'];
 return {i,commands,reply,k:0,due:settle+(i*47)%105,sent:null};
});
for(const {i} of records){
 idle(i*10);
 assert.ok(Math.abs(clock()-i*10)<1e-6);
 const input=[];
 input[i]='USER'+String(i+1).padStart(2,'0');
 assert.equal(m.lines(...input)[i],'PASSWORD:');
 idle(clock()+5/2.5);
 input[i]='DEMO';
 assert.match(m.lines(...input)[i],/COMMAND:$/);
}
idle(settle);
const initial=m.cpu.steps,log=[],cost={...m.cost};
let inputs=0,outputs=0;
const io=m.io.bind(m);
m.io=()=>{
 const op=m.get(41024);
 if(op===1)inputs++;
 if(op===4)outputs++;
 io();
};
let arrivals=0,commands=0,turns=0;
function poll(running=false){
 const now=clock();
 const lines=[];
 for(const u of records){
  const {i}=u;
  if(u.sent!==null&&m.get(65632+128*i)===1&&!m.get(m.port(i))&&m.output[i]){
   assert.equal(m.output[i],u.reply[u.k]);
   log.push([i+1,u.k,u.sent,now]);
   if(log.length%32===0)console.error("Replies",log.length,now);
   u.k++;
   u.sent=null;
   const next=u.commands[u.k];
   const pause=[7,8,9].includes(u.k)?480:6;
   u.due=next?Math.round((now+pause+(next.length+1)/2.5)*second)/second:Infinity;
  }
  if(u.sent===null&&u.due<=now&&now<finish){
   lines[i]=u.commands[u.k];
   u.sent=now;
   commands++;
   if(running)arrivals++;
   m.output[i]='';
  }
 }
 if(!lines.length)return false;
 m.input(lines);
 if(running)m.set(55020,1);
 return true;
}
m.pollStations=()=>poll(true);
while(clock()<finish){
 if(poll()){
  m.run();
  turns+=m.drums.history.length;
 }else{
  assert.ok(records.every(u=>u.sent===null),'Unanswered station');
  idle(Math.min(finish,...records.map(u=>u.due)));
 }
}
assert.equal(log.length,stations*10);
assert.ok(arrivals>0);
const user=(m.cost.virtual-cost.virtual)/second,supervisor=(m.cost.supervisor-cost.supervisor)/second;
const duration=clock()-settle;
const responses=log.map(r=>r[3]-r[2]).sort((a,b)=>a-b);
console.log(JSON.stringify({stations,settle,finish,commands,arrivals,turns,inputs,outputs,user,supervisor,duration,
 p95:responses[Math.ceil(.95*responses.length)-1],steps:m.cpu.steps-initial,
 peak:m.peak,shared:m.shared,maxResponse:Math.max(...log.map(r=>r[3]-r[2])),log}));

// Local operating orders. The published observation periods do not fix
// shift times. Deliver each idle second to the waiting Supervisor.
if(process.argv.includes('--day')){
 const {start,finish:close}=await import('../../docs/781a/boot55-backup.js');
 m.pollStations=null;
 const event=name=>console.log(name,clock(),m.cpu.steps,m.get(63368),m.get(63340));
 event('Day');
 const send=(n,s)=>m.lines(...Array(n).fill(s)).slice(0,n);
 const shift=t=>{
  assert.ok(clock()<t);
  idle(t);
  assert.ok(Math.abs(clock()-t)<1e-6);
 };
 shift(9*3600);
 assert.ok(send(7,'CHERISH(S)').every(s=>s==='COMMAND:'));
 start(m,true);
 assert.ok(send(7,'IMP(S,O)').every(s=>s==='SAVED\nCOMMAND:'));
 close(m);
 event('Evening weekly');
 for(const cmd of ['EDIT(J)','IMP(S,O)','RUN(O)','.','DETACH(J)','FINDJOB','LOGOUT']){
  const replies=send(7,cmd);
  if(cmd==='LOGOUT')assert.ok(replies.every(s=>s==='DETACHED\n'));
 }
 shift(15*3600);
 m.operator('NIGHT');
 assert.equal(m.get(63368),6);
 assert.equal(m.get(63364),0);
 event('Night');
 shift(18*3600);
 start(m,false);
 assert.equal(m.lines(...Array(31),'RUN(O)')[31],' 32\nCOMMAND:');
 assert.equal(close(m).length,2);
 event('Daily');
 shift(23*3600);
 m.lines(...Array.from({length:7},(_,i)=>'USER0'+(i+1)));
 send(7,'DEMO');
 send(7,'LIST(JOBOUT)').forEach((out,i)=>assert.ok(out.endsWith(' '+(i+1)+'\nCOMMAND:')));
 shift(86400);
 event('Next day');
}
