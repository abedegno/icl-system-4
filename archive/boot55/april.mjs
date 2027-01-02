// A reduced Table 6 workload. Synthetic IMP files, one cold boot per run.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Boot55} from '../../docs/781a/boot55.js';
import {format} from '../../docs/781a/cold.js';
const n=Number(process.argv[2]||28);
assert.ok([28,45,50].includes(n));
const m=new Boot55(format(readFileSync('docs/781a/boot55.bin')));
const users=Array.from({length:n},(_,i)=>({i,queue:[],due:0,sent:null}));
const send=(lines,expect)=>m.lines(...lines).slice(0,lines.length).forEach((s,i)=>{
 if(lines[i]!=null)assert.match(s,expect);
});
send(users.map(({i})=>'USER'+String(i+1).padStart(2,'0')),/PASSWORD:$/);
send(users.map(()=>'DEMO'),/COMMAND:$/);
// Two runs each except the last two. Use cycle counts based on the earlier
// Figure 7 probe of 93 additions per loop. Never change the machine clock.
const sizes=[40,85,150,350,40,85,150,350,40,85,150,350,350,40,85];
const seconds=[.5,1.5,3.5,7.5,.5,15,3.5,7.5,.5,1.5,34,7.5,.5,.5,.5];
const programs=sizes.map((size,i)=>{
 const cycles=Math.round(seconds[i]*3000*93/(size-7));
 const lines=['%BEGIN','%INTEGER I,X','X=0','%CYCLE I=1,1,'+cycles];
 for(let j=0;j<size-7;j+=10)lines.push(Array(Math.min(10,size-7-j)).fill('X=X+1').join(';'));
 lines.push('%REPEAT','WRITE(X,1)','%ENDOFPROGRAM');
 assert.equal(lines.join(';').split(';').length,size);
 return {lines:['EDIT(S)',...lines,'.'],value:cycles*(size-7)};
});
for(let k=0;k<Math.max(...programs.map(p=>p.lines.length));k++){
 const input=programs.map(p=>p.lines[k]);
 const replies=m.lines(...input);
 input.forEach((s,i)=>{if(s)assert.equal(replies[i],s==='.'?'SAVED\nCOMMAND:':'>')});
}
console.error('Sources ready',m.cpu.steps);
function add(u,type,line,expected,last=true){
 u.queue.push({type,line,expected,last});
}
for(const [i,p] of programs.entries()){
 add(users[i],1,'IMP(S,O)',/^SAVED\nCOMMAND:$/);
 for(let k=0;k<(i<13?2:1);k++)add(users[i],2,'RUN(O)',new RegExp('^ '+p.value+'\\nCOMMAND:$'));
}
for(let i=0;i<33;i++){
 const u=users[(15+i)%n];
 add(u,0,'EDIT(D)',/^>$/,false);
 for(let k=0;k<11;k++)add(u,0,'ABCD EFGH IJK'.slice(0,k<8?13:12),/^>$/,false);
 add(u,0,'.',/^SAVED\nCOMMAND:$/);
}
for(let i=0;i<89;i++)add(users[(i+7)%n],3,i%2?'SPACE':'FLIST',i%2?/FREE PAGES\nCOMMAND:$/:/COMMAND:$/);
const start=m.drums.now,cost={...m.cost},steps=m.cpu.steps;
const clock=()=>(m.drums.now-start)/1e9;
const rate=n/28,window=720/rate;
for(const u of users)u.due=(u.i*37%97)/97*window*.24;
const log=[];
let drum=0,lines=0,charsIn=0,charsOut=0;
function poll(active=false){
 const now=clock(),batch=[];
 for(const u of users){
  const i=u.i;
  if(u.sent!==null&&m.get(65632+128*i)===1&&!m.get(m.port(i))&&m.output[i]){
   const {type,expected,last}=u.queue.shift();
   assert.match(m.output[i],expected);
   charsOut+=m.output[i].length;
   if(last)log.push([i,type,u.begin,now]);
   u.sent=null;
   u.due=now+Math.max(m.output[i].length/10,(last?15:8))+(u.queue[0]?.line.length??0)/2.5;
   if(last)u.begin=null;
  }
  if(u.queue.length&&u.sent===null&&u.due<=now){
   const line=u.queue[0].line;
   u.begin??=now;
   batch[i]=line;u.sent=now;m.output[i]='';
   lines++;charsIn+=line.length;
  }
 }
 if(!batch.length)return false;
 m.input(batch);
 if(active)m.set(55020,1);
 return true;
}
m.pollStations=()=>poll(true);
while(users.some(u=>u.queue.length)||clock()<window){
 if(poll()){
  m.run();drum+=m.drums.history.length;
 }else{
  assert.ok(users.every(u=>u.sent===null));
  const next=Math.min(...users.filter(u=>u.queue.length).map(u=>u.due));
  if(next===Infinity&&clock()>=window)break;
  m.waitUntil(Math.ceil(start+(next===Infinity?window:next)*1e9)+1);
  m.set(2016,Math.floor(m.drums.now/1e9));
 }
}
const counts=[0,1,2,3].map(t=>log.filter(r=>r[1]===t).length);
assert.deepEqual(counts,[33,15,28,89]);
const duration=clock(),virtual=(m.cost.virtual-cost.virtual)/1e9,supervisor=(m.cost.supervisor-cost.supervisor)/1e9;
console.log(JSON.stringify({n,counts,window,duration,virtual,supervisor,virtualPercent:100*virtual/duration,
 busyPercent:100*(virtual+supervisor)/duration,drum,drumRate:drum/duration,lines,charsIn,charsOut,steps:m.cpu.steps-steps,log}));
