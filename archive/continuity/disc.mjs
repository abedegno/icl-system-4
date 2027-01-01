// Logical payload experiment. No assumption about magnetic sector headers.
// Report 2 scan 24 and Report 4 scan 8 disagree on the cylinder count.
import {quadrantPage} from '../fidelity/geometry.mjs';
const page=4096,track=10240,quadrant=40960;
function check(value,limit){
 if(!Number.isInteger(value)||value<0||value>=limit)throw RangeError('Invalid disc address');
}
export function logical({device,cylinder,slot},count){
 if(count!==1023&&count!==1024)throw RangeError('Unknown geometry');
 check(device,2);check(cylinder,count);check(slot,80);
 return (device*2+(cylinder&1))*quadrant+80*Math.floor(cylinder/2)+slot;
}
export function spans(n,count){
 check(n,quadrant*4);
 const address=quadrantPage(Math.floor(n/quadrant),n%quadrant,count);
 const {device,cylinder,slot}=address;
 const out=[];
 for(let done=0;done<page;){
  const at=slot*page+done,offset=at%track;
  const bytes=Math.min(page-done,track-offset);
  out.push({device,cylinder,head:Math.floor(at/track),offset,bytes});
  done+=bytes;
 }
 return out;
}
// Each track carries five half-pages. Store a presence mask so zero-filled
// pages are distinguishable from absent ones. Masks are a local convention.
export function pack(files,count){
 if(![1023,1024].includes(count))throw Error('Unknown geometry');
 const tracks=new Map();
 for(const [n,data] of files){
  if(!(data instanceof Uint8Array)||data.length!==page)throw Error('Incomplete page');
  let start=0;
  for(const {device,cylinder,head,offset,bytes} of spans(n,count)){
   const id=(device*count+cylinder)*32+head;
   if(!tracks.has(id))tracks.set(id,{mask:0,data:new Uint8Array(track)});
   const row=tracks.get(id),mask=((1<<(bytes/2048))-1)<<(offset/2048);
   if(row.mask&mask)throw Error('Duplicate page');
   row.mask|=mask;
   row.data.set(data.subarray(start,start+bytes),offset);
   start+=bytes;
  }
 }
 return {count,tracks:[...tracks].sort(([a],[b])=>a-b)};
}
export function unpack({count,tracks}){
 const files=new Map(),seen=new Set();
 if(![1023,1024].includes(count))throw Error('Unknown geometry');
 for(const [id,{mask,data}] of tracks){
  check(id,64*count);
  if(seen.has(id))throw Error('Aliased track');
  seen.add(id);
  check(mask,32);
  if(!mask||!(data instanceof Uint8Array)||data.length!==track)throw Error('Invalid track');
  const device=Math.floor(id/(32*count)),cylinder=Math.floor(id/32)%count;
  for(let i=0;i<5;i++)if(mask&(1<<i)){
   const half=(id%32)*5+i;
   const n=logical({device,cylinder,slot:half>>1},count);
   if(!files.has(n))files.set(n,{parts:0,data:new Uint8Array(page)});
   const p=files.get(n);
   p.parts|=1<<(half&1);
   p.data.set(data.subarray(i*2048,i*2048+2048),(half&1)*2048);
  }
 }
 for(const [n,p] of files){
  if(p.parts!==3)throw Error('Missing half-page');
  files.set(n,p.data);
 }
 return files;
}
