import {Drums} from './drums.mjs';
import {readFileSync} from 'node:fs';
import {MPS,compileLive} from '../mps74/machine.mjs';
import {compilerTask,start} from '../../docs/imp-self.js';
import {origin,gla,frame,base} from '../../docs/imp-object.js';
import {put} from '../../docs/resident.js';
import {flags} from '../../docs/states.js';
import {instructionNs} from '../../docs/meter.js';

const source=file=>readFileSync(new URL(file,import.meta.url),'ascii');
const program=compileLive(source('domains.imp')+'\n'+source('live.imp'));
const size=4096,bias=64;
function image(memory,options){
  // The bootstrap normally stops on entry to 40. End via an actual SVC.
  memory.set([0x0a,2],40);
  const master=new Uint8Array(size),v=new DataView(master.buffer);
  v.setUint32(128,flags.svc|flags.clock|flags.illegal|flags.privileged|flags.address|flags.divide);
  v.setUint32(132,bias*size+0x02000600);
  v.setUint32(136,origin);
  [origin,frame,base,gla].forEach((word,i)=>v.setUint32(184+i*4,word));
  const pages=new Map([[32,master]]);
  for(let i=0;i<memory.length;i+=size)pages.set(bias+i/size,memory.subarray(i,i+size));
  return {...options,pages,memory};
}
export function compiler(text,options){
  const task=compilerTask(text);
  return {...image(task.memory,options),finish:steps=>task.finish(steps,40)};
}
export function application(obj,options){
  const {cpu,v}=start(obj,8388608);
  if(options?.station)put(cpu.memory,base+1500,' SVC 3');
  put(cpu.memory,base+1850,` LA 2,1
 CR 0,2
 BC 8,1900(12)
 LA 2,3
 CR 0,2
 BC 7,1512(12)
 LA 0,5
 BC 15,1512(12)`);
  put(cpu.memory,base+1900,' ST 15,60(11)\n SVC 1\n LM 7,15,28(11)\n BCR 15,15');
  for(const link of obj.links)
    if(link.name==='S#IOCP')v.setUint32(gla+link.offset+8,base+1850);
  return {...image(cpu.memory,options),finish:()=>{
    const end=v.getUint32(3400);
    if(end<6000000 || end>6004096)throw Error('Bad output cursor');
    return new TextDecoder().decode(cpu.memory.subarray(6000000,end));
  }};
}

export class System781A extends MPS {
  constructor(workloads,options={}){
    super(workloads,{program,...options});
    this.workloads=workloads;
    this.drums=new Drums(options.phases);
    this.dispatches=[];
    this.busyFrames=new Set();
    this.elapsed=0;
    const {cpu,unit}=this;
    put(cpu.memory,unit.perm+2320,' BCR 15,15');
    put(cpu.memory,unit.perm+2310,' BCR 15,15');
    put(cpu.memory,1024,' PC 1200,4');
    put(cpu.memory,1200,' ST 15,2004\n PC 1200,4');
    put(cpu.memory,1216,' XC 2004(4),2004\n SSP 5(1),2008\n PC 1200,4');
    put(cpu.memory,unit.perm+2400,source('gate.uc'));
    put(cpu.memory,unit.perm+2500,source('keys.uc'));
    cpu.scratch[0]=(131<<24)|60000;
    cpu.scratch[4]=1216;
    cpu.timer=2012;
    this.meters=workloads.map(()=>({ns:0,instructions:0,fraction:0}));
    cpu.timerTicks=(op,second)=>{
      const meter=this.meters[this.id(this.get(41060))-1];
      const ns=instructionNs(op,second);
      this.elapsed+=ns;
      meter.ns+=ns;
      meter.instructions++;
      meter.fraction+=ns*131072;
      const ticks=Math.floor(meter.fraction/1e9);
      meter.fraction-=ticks*1e9;
      return ticks;
    };
  }
  device(offset){
    if(offset===2310)this.drums.wait();
    if(offset===2400){
      const p=this.get(41060);
      if(this.get(p+92))throw Error('Dispatch before transfer completion');
      this.dispatches.push({id:this.id(p),category:this.get(p+4),queue:this.get(p),
        at:this.drums.now,pending:this.drums.pending.length+Number(!!this.drums.active)});
    }
    if(offset===2430){
      this.drums.advance(this.elapsed);
      this.elapsed=0;
    }
    if(offset===2430 || offset===2310)this.set(2016,Math.floor(this.drums.now/1e9));
  }
  transfer({op,p,slot,site,addr},perform){
    const d=this.drums;
    // P2 can return a frame to the free list while its write is queued.
    // Complete the old DMA before loading a different page into it.
    if(op<=3 && this.busyFrames.has(addr))d.drain();
    if(op>=4 || slot===p+128 || site>this.real || addr===221184){
      d.drain();
      if(op===5){
        d.request(addr,'write',perform);
        return d.drain();
      }
      if(op===1 || site>this.real)return perform();
      d.request(site,op===3?'write':'demand',perform);
      return d.drain();
    }
    if(op===1)return perform();
    const kind=op===3?'write':this.get(41064)?'prepage':'demand';
    this.busyFrames.add(addr);
    this.set(p+92,this.get(p+92)+1);
    d.request(site,kind,()=>{
      perform();
      this.busyFrames.delete(addr);
      this.set(p+92,this.get(p+92)-1);
    });
  }
  statistics(id){
    const p=this.proc(id);
    return {ticks:this.get(p+76),dispatches:this.get(p+80),faults:this.get(p+84),
      clocks:this.get(p+88),category:this.get(p+4),admissions:this.get(p+40)};
  }
  matrix(){
    return Array.from({length:20},(_,i)=>
      Array.from({length:20},(_,j)=>this.get(58368+4*(20*i+j))));
  }
  run(){
    this.workloads.forEach((job,i)=>this.wake(i+1));
    return this.resume();
  }
  idle(seconds){
    if(!Number.isInteger(seconds)||seconds<0)throw Error('Invalid idle interval');
    this.drums.advance(seconds*1e9);
    this.time(Math.floor(this.drums.now/1e9));
    this.drums.drain();
  }
  input(id,symbol){
    const p=this.proc(id);
    if(this.get(p+96)!==1||this.get(p)!==0)throw Error('No terminal wait');
    if(!Number.isInteger(symbol)||symbol<0||symbol>127)throw Error('Invalid ISO symbol');
    this.set(p+100,symbol);
    this.wake(id);
    return this.resume();
  }
  cycle(){
    this.event(12);
    this.drums.drain();
  }
  resume(){
    this.cycle();
    return this.workloads.map((job,i)=>{
      if(this.state(i+1).queue!=='sleep')throw Error('Unfinished job '+(i+1));
      const reason=this.get(this.proc(i+1)+96);
      if(reason===1)return null;
      if(reason!==2)throw Error('Guest stop '+reason);
      return job.finish(this.meters[i].instructions);
    });
  }
}
