// Adams table 2.3. Descriptive keys, not recovered assembler mnemonics.
import assert from 'node:assert/strict';
import {compileArchive} from '../../docs/imp-self.js';
import {queues} from './report7.mjs';
export const names=[null,'wake','queue','admit','preloaded','disc fault','drum fault',
 'arrival','core fault','limit','strobe','sleep','removed','secondary release',
 'semaphore sleep','drum calculation','remove page','trim page','create','logout',
 'delete','suspend','resume','backup','extra strobe','preload arrival','SVC',
 'drum move','dispatch','write',null,null,'queues','start','stop'];
export function encode(id,process,owner,tick,words=[]){
 assert.ok(names[id]&&Number.isInteger(id));
 const n=2+words.length;
 const b=Buffer.alloc(4*n);
 [id,n,process,owner].forEach((v,i)=>b.writeUInt8(v,i));
 [tick,...words].forEach((v,i)=>b.writeUInt32BE(v>>>0,4+i*4));
 return b;
}
export function decode(bytes){
 const rows=[];
 for(let at=0;at<bytes.length;){
  const n=bytes[at+1];
  assert.ok(names[bytes[at]]&&n>=2&&at+n*4<=bytes.length);
  rows.push([...bytes.subarray(at,at+4),...Array.from({length:n-1},(_,i)=>bytes.readUInt32BE(at+4+i*4))]);
  at+=n*4;
 }
 return rows;
}
export function monitor(m,source,image,usersOnline,mask=0xffffffff){
 const text=source.toUpperCase(),lines=text.split('\n');
 const {addresses,sections}=compileArchive(Buffer.from(text));
 assert.ok(image.subarray(4096,4096+sections[0].length).equals(sections[0]));
 const hooks=[],records=[],g=a=>m.get(a),pid=p=>p?(p-65536)/128+1:0;
 const current=()=>g(41060),level=p=>Number(g(p+120)===1);
 let owner=0,preloading=null,fault=0,next=(Math.floor(m.drums.now/1e10)+1)*1e10;
 function emit(id,p,...words){
  if(id<32&&!(mask&(1<<(id-1))))return;
  const record=encode(id,pid(p),pid(owner),Math.floor(m.drums.now*131072/1e9),words);
  records.push(record);
  return record;
 }
 function alarm(){
  if(m.drums.now<next)return;
  // One observation at the next gate. Never backfill missed observations.
  next=(Math.floor(m.drums.now/1e10)+1)*1e10;
  emit(32,0,...queues(m),usersOnline());
 }
 function hook(line,callback){
  const n=lines.indexOf(line)+1;
  assert.ok(n>0&&lines.lastIndexOf(line)===n-1,line);
  const hits=[...addresses].filter(([,l])=>l===n);
  assert.equal(hits.length,1,line);
  hooks[4096+hits[0][0]]=callback;
 }
 const tails=()=>[1,2,3,4,5].map(i=>g(64740+i*4));
 let prior;
 hook('INTEGER(A+20)=PROC',()=>{prior=tails()});
 hook('INTEGER(S+32)=INTEGER(S+32)+1',()=>{
  if(!prior)return;
  const now=tails(),k=now.findIndex((p,i)=>p!==prior[i]);
  assert.ok(k>=0);
  const p=now[k];
  if(g(p)===0&&g(p+96)===1)emit(1,p,g(p+4));
  emit(2,p,k+1);
  prior=null;
 });
 hook('INTEGER(56560)=INTEGER(56560)+1',p=>emit(24,p));
 const periodic=lines.indexOf('INTEGER(PROC+36)=INTEGER(PROC+36)+INTEGER(CAT(PROC)+44)');
 assert.equal(lines[periodic-1],'STROBE(PROC)');
 const strobe=[...addresses].find(([,n])=>n===periodic);
 assert.ok(strobe);
 hooks[4096+strobe[0]]=p=>emit(10,p,g(p+32));
 hook('INTEGER(PROC+96)=BYTEINTEGER(M+135)',p=>emit(26,p,m.cpu.memory[g(2000)+135],level(p)));
 // Local resource code 1 denotes the category core grant.
 hook('LEAVE(PROC,1)',p=>emit(9,p,1));
 hook('LEAVE(PROC,2)',p=>emit(9,p,2));
 hook('INTEGER(PROC+84)=INTEGER(PROC+84)+1',p=>{fault=p});
 hook('FAIL(14) %IF INTEGER(S+16)<0',p=>{
  if(fault===p&&g(40976)>0)emit(8,p,g(2008)&~4095,g(40976)>>>12);
  fault=0;
 });
 hook('INTEGER(PROC+68)=0',p=>emit(12,p,g(p),g(p+4)));
 hook('FETCH(PROC,SLOTS(PROC),32)',()=>{
  const p=g(g(1988)+708);
  // Preserve the admission time. The guest only discovers how many
  // transfers it needs while iterating over slots, including the master.
  preloading={p,pending:0,transfers:0,record:emit(3,p,0,0)};
 });
 hook('FAIL(13) %UNLESS INTEGER(PROC+96)=1 %OR INTEGER(PROC+96)=3',p=>{
  if(p<72576)emit(g(p+96)===1?11:19,p);
 });
 hook('INTEGER(INTEGER(63400+4*NUMBER(PROC))+20)=0',p=>emit(20,p));
 const finish=lines.indexOf('%INTEGERFN RESERVE(%INTEGER PROC)');
 assert.equal(lines[finish-2],'QUEUE(PROC,3)');
 const end=[...addresses].find(([,n])=>n===finish-1);
 assert.ok(end);
 hooks[4096+end[0]]=()=>{
  const load=preloading;
  load.end=true;
  load.pages=g(load.p+20);
  load.record?.writeUInt32BE(load.pages,8);
  load.record?.writeUInt32BE(load.transfers,12);
  if(!load.pending)emit(4,load.p,load.pages,g(load.p));
  preloading=null;
 };
 const {cpu,drums}=m,step=cpu.step,io=m.io,request=drums.request,observe=m.observe;
 emit(33,0,0,Math.floor(drums.now/1e9));
 cpu.step=function(){
  if(this.state===2)hooks[this.pc]?.(current());
  return step.call(this);
 };
 m.observe=p=>{
  observe?.(p);
  alarm();
  fault=0;
  owner=p;
  let left=g(41012)+g(41004)-g(63340);
  for(let r=65536;r<65536+59*128;r+=128)if(g(r)>=2)left-=g(r+68);
  emit(28,p,level(p),g(41012)-g(41000),left);
 };
 let arrival;
 drums.request=function(site,kind,complete){
  const callback=arrival;
  if(callback)arrival=null;
  return request.call(this,site,kind,()=>{complete();callback?.()});
 };
 m.io=function(){
  const op=g(41024),p=g(41028),slot=g(41032),page=g(slot),frame=g(41036)>>>12;
  if(op===1||op===2){
   if(preloading&&(page===32||g(41064))){
    const load=preloading;
    assert.equal(load.p,p);
    load.pending++;
    load.transfers++;
    arrival=()=>{
     emit(25,p,page*4096,frame);
     load.pending--;
     if(load.end&&!load.pending)emit(4,p,load.pages,g(p));
    };
   }else if(p===fault&&page===(g(2008)>>>12)){
    emit(op===1?5:6,p,page*4096,frame);
    fault=0;
    arrival=()=>emit(7,p);
   }
  }
  io.call(this);
  arrival?.();
  arrival=null;
  alarm();
 };
 return ()=>{
  alarm();
  emit(34,0);
  cpu.step=step;m.io=io;m.observe=observe;drums.request=request;
  return Buffer.concat(records);
 };
}
