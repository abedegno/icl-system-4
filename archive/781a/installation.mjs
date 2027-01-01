import {readFileSync} from 'node:fs';
import {System781A,compiler,application} from './system.mjs';
import {compile918} from '../../docs/imp-self.js';
import {assemble} from '../../docs/usercode.js';
import {placeIMP} from '../../docs/resident.js';
import {gla,base} from '../../docs/imp-object.js';

const source=file=>readFileSync(new URL(file,import.meta.url),'ascii');
const director=compile918(source('director.imp'));
const bci=compile918(source('bci.imp').replace('! LOADER',()=>source('loader.imp')));
const read=assemble(source('read.uc')).bytes;
const code=7208960,block=4096;
export function install(id,files){
  const job=compiler('%begin\n%endofprogram');
  const memory=job.memory;
  const d=new Uint8Array(262144);
  placeIMP(d,director,196608,147456,151552,200704);
  for(let i=36;i<64;i++)job.pages.set(i,d.subarray(i*block,(i+1)*block));
  // The Director sees the first 32 segments. User addresses start above them.
  for(let i=2047;i>=0;i--)job.pages.set(512+i,job.pages.get(64+i));
  for(let i=64;i<512;i++)job.pages.delete(i);
  const disk=files??new Uint8Array(129*block);
  if(disk.length!==129*block)throw Error('Invalid disc extent');
  job.pages.set(64,disk.subarray(0,block));
  for(let i=0;i<128;i++)job.pages.set(256+i,disk.subarray((i+1)*block,(i+2)*block));
  const unit=placeIMP(memory,bci,code,code+8192,code+12288,code+16384,8192);
  const v=new DataView(job.pages.get(32).buffer);
  job.pages.get(32).set([6,71,85,69,83,84,48+id],516);
  v.setUint32(512,65536+(id-1)*512);
  v.setUint32(132,0x02200600);
  v.setUint32(136,code);
  [code,unit.stack,unit.perm,unit.global].forEach((x,i)=>v.setUint32(184+4*i,x));
  memory.copyWithin(7417856,0,4096);
  memory.copyWithin(7405568,gla,gla+4096);
  memory.copyWithin(7409664,base,base+4096);
  memory.set(application(bci,{station:true}).memory.subarray(base,base+4096),7413760);
  if(read.length>2048)throw Error('Reader overlaps LPUT');
  memory.set(read.subarray(1900),7413760+1900);
  return job;
}
export class Installation extends System781A {
  constructor(discs=[]){
    super([install(1,discs[0]),install(2,discs[1])]);
    this.cpu.scratch[0]=(159<<24)|60000;
    this.output=['',''];
    for(const id of [1,2]){
      this.set(this.proc(id)+124,id);
      this.wake(id);
    }
    this.cycle();
  }
  transfer(request,perform){
    const {slot,op}=request;
    const n=this.get(slot);
    super.transfer(request,perform);
    // A second mapping may be installed immediately after a shared read.
    if(op===2 && ((n>=48&&n<=49)||(n>=1000&&n<=1026)))this.drums.drain();
  }
  device(offset){
    super.device(offset);
    if(offset===2400){
      const p=this.get(41060);
      const item=this.dispatches.at(-1);
      item.domain=this.get(p+120);
      item.frame=this.get(204800+4*1000)&4095;
      item.gla=this.get(204800+4*518)&4095;
      item.references=this.get(44212);
      item.key=item.frame?this.cpu.store.storageKey(item.frame*4096)>>>4:0;
    }
    if(offset===2320){
      const i=this.id(this.get(41060))-1,b=53248+512*i;
      for(let j=0;j<this.get(b+8);j++)
        this.output[i]+=String.fromCharCode(this.cpu.memory[b+144+((this.get(b+12)+j)&127)]);
    }
  }
  files(id){
    const bytes=new Uint8Array(129*block);
    bytes.set(this.jobs[id-1].get(64));
    for(let i=0;i<128;i++)bytes.set(this.jobs[id-1].get(256+i),(i+1)*block);
    return bytes;
  }
  lines(...lines){
    this.output=['',''];
    this.dispatches.length=0;
    this.transfers.length=0;
    this.drums.history.length=0;
    lines.forEach((line,i)=>{
      if(line==null)return;
      if(i>1||!/^[ -~]{0,120}$/.test(line))throw Error('Invalid console line');
      const b=53248+512*i,p=this.proc(i+1);
      if(this.get(p+96)!==1)throw Error('No wait '+this.get(p+96));
      const bytes=new TextEncoder().encode(line+'\n');
      this.set(b,bytes.length);
      bytes.forEach((x,k)=>this.cpu.memory[b+16+((this.get(b+4)+k)&127)]=x);
      this.set(p+112,this.get(p+76)+524288);
      this.set(p+116,this.get(p+80)+1500);
      this.wake(i+1);
    });
    this.cycle();
    return this.output;
  }
}
