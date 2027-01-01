// Unpaged P2 session. IMP chooses the processor, site and transfer direction.
import {readFileSync} from 'node:fs';
import {compile918} from '../../docs/imp-self.js';
import {StateMachine} from '../../docs/states.js';
import {placeIMP,put} from '../../docs/resident.js';
import {categories,choice} from './table.mjs';

const source=readFileSync(new URL('scheduler.imp',import.meta.url),'ascii');
const object=compile918(source);
export function compileLive(extension){
  return compile918(source.replace('! LIVE ROUTINES',()=>extension)
    .replace('! LIVE ENTRY','runall %if op=12\nretire(p) %if op=13').replace(/^ *!.*$/gm,'').replace(/^ +/gm,''));
}
const s=40960,start=65536,stride=2176,size=4096,buffer=221184,scratch=217088;
const names=['sleep','waiting','interrupted','normal','penalized','suspended'];
function check(n,low,high){
  if(!Number.isInteger(n)||n<low||n>high)throw RangeError('Invalid MPS parameter '+n);
  return n;
}
export class MPS {
  cpu=new StateMachine({bytes:new Uint8Array(),codeEnd:0},1<<20);
  view=new DataView(this.cpu.memory.buffer);
  unit;
  transfers=[];
  constructor(jobs,{core=201,drums=3,pseudo=512,lowLimit=63,pressure=1,minimumFree=-1,program=object,globalAt=16384}={}){
    this.unit=placeIMP(this.cpu.memory,program,4096,globalAt,32768,36864,globalAt-4096);
    this.jobs=jobs.map(job=>new Map(job.pages));
    this.real=check(drums,1,4)*512;
    this.total=this.real+check(pseudo,0,512);
    this.drum=new Uint8Array(size*this.total);
    const {cpu,unit}=this;
    put(cpu.memory,1024,' PC 0,4');
    put(cpu.memory,unit.perm+2300,' BCR 15,15');
    cpu.scratch[37]=0x02000000;
    for(let a=4096;a<scratch;a+=512)cpu.store.storageKey(a,false,0x20);
    categories.forEach((row,i)=>row.forEach((x,j)=>this.set(41216+48*(i+1)+4*j,x)));
    cpu.memory.set(choice,42240);
    this.set(s+24,this.proc(check(jobs.length,1,63)));
    this.set(s+48,check(lowLimit,1,63));
    this.set(s+52,check(core,1,201));
    this.set(s+56,this.real);
    this.set(s+60,this.total);
    this.pressure(pressure);
    this.set(s+84,check(minimumFree,-1,core));
    jobs.forEach(({category=1,batch=false,short=false},i)=>{
      const p=this.proc(i+1);
      this.set(p+4,check(category,1,20));
      this.set(p+8,Number(batch));
      this.set(p+64,Number(short));
    });
  }
  set(at,n){this.view.setInt32(at,n);}
  get(at){return this.view.getInt32(at);}
  proc(id){return start+stride*(check(id,1,this.jobs.length)-1);}
  id(p){return check(1+(p-start)/stride,1,this.jobs.length);}
  io(){
    const op=this.get(s+64),p=this.get(s+68),slot=this.get(s+72),addr=this.get(s+76);
    const id=p?this.id(p):0,page=this.get(slot);
    const site=check(this.get(slot+4),1,this.total);
    const bytes=n=>this.drum.subarray((n-1)*size,n*size);
    const transfer=(data,address,direction,selector)=>{
      if(data.length!==size)throw Error('Expected one 4 KiB page');
      const r=this.cpu.store.transfer({data,address,direction,selector,key:2});
      if(r.error||r.count!==size)throw Error('Page transfer failed');
    };
    const device=n=>n>this.real?300:288+Math.floor((n-1)/512);
    const disc=()=>{
      const files=this.jobs[id-1];
      if(!files.has(page))files.set(page,new Uint8Array(size));
      return files.get(page);
    };
    const perform=()=>{
      switch(op){
        case 1: transfer(disc(),addr,'in',304);break;
        case 2: transfer(bytes(site),addr,'in',device(site));break;
        case 3: transfer(bytes(site),addr,'out',device(site));break;
        case 4:
          transfer(bytes(site),scratch,'in',device(site));
          transfer(disc(),scratch,'out',304);break;
        case 5:
          check(addr,1,this.real);
          transfer(bytes(site),scratch,'in',device(site));
          transfer(bytes(addr),scratch,'out',device(addr));break;
        default: throw Error('Unknown P2 transfer');
      }
    };
    this.transfer({op,p,slot,site,addr},perform);
    this.transfers.push({op,id,page,site,device:device(site),track:((site-1)%512)>>2,record:2*((site-1)%4)});
    this.set(s+64,0);
  }
  transfer(request,perform){perform();}
  event(op,id=1,arg=0){
    const {cpu,unit}=this;
    this.set(s,op);this.set(s+4,this.proc(id));this.set(s+8,arg);this.set(s+12,0);
    cpu.monitor(1024);
    cpu.scratch[38]=unit.code;
    cpu.bank(2).set([unit.code,unit.stack,unit.perm,unit.global],10);
    cpu.step();
    const initial=cpu.steps;
    while(cpu.state!==2 || cpu.pc!==unit.perm+24){
      if(op===12 ? cpu.state===4 || cpu.steps-initial>100000000 :
         cpu.state!==2||cpu.paged||cpu.steps-initial>5000000)
        throw Error('P2 stopped at '+cpu.pc.toString(16)+' during event '+op);
      if(cpu.state===2 && cpu.pc===unit.perm+2300)this.io();
      if(op===12 && cpu.state===2)this.device(cpu.pc-unit.perm);
      cpu.step();
    }
    if(this.get(s+12))throw Error('MPS stop '+this.get(s+12));
    return this.get(s+16);
  }
  pressure(level){this.set(s+80,check(level,1,3));}
  shared(pages){this.set(s+44,check(pages,0,this.get(s+40)));}
  time(seconds){this.set(s+20,check(seconds,this.get(s+20),0x7fffffff));this.event(8);}
  wake(id){this.event(1,id);}
  admit(){const p=this.event(2);return p&&this.id(p);}
  dispatch(){const p=this.event(3);return p&&this.id(p);}
  access(id,page,write=false){
    const f=this.event(write?5:4,id,check(page,0,4095));
    if(f<0)throw Error('Active allocation exhausted');
    return f?this.cpu.memory.subarray(f,f+size):null;
  }
  charge(id,ticks){
    const {slice,strobe,ticks:remaining}=this.state(id);
    this.event(6,id,check(ticks,1,Math.min(slice,strobe,remaining)));
  }
  sleep(id){this.event(7,id);}
  disconnect(id,page){this.event(9,id,check(page,0,4095));}
  migrate(){if(this.total>this.real)this.event(10);}
  workingSet(master){
    if(master.length!==size || ![2048,2560,3072,3584].includes(
      new DataView(master.buffer,master.byteOffset,size).getUint32(68)))throw Error('Invalid master page');
    this.cpu.memory.set(master,scratch);
    this.event(11);
    const result=new Set();
    for(let n=0;n<4096;n++)if(this.cpu.memory[57344+(n>>3)]&(128>>(n&7)))result.add(n);
    return result;
  }
  state(id){
    const p=this.proc(id),word=n=>this.get(p+n);
    return {queue:names[word(0)],category:word(4),core:word(20),active:word(24),
      periods:word(28),ticks:word(32),strobe:word(36),entries:word(40),
      transition:word(44),reductions:word(60),allocation:word(68),slice:word(72)};
  }
  pages(id){
    const p=this.proc(id),a=[];
    for(let at=p+128;at<p+stride;at+=16)if(this.get(at+4))
      a.push({page:this.get(at),site:this.get(at+4),frame:this.get(at+8)});
    return a;
  }
}
