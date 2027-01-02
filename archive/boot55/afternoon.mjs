// Reconstructed Report 7 job scripts for the experimental 55-station pack.
import {Boot55} from '../../docs/781a/boot55.js';
import {format} from '../../docs/781a/cold.js';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {gate} from '../scale/gate.mjs';
import {grants,queues} from './report7.mjs';
import {createHash} from 'node:crypto';
const runC=process.argv.includes('--run-c');
const adams=runC||process.argv.includes('--adams');
const acceptance=process.argv.includes('--acceptance');
const protocol=adams||acceptance;
if((adams&&acceptance)||(protocol&&['--grants','--fast-print'].some(k=>process.argv.includes(k))))throw Error('Select one configuration');
const recursive=protocol||process.argv.includes('--recursive');
let fn;
if(recursive){
 const listing=readFileSync('build/boot55/ack.lis');
 assert.equal(createHash('sha256').update(listing).digest('hex'),'4a952c1b77f74fd0d7356771b502528d84c0abf6bfc28d7d760b1ada1da767cb');
 fn=listing.toString('latin1').split('\n').filter(s=>/^ *[0-9]+[ ']   /.test(s)).slice(2,7).map(s=>s.slice(10).trim());
 assert.equal(fn.length,5);
}
const withdrawal=protocol||process.argv.includes('--withdrawal');
const demons=withdrawal||process.argv.includes('--demons');
const pack=withdrawal?'withdrawal':demons?'demons':'april';
const media=format(readFileSync('build/boot55/'+pack+'/system.bin'));
const variant=process.argv.includes('--grants');
if(variant)grants(media);
if(acceptance||runC){
 const v=new DataView(media.rdu.buffer,media.rdu.byteOffset);
 const limits=runC?[[52,201,169]]:[[52,201,137],[56,1536,1024],[60,2048,1024]];
 for(const [offset,prior,limit] of limits){
  assert.equal(v.getUint32(40960+offset),prior);
  v.setUint32(40960+offset,limit);
 }
}
const m=new Boot55(media);
if(demons)assert.ok([2,3,4].includes(m.get(72576+4)));
const N=protocol||process.argv.includes('--scripts')?32:28,login='EMAS 781A   RECONSTRUCTION\nCOMMAND:',saved='SAVED\nCOMMAND:';
const users=Array.from({length:N},(_,station)=>{
 // In the 32-script trial the last four streams each take over two
 // complete sessions from one of the four longest printing stations.
 const i=station>=28?station-4:station;
 const size=[40,85,150,350,40,85,150,40,85,150,350,40,85,150,40,85,150,350,40,85,150,40,85,150,40,750,1750,2050][i];
 // Total 34,524 characters per set of 28 programs. Vary line count
 // as well as line width. NEWLINE at the end is supplied by RUN.
 const lines=i<10?3:i<14?10:i<20?24:i<26?65:76;
 const chars=i<10?120:i<14?400:i<20?1050:i<26?3000:3712;
 const width=Math.floor(chars/lines),extra=chars-lines*width;
 const text='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789ABCDEFGHIJKLMNOP'.slice(0,width-1);
 const source=['%BEGIN','%INTEGER I,X','X=0'];
 const end=['%CYCLE I=1,1,'+lines,'PRINTSTRING("'+text+'")','NEWLINE','%REPEAT','%ENDOFPROGRAM'];
 for(let k=0;k<extra;k+=32)end.splice(-1,0,'PRINTSTRING("'+'X'.repeat(Math.min(32,extra-k))+'")');
 if(recursive){
  const n=1+i%6;
  source.splice(1,0,...fn);
  end.unshift('X=ACKERMANN(3,'+n+')','%IF X#'+(8*2**n-3)+' %THEN %STOP');
 }
 const count=size-source.length-end.length;
 for(let j=0;j<count;j+=12)source.push(Array(Math.min(12,count-j)).fill('X=X+1').join(';'));
 source.push(...end);
 assert.ok(source.every(s=>s.length<=72));
 assert.equal(source.join(';').split(';').length,size);
 const output=(text+'\n').repeat(lines)+'X'.repeat(extra);
 assert.equal(output.length,chars);
 return {i:station,profile:i,size,output:output+'\nCOMMAND:',name:'USER'+String(station+1).padStart(2,'0'),source:['EDIT(S)',...source,'.'],q:[],due:0,prior:'SYSTEM NAME:'};
});
function prep(lines,expected){
 const replies=m.lines(...lines);
 lines.forEach((s,i)=>{if(s)assert.equal(replies[i],expected(s))});
}
prep(users.map(u=>u.name),()=>'PASSWORD:');
prep(users.map(()=>'DEMO'),()=>login);
for(let k=0;k<Math.max(...users.map(u=>u.source.length));k++)
 prep(users.map(u=>u.source[k]),s=>s==='.'?saved:'>');
prep(users.map(()=>'LOGOUT'),()=>'SYSTEM NAME:');
console.error('Sources ready',m.cpu.steps);
for(const u of users){
 const i=u.profile;
 const add=(line,expect,type=-1,last=true)=>u.q.push({line,expect,type,last});
 const sessions=i<24?5:4;
 let edits=0,runs=0,other=0;
 for(let j=0;j<sessions;j++){
  const offset=u.q.length;
  add(u.name,'PASSWORD:');add('DEMO',login);
  add('IMP(S,O)',saved,1);
  if(j===2&&(i<13||i>=24))add('IMP(S,O)',saved,1);
  while(other<Math.floor((31+(i<22))*(j+1)/sessions)){
   add(other++%2?'FLIST':'SPACE',null,3);
   if(edits<Math.floor((11+(i<21))*(j+1)/sessions)){
    add('EDIT(D)','>',0,false);
    for(let k=0;k<11;k++)add('ABCD EFGH IJK'.slice(0,k<8?13:12),'>',0,false);
    add('.',saved,0);edits++;
   }
   if(runs<Math.floor(10*(j+1)/sessions)){
    add('RUN(O)',u.output,2);runs++;
   }
  }
  add('LOGOUT','SYSTEM NAME:');
  if(N===32&&i>=24&&(j>=2)!==(u.i>=28))u.q.length=offset;
 }
 u.due=u.i*(protocol?10:7);
}
const jobs=users.flatMap(u=>u.q);
const totals=[0,1,2,3].map(k=>jobs.filter(a=>a.last&&a.type===k).length);
assert.deepEqual(totals,[329,153,280,890]);
const start=m.drums.now,baseline={...m.cost},steps=m.cpu.steps;
const clock=()=>(m.drums.now-start)/1e9;
const matrix=()=>Array.from({length:400},(_,i)=>m.get(58368+4*i));
const prior=matrix(),requests=m.drums.counts.slice();
const log=[],samples=[],loginTimes=[];
const boundaries=[];
let lastSample=[0,0,0,0,0,0,0];
function boundary(time){
 const row=[time,m.cost.virtual-baseline.virtual,m.cost.supervisor-baseline.supervisor,
  ...m.drums.counts.map((v,i)=>v-requests[i]),log.length];
 for(const t of [480,2340])if(lastSample[0]<t&&time>=t)boundaries.push([t,lastSample,row]);
 lastSample=row;
}
const roles=[0,0,0,0,0],byCommand=[0,0,0,0,0];
let stamp=m.cost.virtual,role=0,command=0;
function account(p){
 const elapsed=m.cost.virtual-stamp;
 roles[role]+=elapsed;
 byCommand[command]+=elapsed;
 stamp=m.cost.virtual;
 if(p){
  role=p===72576?4:m.get(p+120);
  const type=users[(p-65536)/128]?.sent?.type;
  command=type>=0?type:4;
 }
}
if(recursive)m.observe=account;
let next=10,lines=0,out=0,programBytes=0,logins=0,pending=0;
const paced=!process.argv.includes('--fast-print');
// Script task has no retained state. Reuse only byte-identical exchanges,
// including the actual terminal prompt in the key.
const cache=new Map();
function exchange(expected,actual,line){
 const key=JSON.stringify([expected,actual,line]);
 if(!cache.has(key))cache.set(key,gate([[expected,actual,line]])[0]);
 return cache.get(key);
}
function poll(active=false){
 const now=clock(),batch=[];
 if(adams)boundary(now);
 while(next<=now){
  samples.push([next,now,m.get(41000),m.get(40996),m.cost.virtual-baseline.virtual,m.cost.supervisor-baseline.supervisor,...queues(m)]);
  next+=10;
 }
 for(const u of users){
  const {i}=u,port=m.port(i),state=m.get(port+20);
  if(u.sent&&m.get(port)===0&&m.output[i]&&(state<2||m.get(65632+128*i)===1)){
   const {line,expect,type,last}=u.sent;
   const reply=m.output[i];
   if(expect!==null)assert.equal(reply,expect,'station '+i+' '+line+' '+reply.slice(-80));
   else assert.match(reply,line==='SPACE'?/FREE PAGES\nCOMMAND:$/:/COMMAND:$/);
   if(line==='DEMO')logins++;
   if(type===2)programBytes+=reply.length-9;
   u.prior=reply.endsWith('COMMAND:')?'COMMAND:':reply;
   out+=reply.length;
   const printed=now+(paced?reply.length/10:0);
   if(last&&type>=0){
    log.push([i,type,u.begin,now,printed]);
    if(log.length%50===0)console.error(log.length,now,m.cpu.steps);
   }
   u.sent=null;pending--;
   u.due=printed+(last?5:2)/(adams?2:1)+(u.q[0]?.line.length??0)/2.5;
   u.finish=printed;
   if(last)u.begin=null;
  }
  if(!u.sent&&u.q.length&&now>=u.due&&(!adams||now<2340)){
   const a=u.q.shift();
   if(protocol&&a.line===u.name&&loginTimes[i]===undefined)loginTimes[i]=now;
   u.begin??=now;
   const expected=a.line===u.name?'SYSTEM NAME:':a.line==='DEMO'?'PASSWORD:':a.type===0&&a.line!=='EDIT(D)'?'>':'COMMAND:';
   batch[i]=exchange(expected,u.prior,a.line);
   u.sent=a;lines++;pending++;
   m.output[i]='';
  }
 }
 if(!batch.length)return false;
 m.input(batch);
 if(active)m.set(55020,1);
 return true;
}
m.pollStations=()=>poll(true);
while(true){
 if(poll())m.run();
 else{
  if(pending){
   const stuck=users.filter(u=>u.sent).map(({i,sent})=>[i,sent.line,m.get(m.port(i)),m.get(m.port(i)+20),m.get(65536+128*i),m.get(65632+128*i),m.output[i].slice(-64)]);
   console.error('Waiting',clock(),stuck);
   throw Error('No terminal progress');
  }
  if(adams&&clock()>=2340)break;
  const due=Math.min(...users.filter(u=>u.q.length).map(u=>u.due));
  const target=adams?Math.min(2340,due):due===Infinity?Math.max(7200,...users.map(u=>u.finish)):due;
  if(clock()>=target)break;
  m.waitUntil(Math.ceil(start+target*1e9)+1);
  m.set(2016,Math.floor(m.drums.now/1e9));
 }
}
if(adams){
 assert.equal(boundaries.length,2);
 assert.equal(loginTimes.length,32);
 console.log(JSON.stringify({adams,...(runC?{runC}:{}),loginTimes,boundaries,samples,log,logins,lines,drain:clock()}));
}else{
 assert.equal(logins,136);
 assert.equal(programBytes,280*1233);
 assert.deepEqual([0,1,2,3].map(k=>log.filter(r=>r[1]===k).length),totals);
 const seconds=clock(),virtual=(m.cost.virtual-baseline.virtual)/1e9,supervisor=(m.cost.supervisor-baseline.supervisor)/1e9;
 if(recursive){
  account(0);
  for(const counts of [roles,byCommand])assert.equal(counts.reduce((x,y)=>x+y),m.cost.virtual-baseline.virtual);
 }
 console.log(JSON.stringify({...(acceptance?{acceptance,loginTimes}:{}),...(recursive?{recursive,roles,byCommand}:{}),...(demons?{demons}:{}),...(withdrawal?{withdrawal}:{}),stations:N,variant,exchanges:cache.size,paced,seconds,virtual,supervisor,steps:m.cpu.steps-steps,logins,lines,out,programBytes,totals,
  lastPrint:Math.max(...users.map(u=>u.finish)),requests:m.drums.counts.map((v,i)=>v-requests[i]),
  transitions:matrix().map((v,i)=>v-prior[i]),samples,log}));
}
