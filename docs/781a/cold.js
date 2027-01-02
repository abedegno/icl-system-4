import {Punch} from './punch.js';
// Coupled RDU and file-store experiment. No IMP compiler, installer or
// assembler is invoked here. All guest executable bytes come from media.
import {StateMachine} from '../states.js';
import {initialLoad,startChain,readChain} from '../ipl.js';
import {instructionNs} from '../meter.js';
import {TapeChannel} from './channel.js';
import {Drums} from './drums.js';

const B=4096,perm=36864,s=40960;
const desc=i=>65536+i*2176;
export function format(image){
  if(image.length<52*B||(image.length-52*B)%(B+4))throw Error('Truncated system media');
  const rdu=new Uint8Array(image.subarray(0,52*B)),files=new Map();
  for(let at=52*B;at<image.length;at+=B+4){
    const n=new DataView(image.buffer,image.byteOffset+at).getUint32(0);
    if(n>=163840||files.has(n))throw Error('Invalid system extent');
    files.set(n,new Uint8Array(image.subarray(at+4,at+4+B)));
  }
  return {rdu,files};
}
export class Cold {
  cpu=new StateMachine({bytes:new Uint8Array(),codeEnd:0},1<<20);
  core=new DataView(this.cpu.memory.buffer);
  drums=new Drums();
  punch=new Punch(this);
  channel=new TapeChannel(this);
  drum=new Uint8Array(2048*B);
  privatePages=new Map();
  busyFrames=new Set();
  output=['',''];
  ticks=[0,0,0,0,0,0,0];
  trace=[];
  reads=new Set();
  loads=[];
  constructor(media,now=Date.now){
    this.now=now;
    this.media=media;
    this.six=new DataView(media.rdu.buffer,media.rdu.byteOffset).getUint32(31*B+524)===6;
    if(this.six)this.clock();
    this.day=this.six&&new DataView(media.rdu.buffer,media.rdu.byteOffset).getUint32(31*B+528)===11;
    if(this.day)this.ticks=Array(11).fill(0);
    this.asyncTape=media.rdu[9*4096+2370]!==0;
    media.spare??=new Uint8Array(52*B);
    this.writes=[];
    const {cpu}=this,{rdu}=media;
    if(rdu.length!==52*B)throw Error('Short RDU');
    const records=[rdu.subarray(0,24),rdu.subarray(1024,B),
      ...Array.from({length:15},(_,i)=>rdu.subarray((i+1)*B,(i+2)*B))];
    this.loads=[...initialLoad(cpu,records,0x110)];
    cpu.startDevice=selector=>{
      if(selector===305)return this.punch.start();
      const command=startChain(cpu);
      if(!command||selector!==0x110)return 1;
      this.loads.push(...readChain(cpu,records,selector,command.at,command.key));
      return 0;
    };
    this.run();
  }
  get(at){return this.core.getUint32(at);}
  set(at,x){this.core.setUint32(at,x);}
  page(address,write){
    const {rdu,files}=this.media;
    if(!write)this.reads.add(address);
    if(address>=2000000){
      const id=Math.floor((address-2000000)/4096);
      if(id<1||id>this.ticks.length)throw Error('Invalid workspace page');
      if(!this.privatePages.has(address)){
        const source=this.get(s+116);
        if(source>=2000000)throw Error('Recursive template');
        const first=source?this.page(source,false):null;
        this.privatePages.set(address,first?new Uint8Array(first):new Uint8Array(B));
      }
      return this.privatePages.get(address);
    }
    if(address>=1000000){
      const n=address-1000000;
      if(write||n<(this.day?25:28)||n>51)throw Error('Invalid system read');
      return rdu.subarray(n*B,(n+1)*B);
    }
    if(address>=163840||(address>=81920&&write&&!(address%40960>=16&&address%40960<272)))throw Error('Invalid file-store address');
    if(!files.has(address))files.set(address,new Uint8Array(B));
    return files.get(address);
  }
  io(){
    const op=this.get(s+64),slot=this.get(s+72),site=this.get(slot+4);
    const frame=this.get(s+76),address=this.get(s+112);
    const transfer=(data,at,direction,selector)=>{
      if(data.length!==B)throw Error('Short page');
      const r=this.cpu.store.transfer({data,address:at,direction,selector,key:2});
      if(r.error||r.count!==B)throw Error('Channel check '+r.error+' at '+at);
    };
    const proc=this.get(s+68),barrier=this.get(s+120)!==0;
    if(barrier||this.busyFrames.has(frame))this.drums.drain();
    const drum=(index,at,direction)=>{
      if(index<1||index>2048)throw Error('Invalid drum site');
      const data=this.drum.subarray((index-1)*B,index*B);
      const complete=()=>transfer(data,at,direction,288+((index-1)>>9));
      if(index>1536)return complete();
      const kind=direction==='out'?'write':this.get(s+104)?'prepage':'demand';
      if(barrier){
        this.drums.request(index,kind,complete);
        this.drums.drain();
      }else{
        this.set(proc+92,this.get(proc+92)+1);
        this.busyFrames.add(at);
        this.drums.request(index,kind,()=>{
          complete();
          this.busyFrames.delete(at);
          this.set(proc+92,this.get(proc+92)-1);
        });
      }
    };
    if(op===1)transfer(this.page(address,false),frame,'in',address>=1000000&&address<2000000?272:304);
    else if(op===2)drum(site,frame,'in');
    else if(op===3)drum(site,frame,'out');
    else if(op===4){
      drum(site,217088,'in');
      if(!this.discWrite?.(address))transfer(this.page(address,true),217088,'out',304);
    }else if(op===5){
      drum(site,217088,'in');
      drum(frame,217088,'out');
    }else throw Error('Unknown transfer '+op);
    this.set(s+64,0);
  }
  run(){
    for(const _ of this.slices()){}
    return this.output;
  }
  message(text){
    if(!/^[ -~]{1,63}$/.test(text)||this.cpu.memory[55300])throw Error('Operator buffer unavailable');
    this.cpu.memory.set([text.length,...new TextEncoder().encode(text)],55300);
  }
  *slices(interval=Infinity){
    let remaining=interval;
    const {cpu}=this;
    let elapsed=0;
    cpu.timer=2012;
    cpu.timerTicks=(op,x)=>{
      const ns=instructionNs(op,x);
      elapsed+=ns;
      const i=(this.get(s+100)-65536)/2176;
      this.ticks[i]+=ns*131072;
      const value=Math.floor(this.ticks[i]/1e9);
      this.ticks[i]-=value*1e9;
      return value;
    };
    const start=cpu.steps,budget=this.get(55200)===7?900000000:this.six?300000000:70000000;
    this.trace=[];
    this.drums.history.length=0;
    do{
      if((cpu.state===3&&cpu.opcode===0x80)||cpu.done||cpu.steps-start>budget||cpu.state===4)throw Error('CPU stopped at '+cpu.pc+" "+JSON.stringify(this.trace.slice(-2))+" "+this.get(2008));
      if(cpu.state===2){
        const p=this.get(s+100);
        switch(cpu.pc-perm){
          case 24:throw Error('Supervisor stop '+this.get(s+12)+" page "+this.get(2008)+" "+JSON.stringify(this.trace.slice(-2)));
          case 2300:this.io();break;
          case 2310:this.drums.wait();break;
          case 2320:{
            const m=this.get(2000),v=this.get(m+512),b=53248+v-65536;
            if(![53248,53760].includes(b)||this.get(b+8)>128)throw Error('Console address');
            if(this.consoleWrite){this.consoleWrite(b);break;}
            for(let j=0;j<this.get(b+8);j++)
              this.output[(b-53248)/512]+=String.fromCharCode(cpu.memory[b+144+((this.get(b+12)+j)&127)]);
            break;
          }
          case 2360:{
            const unit=this.get(s+112);
            if(this.asyncTape){this.channel.submit(unit);break;}
            const drive=unit===2?this.volumeDrive:this.backupDrives?.[unit];
            if(!drive&&unit===2){this.set(110964,1);break;}
            if(!drive)throw Error("Backup drive unavailable");
            drive.service();
            break;
          }
          case 2370:this.channel.wait();break;
          case 2380:{
            this.drainOutput?.();
            const station=(this.get(55536)-53248)/512;
            this.output[station]+='\n'+String.fromCharCode(...cpu.memory.subarray(55541,55541+cpu.memory[55540]))+'\n';
            break;
          }
          case 2350:{
            const address=this.get(s+112),write=this.get(s+64)===2;
            let data;
            if(address>=1100000&&address<1100052){
              const offset=(address-1100000)*B;
              data=this.media.spare.subarray(offset,offset+B);
            }else if(address>=91000&&address<91264&&!write)data=this.page(address,false);
            else if((address>=93000&&address<93062)||(address>=90000&&address<=90016)||(address>=82640&&address<=82656))
              data=this.page(address,false);
            else throw Error('Generation channel address');
            // The longer executive source deck marks the six-process pack.
            // Its last descriptor overlaps the old generation buffer at frame 19.
            const dma=this.media.files.has(91258)?114688:77824;
            const result=cpu.store.transfer({data,address:dma,direction:write?'out':'in',selector:address>=1100000?273:304,key:2});
            if(result.error||result.count!==B)throw Error('Generation channel check');
            if(write)this.writes.push(address);
            break;
          }
          case 2340:{
            const id=this.get(p+124);
            for(const key of this.privatePages.keys())
              if(Math.floor((key-2000000)/4096)===id)this.privatePages.delete(key);
            break;
          }
          case 2400:{
            const frame=n=>this.traceFrame?this.traceFrame(n):this.get(204800+4*n)&4095;
            const compiler=frame(1000);
            this.trace.push({resident:this.get(s+40),step:cpu.steps,category:this.get(p+4),reason:this.get(p+44),
              held:this.get(p+20),grant:this.get(p+68),admissions:this.get(p+40),id:this.get(p+124),domain:this.get(p+120),pc:this.get(this.get(2000)+136)&0xffffff,
              ownerJob:this.get(p+124)<=(this.six?6:2)&&this.get(p+8)===1,compiler,compilerRefs:this.get(44212),compilerKey:compiler?cpu.store.storageKey(compiler*B)>>>4:0,
              archive:frame(2470),volume:frame(68),refs:this.get(44200+30*4),base:frame(512),gla:frame(528)});
            break;
          }
          case 2430:this.drums.advance(elapsed);elapsed=0;this.set(2016,Math.floor(this.drums.now/1e9));break;
        }
      }
      if(--remaining===0){
        remaining=interval;
        yield cpu.steps-start;
      }
      if(cpu.state===1&&this.channel.events.length&&
        this.drums.now+elapsed>=this.channel.events[0].end&&(cpu.scratch[32]&16)&&!cpu.testPending){
        this.drums.advance(elapsed);elapsed=0;
        this.channel.complete(true);
      }
      if(this.pendingOutput)this.advanceOutput();
      if(this.waitingInput)this.pollLine();
      try{cpu.step();}catch(e){throw Error(e.message+" P"+cpu.state+" PC "+cpu.pc+" steps "+cpu.steps+" R10 "+cpu.regs[10]);}
    }while(cpu.state!==2||cpu.pc!==perm+2330);
    this.drainOutput?.();
    if(this.punch.pending&&this.get(desc(this.six?6:2)+96)===25)return this.output;
    if(this.get(desc(this.six?6:2)+96)!==1)throw Error('DEMONS stop '+this.get(desc(this.six?6:2)+96)+' '+this.output.join(' '));
    for(let i=0;i<(this.six?6:2);i++)if(this.get(55416+16*i)&&![1,17].includes(this.get(desc(i)+96)))
      throw Error('Guest stop '+this.get(desc(i)+96));
    return this.output;
  }
  operator(line){
    if(line==='WEEKLY'||line==='DAILY'||line==='MIGRATE'||line==='RECOVER')return 'MOUNT BACKUP TAPES';
    if(!/^[A-Z]{1,63}$/.test(line)||this.get(55204))throw Error('Operator unavailable');
    this.cpu.memory.set([line.length,...new TextEncoder().encode(line)],55000);
    this.output=['',''];
    this.run();
    return String.fromCharCode(...this.cpu.memory.subarray(55101,55101+this.cpu.memory[55100]));
  }
  lines(...lines){
    this.input(lines);
    return this.run();
  }
  clock(){
    const now=this.now();
    this.set(164640,Math.floor(now/1000));
    this.set(164644,this.media.tariff===1972?1972:1976);
    this.set(164648,Math.floor(now/86400000));
    this.set(164652,0);
  }
  input(lines){
    if(this.six)this.clock();
    const stamp=new Date(this.now()).toISOString().slice(0,19).replace('T',' ');
    this.cpu.memory.set([stamp.length,...new TextEncoder().encode(stamp)],40*4096+400);
    if(this.get(55204))throw Error('System closed');
    this.output=['',''];
    lines.forEach((line,i)=>{
      if(line==null)return;
      if(i>1||!/^[ -~]{0,120}$/.test(line))throw Error('Invalid line');
      const b=53248+512*i;
      const bytes=new TextEncoder().encode(line+'\n');
      this.set(b,bytes.length);
      bytes.forEach((x,k)=>this.cpu.memory[b+16+((this.get(b+4)+k)&127)]=x);
    });
  }
}
