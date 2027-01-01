import {windows} from './windows.mjs';
// Instrument an isolated copy. No changes to the browser clock.
import {Cold as Day,format} from '../../docs/781a/cold.js';
import {instructionNs} from '../../docs/meter.js';
import {request,panel} from '../../docs/781a/unit-record.js';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {observe} from './transfers.mjs';
const rotating=process.argv.includes('--rotating');
const Cold=rotating?(await import('../rotating/machine.mjs')).Rotating:Day;
const transfers=process.argv.includes('--transfers');
const cache=process.argv.includes('--site');
const bounded=rotating||cache||process.argv.includes('--bounded');
const image=readFileSync(rotating?'build/781a/rotating.bin':cache?'build/781a/site.bin':bounded?'build/781a/bounded.bin':'docs/781a/day.bin');
const now=()=>Date.UTC(1974,0,15,22);
const known=new Set([0x18,0x58,0x50,0x90,0x98,0x5a,0x1a,0x1c,0xd2,5,0x47,7,0x2a,0x2c]);
export function profile(m,mode){
 const {cpu,drums}=m, step=cpu.step.bind(cpu),wait=drums.wait.bind(drums),drain=drums.drain.bind(drums);
 const begin=drums.now,start=cpu.steps;
 const ns=[0,0,0,0,0],fallback=ns.slice(),counts=ns.slice(),pcCost=new Float64Array(65536),gates={},owners=Array(12).fill(0);
 let barrier=false,forced=0,idle=0,faults=0,peak=0;
 drums.wait=()=>{const t=drums.now;wait();if(barrier)forced+=drums.now-t;else idle+=drums.now-t};
 drums.drain=()=>{barrier=true;try{drain()}finally{barrier=false}};
 cpu.step=()=>{
  const state=cpu.state,pc=cpu.pc,before=cpu.steps,p=state===1?m.get(41060):0;
  step();
  if(cpu.pageFault)faults++;
  if(cpu.steps===before)return;
  const dt=instructionNs(cpu.opcode,cpu.operandByte);
  counts[state]++;ns[state]+=dt;
  if(!known.has(cpu.opcode))fallback[state]+=dt;

  if(state===1)owners[m.get(p+124)]+=dt;
  if(state===2){
   pcCost[pc>>1]+=dt;
   if(pc>=39164&&pc<=39164+136)gates[pc]=(gates[pc]||0)+1;
  }
  if(mode==='overlap'&&state!==1)drums.advance(dt);
  peak=Math.max(peak,drums.pending.length+Number(!!drums.active));
 };
 request(m,{action:'night'});m.run();
 cpu.step=step;drums.wait=wait;drums.drain=drain;
 const busy=ns.reduce((a,b)=>a+b),model=drums.now-begin+(mode==='overlap'?0:busy-ns[1]);
 const residual=model-busy-forced-idle;
 const hot=Array.from(pcCost.keys()).filter(k=>pcCost[k]).sort((a,b)=>pcCost[b]-pcCost[a]).slice(0,15).map(k=>[2*k,pcCost[k]]);
 assert.ok(panel(m).jobs.every(j=>j.state===3&&j.rc===0));
 assert.equal(counts.reduce((a,b)=>a+b),cpu.steps-start);
 return {mode,start,steps:cpu.steps-start,model,busy,ns,counts,fallback,forced,idle,residual,owners,hot,gates,faults,peak,drum:drums.history.length,dispatch:m.trace.length,p1:100*ns[1]/model,util:100*busy/model};
}
for(const workload of process.argv.slice(2).filter(x=>!x.startsWith('--'))){
 assert.ok(['short','loop','long','resident'].includes(workload));
 const resident=workload==='resident';
 const reps=resident?2000000:workload==='long'?500000:30000;
 const m=new Cold(format(image),now),input=[];
 for(let i=1;i<=6;i++){
  const arithmetic=workload==='short'?Array(8).fill('X=X+1'):['%CYCLE I=1,1,'+reps,'X=X+1','%REPEAT'];
  const source=['%BEGIN',workload==='short'?'%INTEGER X':'%INTEGER X,I','X=0',...arithmetic,'WRITE(X+'+i+',1)','%ENDOFPROGRAM'];
  for(const l of ['GUEST'+i,'DEMO','EDIT(S)',...source,'.','CHERISH(S)',...(resident?['IMP(S,O)','EDIT(J)']:['EDIT(J)','IMP(S,O)']),'RUN(O)','.','DETACH(J)','LOGOUT']){input.push(l);m.lines(l);}
 }
 assert.equal(panel(m).jobs.length,6);
 for(const mode of transfers?['control']:resident?['overlap']:['control','overlap']){
  const target=mode==='control'?m:new Cold(format(image),now);
  if(target!==m){
   // Repeat the same terminal actions to preserve the warm-up history.
   for(const args of input)target.lines(args);
  }
  const finish=transfers?observe(target):null;
  const first=target.drums.history.length;
  const r=profile(target,mode);
  if(process.argv.includes("--windows"))r.windows=windows(target.drums.history.slice(first));
  if(finish)r.transfers=finish();
  for(let i=1;i<=6;i++){
   request(target,{action:'print'});target.run();
   const printed=panel(target,'print').listing;
   assert.match(printed,/COMMAND:RUN\(O\)\n [0-9]+\n/);
   if(resident)assert.ok(printed.includes(' '+(reps+Number(printed.match(/GUEST([1-6])/)[1]))+'\n'));
   request(target,{action:'release'});target.run();
  }
  if(!resident)for(let i=1;i<=6;i++){
   target.lines('GUEST'+i);target.lines('DEMO');
   assert.equal(target.lines('RUN(O)')[0],' '+((workload==='short'?8:reps)+i)+'\nCOMMAND:');
   target.lines('LOGOUT');
  }
  console.log(JSON.stringify({...(rotating?{rotating}:{}),...(cache?{cache}:{}),bounded,workload,...r}));
 }
}
