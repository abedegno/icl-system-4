import {source} from './source.mjs';
import {compileArchive} from '../../docs/imp-self.js';
import {instructionNs} from '../../docs/meter.js';
import {Rotating,clock} from '../installation/machine.mjs';
import {format} from '../../docs/781a/cold.js';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const resident=process.argv.includes('--residency');
const trial=resident||process.argv.includes('--session'),heavy=process.argv.includes('--loop');
const image=readFileSync(resident?'build/781a/residency.bin':trial?'build/781a/session.bin':'docs/781a/installation.bin');
if(process.argv.includes('--group')){
 const test=readFileSync('build/781a/session.bin');
 test.copy(image,1728,1728,1732);
 test.copy(image,39364,39364,39564);
}
const harvest=process.argv.includes('--harvest');
if(harvest){
 assert.ok(resident);
 const {assemble}=await import('../../docs/usercode.js');
 const at=36864+2856;
 assert.ok(image.subarray(at,at+6).equals(Buffer.from(assemble(' SSP 35(1),1976').bytes)));
 image.set(assemble(' XC 1976(4),1976').bytes,at);
}
const Machine=resident?(await import('../residency/machine.mjs')).Session:trial?(await import("./machine.mjs")).Session:Rotating;
const m=new Machine(format(image),clock);
// Sensitivity only. Permute complete four-page tracks, retaining the sector.
// The backing bytes remain indexed by logical site. No change to P2's allocator.
const stripe=process.argv.includes('--stripe');
if(stripe){
 const request=m.drums.request.bind(m.drums);
 m.drums.request=(site,...rest)=>{
  const t=(site-1)>>2;
  return request(1+512*(t%3)+4*Math.floor(t/3)+((site-1)&3),...rest);
 };
}
const decks=await source(trial);
if(resident)(await import('../residency/profile.mjs')).adapt(decks);
const src=Buffer.from(decks.p2.toUpperCase());
const {bytes,log}=compileArchive(src,0x81807e);
assert.ok(Buffer.from(bytes).equals(Buffer.from(compileArchive(src).bytes)));
assert.ok(image.subarray(4096,4096+bytes.length).equals(Buffer.from(bytes)),'map differs from IPL');
const refs=process.argv.includes('--references')?(await import('./references.mjs')).references(Buffer.from(bytes),m):null;
const ranges=[],names=['MAIN','GATES','KEYS','PERM'],index=new Uint16Array(65536);
let active=0,last=4096;
for(const row of log.split('\n')){
 const hit=row.match(/^\s*\d+\s+([0-9A-F]{5})\s+(RT|FN\/MAP|END)\s*(\w*)/);
 if(!hit)continue;
 const at=4096+parseInt(hit[1],16);
 index.fill(active,last,at);
 last=at;
 active=hit[2]==='END'?0:names.push(hit[3])-1;
 if(active)ranges.push([at,active]);
}
index.fill(3,32768);index.fill(1,36864+2300,36864+2500);index.fill(2,36864+2500,36864+2700);
const calls=new Float64Array(65536),cost=calls.slice(),entries=new Map(ranges);
const {cpu,drums}=m,step=cpu.step.bind(cpu),drain=drums.drain.bind(drums),wait=drums.wait.bind(drums);
m.operator('AUTO');m.lines('GUEST1','GUEST4');m.lines('DEMO','DEMO');
const delta=()=>Array.from({length:400},(_,i)=>m.get(58368+4*i));
const initial=delta(),byCommand=Array.from({length:4},()=>[0,0,0,0,0]);
let blocked=0,barriers=0,forced=false,faults=0;
drums.wait=()=>{const t=drums.now;wait();if(forced)barriers+=drums.now-t;else blocked+=drums.now-t};
drums.drain=()=>{forced=true;try{drain()}finally{forced=false}};
const timing=process.argv.includes('--timing')?(await import('../residency/timing.mjs')).meter(cpu):null;
let stepsP1=0;
const profile={rebuilds:0,flushes:0,preempted:0,empty:0,returns:0,causes:{},bytes:0,hits:cpu.paging.hits,misses:cpu.paging.misses};
const start=cpu.steps,begin=drums.now,ns=[0,0,0,0,0],domains=[0,0,0,0],opcounts=[0,0,0,0,0,0];
const traffic=process.argv.includes('--traffic')?{requests:[0,0,0],sectors:[0,0,0,0],byDevice:[0,0,0],incoming:[0,0],file:[0,0],maxQueue:0}:undefined;
if(traffic){
 const issue=drums.request.bind(drums);
 drums.request=(...args)=>{
  issue(...args);
  const {priority,sector,drum}=drums.pending.at(-1);
  traffic.requests[priority]++;traffic.sectors[sector]++;traffic.byDevice[drum]++;
  traffic.maxQueue=Math.max(traffic.maxQueue,drums.pending.length);
 };
}
const io=m.io.bind(m);m.io=()=>{
 const op=m.get(41024);
 opcounts[op]++;
 if(op===1||op===2)refs?.order();
 if(traffic){
  if(op===1||op===2)traffic.incoming[+!!m.get(41064)]++;
  if((op===1||op===4)&&m.get(41072)<163840)traffic.file[+(op===4)]++;
 }
 io();
};
cpu.step=()=>{
 const state=cpu.state,pc=cpu.pc,prev=cpu.steps;
 if(state===2){
  refs?.inspect(pc);
  if(pc===36864+2700)profile.rebuilds++;
  if(pc===36864+2400){profile.returns++;stepsP1=0}
  if(pc===36864+2430){
   const cause=m.get(2004);
   if(!stepsP1)profile.empty++;
   if(resident&&(m.get(1976)&40)){
    assert.equal(stepsP1,0);
    assert.ok(cause===12||cause===20);
    profile.preempted++;
   }
   profile.causes[cause]=(profile.causes[cause]??0)+1;
  }
  if(pc===36864+(resident?2458:2408))profile.flushes++;
 }
 step();
 if(cpu.pageFault)faults++;
 if(cpu.steps===prev)return;
 const time=instructionNs(cpu.opcode,cpu.operandByte);
 timing?.add(cpu.opcode,cpu.operandByte,time);
 if(state===1)stepsP1++;
 if(cpu.opcode===0xd2)profile.bytes+=cpu.operandByte+1;
 ns[state]+=time;
 if(state===1)domains[m.get(m.get(41060)+120)]+=time;
 if(state===2){cost[pc]+=time;calls[pc]++}
 if(process.argv.includes('--overlap')&&state!==1)drums.advance(time);
};
const mix=process.argv.includes('--full')?[329,153,280,890]:[10,5,8,27],counts=mix.slice(),groups=[0,0,0,0];
for(let i=0;counts.some(Boolean);i++){
 const g=i%4;
 if(!counts[g])continue;
 const before=ns.slice(),first=cpu.steps,both=counts[g]>=2;
 for(const l of [['EDIT(S)','%BEGIN',...(heavy?['%INTEGER I,X','X=0','%CYCLE I=1,1,20000','X=X+1','%REPEAT','WRITE(X+37,1)']:['WRITE(37,1)']),'%ENDOFPROGRAM','.'],['IMP(S,O)'],['RUN(O)'],['FLIST']][g]){
  const r=m.lines(l,both?l.replace('37','61'):null);
  if(g===1)for(const x of r.slice(0,both?2:1))assert.match(x,/SAVED/);
  if(g===2)assert.deepEqual(r,[37,61].map(x=>' '+(heavy?20000+x:x)+'\nCOMMAND:'));
 }
 ns.forEach((v,k)=>byCommand[g][k]+=v-before[k]);
 counts[g]-=both?2:1;groups[g]+=cpu.steps-first;
}
const routines=names.map(name=>({name,ns:0,steps:0,entries:0}));
for(let pc=0;pc<cost.length;pc++){
 const r=routines[index[pc]];r.ns+=cost[pc];r.steps+=calls[pc];
 if(entries.has(pc))r.entries+=calls[pc];
}
assert.equal(routines.reduce((v,r)=>v+r.ns,0),ns[2]);
const sample=trial?{count:m.get(1035328),rows:Array.from({length:5},(_,i)=>[0,4,8].map(k=>m.get(1035340+12*i+k))),services:[1,2,3,4,5].map(i=>m.get(1035232+4*i))}:null;
const total=drums.now-begin+(process.argv.includes('--overlap')?0:ns[2]+ns[3]+ns[4]);
const transitions=delta().flatMap((x,i)=>x===initial[i]?[]:[[1+Math.floor(i/20),1+i%20,x-initial[i]]]);
profile.hits=cpu.paging.hits-profile.hits;
profile.misses=cpu.paging.misses-profile.misses;

console.log(JSON.stringify({resident,profile,harvest,timing:timing?.report(),trial,heavy,stripe,markers:refs?.report(),traffic,mix,byCommand,transitions,sample,channel:m.counts,total,ns,domains,blocked,barriers,residual:total-ns.reduce((a,b)=>a+b)-blocked-barriers,steps:cpu.steps-start,groups,faults,opcounts,routines:routines.sort((a,b)=>b.ns-a.ns)},null,2));
