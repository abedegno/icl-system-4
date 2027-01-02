import {System781A,application} from './system.js';
import {compile918} from '../imp-self.js';
import {put} from '../resident.js';
import {instructionNs} from '../meter.js';
import deck from './deck.js';

export function check(ok,reason){if(!ok)throw Error(reason)}
const program=compile918(deck.p.replace(/^ *!.*$/gm,"").replace(/^ +/gm,""));
const client=application(compile918(deck.client),{station:true});
const template=[...client.pages].filter(([,v])=>v.some(Boolean));
export function job(category=2){
  return {category,pages:new Map(template.map(([k,v])=>[k,v.slice()]))};
}
export class Admission extends System781A {
  issued=0;peak=0;held=0;queue=0;checked=0;maps=new Set();fences=0;overlap=0;
  supervisor=0;extra=0;turns=0;lastMiss=0;
  constructor(jobs,options={}){
    check(jobs.length<=55,'Descriptor limit');
    super(jobs,{program,...options,globalAt:24576});
    this.options=options;
    const {cpu,unit,drums}=this;
    const request=drums.request.bind(drums);
    drums.request=(...args)=>{this.issued++;request(...args)};
    put(cpu.memory,unit.perm+2700,deck.init);
    put(cpu.memory,unit.perm+2800,deck.row);
    put(cpu.memory,unit.perm+2840,' LSP 0(1),1996\n BCR 15,15');
    const step=cpu.step.bind(cpu);
    let pending=0;
    cpu.step=()=>{
      if(cpu.state!==1){
        const ns=instructionNs(cpu.memory[cpu.pc],cpu.memory[cpu.pc+1]);
        this.supervisor+=ns;
        if(options.overlap)pending+=ns;
      }
      step();
    };
    this.sync=()=>{if(pending){this.drums.advance(pending);pending=0}};
  }
  owners(){
    let active=0,waiting=0,granted=0;
    const owned=new Set();
    for(let i=0;i<this.jobs.length;i++){
      const p=this.proc(i+1),t=this.get(60000+4*i),state=this.get(p);
      check(!!t===(state>=2),'Admission mismatch');
      if(state===1)waiting++;
      if(!t)continue;
      check(t>=188416&&t<217088&&!(t%2048)&&this.get(t+708)===p&&!owned.has(t),'Invalid root');
      owned.add(t);this.maps.add(t);
      granted+=this.get(p+68);active++;
    }
    for(let t=188416;t<217088;t+=2048)check(!!this.get(t+708)===owned.has(t),'Orphan');
    check(granted<=this.get(41012)+this.get(41004),'Excess grant');
    this.peak=Math.max(this.peak,active);
    this.queue=Math.max(this.queue,waiting);
    this.held=Math.max(this.held,this.get(41000));
    return active;
  }
  audit(){
    this.owners();
    const p=this.get(41060),t=this.get(60000+4*(this.id(p)-1));
    check(t&&this.cpu.scratch[0]>>>0===0x9f000000+t,'Wrong scratch base');
    for(let a=t+640;a<t+704;a+=4)check(!this.get(a),'Nonempty absent segment');
    const entries=new Map();
    for(let slot=p+144;slot<=p+2160;slot+=16){
      const f=this.get(slot+8);
      if(!f)continue;
      check(!(f%4096)&&f>=225280&&f<1048576&&this.get(43008+4*(f/4096-54))===slot,'Frame reverse link');
      entries.set(this.get(slot),f/4096);
    }
    const rows=new Set();
    for(let s=0;s<160;s++){
      const a=this.get(t+4*s);
      if(a===t+640)continue;
      check(a>=t+768&&a<this.get(t+704)&&a<t+2048&&!(a%64)&&!rows.has(a),'Row bounds');
      rows.add(a);
      for(let k=0;k<16;k++){
        const word=this.get(a+4*k);
        if(!word)continue;
        check(word===(0x80000000|(k<<12)|entries.get(s*16+k))&&entries.delete(s*16+k),'Stale entry');
        this.checked++;
      }
    }
    check(!entries.size,'Absent mapping');
  }
  device(off){
    if(off===2400)this.audit();
    if(off===2430){
      const miss=this.cpu.paging.misses;
      const turn=Number(!this.get(2004));
      this.turns+=turn;
      check(miss-this.lastMiss>=turn,'Uncounted page turn');
      const ns=(miss-this.lastMiss-turn)*4630+turn*5000;
      this.lastMiss=miss;this.extra+=ns;
      if(this.options.refill)this.elapsed+=ns;
    }
    if(off===2400||off===2430||off===2310)this.sync();
    super.device(off);
  }
  transfer(req,perform){
    this.sync();
    if(!this.options.selective)return super.transfer(req,perform);
    const {op,p,slot,site,addr}=req,d=this.drums;
    // Keep migration and disc paths synchronous. Only relax normal drum traffic.
    if(op===4&&site<=this.real){
      // A checkpoint reads from the drum. Wait for the preceding write first.
      while(d.active?.site===site||d.pending.some(r=>r.site===site)){this.fences++;d.wait()}
      let read=false;
      d.request(site,'demand',()=>{perform();read=true});
      while(!read){this.fences++;d.wait()}
      return;
    }
    if(op>=4||site>this.real)return super.transfer(req,perform);
    // Re-admission can assign a different frame while the site's old
    // page-out is still queued. Demand priority must not invert this pair.
    while(this.busyFrames.has(addr)||d.active?.site===site||d.pending.some(r=>r.site===site)){
      this.fences++;d.wait();
    }
    if(op===1)return perform();
    if(slot!==p+128&&addr!==221184)return super.transfer(req,perform);
    let done=false;
    d.request(site,op===3?'write':'demand',()=>{perform();done=true});
    while(!done){this.fences++;d.wait()}
    if(d.pending.length||d.active)this.overlap++;
  }
  cycle(){
    super.cycle();this.sync();
    check(this.issued===this.drums.history.length,'Unbalanced drum completions');
    check(!this.owners()&&!this.get(41000)&&!this.busyFrames.size,'Unreleased resources');
    this.jobs.forEach((_,i)=>check(!this.get(this.proc(i+1)),'Processor waiting without a grant'));
  }
  symbol(id,symbol){
    const p=this.proc(id);
    check(Number.isInteger(symbol)&&symbol>=0&&symbol<=127,'Invalid symbol');
    check(!this.get(p)&&this.get(p+96)===1,'Unexpected read');
    this.set(p+100,symbol);this.wake(id);
  }
  receive(id,text){
    const p=this.proc(id),a=61000+80*(id-1);
    check(this.get(p+96)===1&&!this.get(p)&&/^[ -~]{0,79}$/.test(text),'Station protocol');
    const bytes=new TextEncoder().encode(text+'\n');
    this.set(p+100,bytes[0]);this.cpu.memory.set(bytes.slice(1),a);
    this.set(p+104,a);this.set(p+108,a+bytes.length-1);this.wake(id);
  }
  output(id,reason=2){
    const page=n=>{
      const rec=this.pages(id).find(x=>x.page===n);
      return rec?this.drum.subarray((rec.site-1)*4096,rec.site*4096):this.jobs[id-1].get(n);
    };
    const end=new DataView(page(64).slice().buffer).getUint32(3400);
    check(this.get(this.proc(id)+96)===reason&&end>=6000000&&end<6000640,'Bad station exit '+this.get(this.proc(id)+96)+' '+end);
    return new TextDecoder().decode(page(64+(6000000>>12)).slice(6000000%4096,end%4096)).trim();
  }
  report(){
    const sum=k=>this.meters.reduce((s,m)=>s+m[k],0);
    return {users:this.jobs.length,peak:this.peak,waiting:this.queue,frames:this.held,roots:this.maps.size,
      dispatches:this.dispatches.length,entries:this.checked,turns:this.turns,refills:this.lastMiss-this.turns,
      instructions:sum('instructions'),p1Ns:sum('ns'),p2p3Ns:this.supervisor,translationNs:this.extra,
      deviceNs:this.drums.now,drum:this.drums.history.length,fences:this.fences,overlap:this.overlap};
  }
}
export function trial(lines,options={}){
  const m=new Admission(lines.map(()=>job(options.category)),options);
  m.workloads.forEach((_,i)=>m.wake(i+1));m.cycle();
  lines.forEach((line,i)=>m.receive(i+1,line));m.cycle();
  const outputs=lines.map((line,i)=>{
    return verify(m,i+1,line);
  });
  return {...m.report(),outputs};
}
function verify(m,id,line){
    const got=m.output(id);
    check(got.split(/\s+/).join(' ')===line.length+' '+[...line].reduce((s,c,j)=>s+c.charCodeAt(0)*(j+1),0),'Incorrect station '+id+' '+got);
    return got;
}
export const timed={overlap:true,refill:true,selective:true};
export function replay(users){
  const m=new Admission(users.map(()=>job()),timed);
  users.forEach((_,i)=>m.wake(i+1));m.cycle();
  const events=users.flatMap(({commands,load},i)=>[
    ...commands.map(r=>({at:r.at,id:i+1,value:r.key.charCodeAt(0)})),
    {at:load,id:i+1,value:10}
  ]).sort((a,b)=>a.at-b.at);
  let late=0;
  for(let i=0;i<events.length;){
    const when=events[i].at*1e9;
    if(when<m.drums.now)late++;
    m.drums.advance(Math.max(0,when-m.drums.now));
    m.time(Math.floor(m.drums.now/1e9));
    do{
      const {id,value}=events[i++];
      m.symbol(id,value);
    }while(i<events.length&&events[i].at*1e9===when);
    m.cycle();
  }
  const outputs=users.map(({commands},i)=>verify(m,i+1,commands.map(r=>r.key).join('')));
  return {...m.report(),late,commands:events.length-users.length,outputs};
}
