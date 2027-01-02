import {Admission,timed,check} from './admission.js';
import {compiler,application} from './system.js';
import {Channel} from './cohort.js';
import {placeIMP,put} from '../resident.js';
import {compileArchive} from '../imp-self.js';
import deck from './scale-deck.js';
const enc=new TextEncoder(),decode=new TextDecoder();
const compile=text=>compileArchive(enc.encode(text.toUpperCase()));
const program=compile(deck.p);
const director=new Uint8Array(204800);
placeIMP(director,compile(deck.dir),196608,147456,151552,200704);
export const name=i=>'USER'+String(i).padStart(2,'0');
function string(b,a,s){b[a]=s.length;b.set(enc.encode(s),a+1)}
export function index(i){
 const b=new Uint8Array(4096),v=new DataView(b.buffer);
 string(b,0,name(i));
 v.setUint32(8,224);v.setUint32(12,3200);v.setUint32(16,1);
 for(let k=3200;k<4092;k+=4)v.setUint32(k,k+4);
 string(b,20,'BASEFILE');string(b,29,'SS#GLA');
 const f=128+24*83;
 string(b,f,'S');b[f+9]=15;
 v.setUint16(f+18,1);v.setUint16(f+22,1000+i);
 return b;
}
function task(i,store){
 const t=compiler('%begin\n%endofprogram\n');
 const m=t.pages.get(32),v=new DataView(m.buffer);
 m.copyWithin(720,128,240);m.fill(0,132,240);
 v.setUint32(132,0x02000600);v.setUint32(136,196608);
 [196608,151552,200704,147456].forEach((n,j)=>v.setUint32(184+4*j,n));
 for(const n of [36,37,48,49])t.pages.set(n,director.slice(4096*n,4096*(n+1)));
 store.forEach((page,j)=>t.pages.set(192+j,page));
 return t;
}
export class Scale extends Admission{
 constructor(count,options={}){
  check(Number.isInteger(count)&&count>0&&count<=55,'Station count');
  const store=options.store??Array.from({length:count},(_,i)=>index(i+1));
  const tasks=Array.from({length:count},(_,i)=>task(i+1,store));
  super(tasks,{...timed,...options,program:options.trialP2?compile(options.trialP2):program});
  this.files=options.files??store.map(()=>new Uint8Array(4096));
  this.store=store;this.tasks=tasks;
  if(options.group!==false){
   this.cpu.scratch[37]|=0x100;
   put(this.cpu.memory,this.unit.perm+2500,deck.keys);
  }
  this.drums=new Channel(this);
  const submit=this.drums.request.bind(this.drums);
  this.drums.request=(...args)=>{this.issued++;submit(...args)};
  put(this.cpu.memory,this.unit.perm+2340,' BCR 15,15');
 }
 proc(i){return 65536+128*(i-1)}
 id(p){return 1+(p-65536)/128}
 port(i){return this.get(63400+4*(i-1))}
 list(i){return this.get(60512+4*(i-1))}
 pages(i){
  const a=[],base=this.list(i);
  if(base)for(let s=base;s<base+1792;s+=16)if(this.get(s+4))
   a.push({page:this.get(s),site:this.get(s+4),frame:this.get(s+8)});
  return a;
 }
 io(){
  // The P2 move request supplies a disc page from the master map.
  const address=this.get(41076);
  if(address){
   const p=this.get(41028);
   check(address>=1001&&address<=1000+this.files.length,'Disc address');
   this.jobs[this.id(p)-1].set(512,this.files[address-1001]);
  }
  super.io();
 }
 device(off){
  if(off===2340){
   this.sync();
   if(this.fence){
    while(!this.fence.done){this.fences++;this.drums.wait()}
    this.fence=null;
    if(this.drums.active||this.drums.pending.length)this.overlap++;
   }
  }
  super.device(off);
 }
 transfer(req,perform){
  this.sync();
  const {op,p,slot,site,addr}=req,d=this.drums;
  check(!this.fence,'Incomplete selector fence');
  if(site>this.real){
   if(op!==5){
    while(this.busyFrames.has(addr)){this.fences++;d.wait()}
    this.pseudo++;return perform();
   }
   this.migrations++;
   while(d.active?.site===addr||d.pending.some(r=>r.site===addr)){this.fences++;d.wait()}
   const fence=this.fence={done:false};
   d.request(addr,'write',()=>{perform();fence.done=true});
   return;
  }
  if(op<=3)while(this.busyFrames.has(addr)){this.fences++;d.wait()}
  if(op===1)return perform();
  while(d.active?.site===site||d.pending.some(r=>r.site===site)){this.fences++;d.wait()}
  const n=this.get(slot);
  const common=n===48||n===49||(n>=552&&n<=578);
  if(!common&&op!==4&&slot!==this.list(this.id(p))&&addr!==221184)return super.transfer(req,perform);
  const fence=this.fence={done:false};
  d.request(site,op===3?'write':'demand',()=>{perform();fence.done=true});
 }
 pseudo=0;migrations=0;
 refs=[0,0];locked=0;
 audit(){
  this.owners();
  const p=this.get(41060),i=this.id(p),t=this.get(60000+4*(i-1));
  check(this.cpu.grouped===(this.options.group!==false),'Storage key mode');
  check(this.cpu.scratch[0]>>>0===0x9f000000+t,'Root');
  const frame=n=>this.get(this.get(t+4*(n>>4))+4*(n&15))&4095;
  if(!this.get(p+116)){
   check(frame(16+Math.floor((i-1)/14))===(this.port(i)>>12),'Ring');
   check(frame(32)===this.get(this.list(i)+8)>>12,'Master');
  }
  for(const {page,frame:f} of this.pages(i)){
   if(!f||page===32)continue;
   check(frame(page)===(f>>12)&&!this.busyFrames.has(f),'Stale mapping '+page);
   const k=page>=552&&page<=578?page-551:page===48||page===49?page-20:0;
   if(k){
    check(this.get(44032+4*k)===f&&this.cpu.store.storageKey(f)>>>4===3,'Shared key');
    const j=Number(k<=27);
    this.refs[j]=Math.max(this.refs[j],this.get(44200+4*k));
   }
   this.checked++;
  }
 }
 cycle(){
  this.event(12);this.drums.drain();this.sync();
  check(this.issued===this.drums.history.length,'Completions');
  check(!this.owners()&&this.get(41000)===this.get(63340)&&!this.busyFrames.size,'Frame leak');
  this.locked=Math.max(this.locked,this.get(63340));
 }
 open(ids){
  check(ids.length===new Set(ids).size&&ids.every(i=>Number.isInteger(i)&&i>=1&&i<=this.jobs.length&&!this.port(i)&&!this.get(this.proc(i)+96)),'Invalid activation');
  for(const i of ids)this.wake(i);
  this.cycle();
 }
 send(lines){
  check(lines.length<=this.jobs.length,'Unknown station');
  const records=lines.map((s,j)=>{
   if(s==null)return null;
   const b=this.port(j+1);
   check(b&&!this.get(b)&&this.get(this.proc(j+1)+96)===1&&/^[ -~]{1,127}$/.test(s),'Station '+(j+1));
   return enc.encode(s);
  });
  records.forEach((data,j)=>{
   if(!data)return;
   const b=this.port(j+1);
   for(let n=0;n<data.length;n++)this.cpu.memory[b+32+((this.get(b+4)+n)&127)]=data[n];
   this.set(b,data.length);
   this.wake(j+1);
  });
  this.cycle();
 }
 replies(){
  return this.tasks.map((_,j)=>{
   const b=this.port(j+1);
   if(!b)return '';
   const n=this.get(b+8),end=this.get(b+12);
   check(n>=0&&n<=127,'Ring length');
   this.set(b+8,0);
   return decode.decode(Uint8Array.from({length:n},(_,k)=>this.cpu.memory[b+160+((end-n+k)&127)]));
  });
 }
 objects(){
  return this.tasks.map((t,j)=>{
   check(this.get(this.proc(j+1)+96)===2,'Compiler exit');
   return t.finish(this.meters[j].instructions);
  });
 }
}
export function execute(objects,raw=false){
 const m=new Admission(objects.map(o=>application(o)),timed);
 const results=m.run();
 return raw?results:results.map(Number);
}
