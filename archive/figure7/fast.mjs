import {Session,media,clock} from './pool.mjs';
import {meter,program} from './trial.mjs';
import assert from 'node:assert/strict';
import {instructionNs} from '../../docs/meter.js';
for(const [phase,concurrent,stripe] of [[0,false,false],[0,true,false],[5000000,true,false],[12500000,true,false],[0,true,true]]){
 const m=new Session(media(),clock);
 m.operator('AUTO');
 m.lines('GUEST1','GUEST4');m.lines('DEMO','DEMO');
 const d=m.drums;
 assert.equal(d.pending.length,0);assert.ok(!d.active);
 d.phases=d.phases.map(p=>(p+phase)%20000000);
 const request=d.request.bind(d);
 const ops={},sectors=[0,0,0,0],unit=[0,0,0],priority=[0,0,0];
 let issued=0,completed=0,maxQ=0,masked=0,pre=0,diff=0,read=0,written=0;
 let serial=0,drained=0,waiting=0,inside=false,events=0;
 const harvest=Array(9).fill(0);
 d.request=(site,...args)=>{
  const track=(site-1)>>2;
  if(stripe)site=1+512*(track%3)+4*Math.floor(track/3)+((site-1)&3);
  request(site,...args);issued++;maxQ=Math.max(maxQ,d.pending.length);
 };
 const wait=d.wait.bind(d),drain=d.drain.bind(d);
 d.wait=()=>{const start=d.now;wait();if(inside)drained+=d.now-start;else waiting+=d.now-start};
 d.drain=()=>{inside=true;try{drain()}finally{inside=false}};
 const {cpu}=m,step=cpu.step.bind(cpu);
 const store=cpu.store;
 cpu.step=()=>{
  const pc=cpu.pc,state=cpu.state,before=cpu.steps;
  if(state===2&&pc===36864+2500&&m.get(2028)===0){
   const frame=m.get(2020);
   const words=Array.from({length:8},(_,i)=>store.storageKey(frame+i*512)&12);
   const group=store.storageKey(frame,true)&12;
   assert.equal(group,words.reduce((a,b)=>a|b));
   harvest[words.filter(Boolean).length]++;
   if(group&4)read++;if(group&8)written++;
   if(words.slice(0,4).reduce((a,b)=>a|b)!==group)diff++;
  }
  if(state===2&&pc===36864+2426){
   pre++;
   if(m.get(1976)&40)masked++;
  }
  step();
  if(cpu.steps===before)return;
  const op=cpu.opcode;
  if([8,9,0x82,0xd0,0xd8,0x0a,0x9c].includes(op)){
   const name=op.toString(16);
   const t=ops[name]??=[0,0,0];
   t[0]++;t[1]+=instructionNs(op,cpu.operandByte);
   if(op===0xd0||op===0xd8)t[2]+=cpu.operandByte+1;
  }
 };
 const record=meter(m,concurrent);
 function run(a,b=a){
  const r=m.lines(a,b);
  for(const e of d.history){
   assert.ok(e.begin>=serial);
   assert.equal(e.end-e.begin,5000000);
   assert.equal((e.begin+d.phases[e.drum])%20000000,e.sector*5000000);
   serial=e.end;
   unit[e.drum]++;priority[e.priority]++;sectors[e.sector]++;completed++;
  }
  events+=m.trace.length;
  return r;
 }
 const trial=record(()=>{
  for(const s of ['EDIT(S)',...program(50,5000),'.'])run(s,s.replace('X=0','X=1'));
  for(const r of run('IMP(S,O)'))assert.match(r,/SAVED/);
  assert.deepEqual(run('RUN(O)'),[' 215000\nCOMMAND:',' 215001\nCOMMAND:']);
  run('FLIST');
 });
 assert.equal(issued,completed);
 assert.equal(events,pre);
 assert.equal(drained+waiting,trial.wait);
 assert.equal(m.counts.checks,0);
 console.log(JSON.stringify({phase,concurrent,stripe,trial,issued,completed,maxQ,unit,priority,sectors,drained,waiting,ops,pre,masked,harvest,read,written,diff}));
}
