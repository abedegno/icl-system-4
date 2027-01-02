// Keep profiling outside the browser machine. Attribute P2 time by the
// last compiler line marker at or before the instruction address.
import {compileArchive} from '../../docs/imp-self.js';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';

export function instrument(m){
 const pcTime=new Float64Array(65536);
 let p1=0,unmetered=0,wait=0,prior=0;
 const step=m.cpu.step.bind(m.cpu),drumWait=m.drums.wait.bind(m.drums);
 m.drums.wait=()=>{const t=m.drums.now;drumWait();wait+=m.drums.now-t};
 m.cpu.step=()=>{
  const {pc,state}=m.cpu;
  if(state===1){
   p1++;
   if(!m.get(2012))unmetered++;
  }
  step();
  if(state!==1)pcTime[pc]+=m.cost.supervisor-prior;
  prior=m.cost.supervisor;
 };
 prior=m.cost.supervisor;
 const samples=[];
 return {
  sample(proc){
   samples.push([m.drums.now,m.cost.virtual,m.cost.supervisor,wait,proc,m.get(63364),m.drums.history.length]);
  },
  stop(){
   m.cpu.step=step;
   m.drums.wait=drumWait;
  },
  report(result,iterations){
   return analyse({...result,iterations,samples,p1,unmetered,wait:wait/1e9,pc:[...pcTime.entries()].filter(x=>x[1])});
  }
 };
}

export function analyse({seconds,supervisor,user,iterations,samples,p1,unmetered,wait,pc,dispatch}){
 const source=readFileSync('build/boot55/p2.imp','utf8').toUpperCase();
 const {addresses,sections}=compileArchive(Buffer.from(source));
 const origin=4096;
 const image=readFileSync('build/boot55/system.bin');
 assert.ok(image.subarray(origin,origin+sections[0].length).equals(sections[0]),'P2 listing does not match pack');
 let name='MAIN',line=0;
 const routines=[name],table=[];
 for(const text of source.split('\n')){
  const head=text.match(/^%(?:INTEGERFN|ROUTINE) (\w+)/);
  if(head)name=head[1];
  routines.push(name);
  if(text==='%END')name='MAIN';
 }
 for(let i=0;i<sections[0].length;i++){
  line=addresses.get(i)??line;
  table[origin+i]=line;
 }
 const byRoutine={},byLine={};
 let total=0;
 for(const [address,ns] of pc){
  const n=table[address],routine=n===undefined?'OTHER':routines[n];
  byRoutine[routine]=(byRoutine[routine]??0)+ns;
  if(n)byLine[n]=(byLine[n]??0)+ns;
  total+=ns;
 }
 assert.equal(total,Math.round(supervisor*1e9));
 assert.equal(dispatch,samples.length);
 const ranked=ob=>Object.entries(ob).sort((a,b)=>b[1]-a[1]).map(([key,t])=>[key,t/1e9]);
 // Discard equal quarters of elapsed dispatch span, regardless of CPU mix.
 const start=samples[0][0],span=samples.at(-1)[0]-start;
 const slice=samples.filter(([t])=>t>=start+span/4&&t<=start+3*span/4);
 const delta=i=>(slice.at(-1)[i]-slice[0][i])/1e9;
 return {iterations,p1,unmetered,wait,unflushed:user+supervisor+wait-seconds,
  middle:{seconds:delta(0),virtualPercent:100*delta(1)/delta(0),supervisor:delta(2),
   wait:delta(3),minStreams:Math.min(...slice.map(x=>x[5])),owners:new Set(slice.map(x=>x[4]).filter(p=>p<72576)).size,
   transfers:slice.at(-1)[6]-slice[0][6]},
  routineSeconds:Object.fromEntries(ranked(byRoutine)),hotLines:ranked(byLine).slice(0,10)};
}
