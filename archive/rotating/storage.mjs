// Local file envelope. Payload positions count 32 tracks of 10240 bytes
// per cylinder. An independent bitmap distinguishes absent and zero pages.
import {openSync,closeSync,readSync,writeSync,ftruncateSync,fsyncSync,readFileSync,writeFileSync,fstatSync} from 'node:fs';
import {join} from 'node:path';
import {spans} from '../continuity/disc.mjs';
import {Rotating} from './machine.mjs';
const bitmap=20480,header=32,page=4096;
export class Tracks {
 constructor(dir,initial,count=1024){
  if(![1023,1024].includes(count))throw Error('Cylinder count');
  this.count=count;
  const size=header+bitmap+count*64*10240;
  this.fd=openSync(join(dir,'tracks'),'object'===typeof initial?'wx+':'r+');
  this.bits=Buffer.alloc(bitmap);
  const signature=Buffer.alloc(header);
  signature.write('4/75 trial '+count);
  try{
   if(initial){
    ftruncateSync(this.fd,size);
    this.transfer(signature,0,true);
    for(const [n,data] of initial)this.set(n,data);
   }else{
    const bytes=Buffer.alloc(header);
    this.transfer(bytes,0,false);
    if(!signature.equals(bytes)||fstatSync(this.fd).size!==size)throw Error('Wrong track image');
    this.transfer(this.bits,header,false);
   }
  }catch(e){closeSync(this.fd);throw e;}
 }
 transfer(data,at,write){
  const operation=write?writeSync:readSync;
  for(let i=0;i<data.length;){
   const n=operation(this.fd,data,i,data.length-i,at+i);
   if(!n)throw Error('Short track transfer');
   i+=n;
  }
 }
 has(n){return !!(this.bits[n>>3]&(128>>(n&7)));}
 access(n,data,write){
  let cursor=0;
  for(const {device,cylinder,head,offset,bytes} of spans(n,this.count)){
   const track=(device*this.count+cylinder)*32+head;
   this.transfer(data.subarray(cursor,cursor+bytes),header+bitmap+track*10240+offset,write);
   cursor+=bytes;
  }
 }
 get(n){
  if(!this.has(n))return;
  const b=new Uint8Array(page);
  this.access(n,b,false);
  return b;
 }
 set(n,data){
  if(!(data instanceof Uint8Array)||data.length!==page)throw Error('Short page');
  this.access(n,data,true);
  if(!this.has(n)){
   const i=n>>3;
   this.bits[i]|=128>>(n&7);
   this.transfer(this.bits.subarray(i,i+1),header+i,true);
  }
 }
 close(){try{fsyncSync(this.fd);}finally{closeSync(this.fd);}}
}
export class DiscMachine extends Rotating {
 constructor(dir,clock,initial,count){
  const path=join(dir,'rdu');
  if(initial)writeFileSync(path,initial.rdu,{flag:'wx'});
  const rdu=new Uint8Array(readFileSync(path));
  const files=new Tracks(dir,initial?.files,count);
  try{super({files,rdu},clock);}catch(e){files.close();throw e;}
  this.dir=dir;
 }
 page(address,write){
  const data=super.page(address,write);
  if(write&&address<163840)this.deposit={address,data};
  return data;
 }
 io(){
  this.deposit=null;
  super.io();
  if(this.deposit)this.media.files.set(this.deposit.address,this.deposit.data);
  this.deposit=null;
 }
 close(){
  try{
   if(!this.get(55204))throw Error('Close the guest before ejecting media');
   // Active-store contents are inspectable, never cold-boot mappings.
   for(let n=0;n<3;n++)writeFileSync(join(this.dir,'drum'+n),this.drum.subarray(n<<21,(n+1)<<21));
  }finally{this.media.files.close();}
 }
}
