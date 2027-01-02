import {media} from './target.mjs';
// Local non-contiguous test file. Sections descend with a gap of 16 pages.
export function fixture(count=33,rights=10){
 const disc=media(),page=disc.files.get(2),v=new DataView(page.buffer,page.byteOffset);
 const h=128+70*24,n=Math.ceil(count/16);
 if(n<2||count>1024)throw RangeError();
 page.set([1,70],h);
 page[h+9]=15;page[h+13]=3;
 v.setUint32(16,1);v.setUint32(8,223-n);v.setUint32(12,3204+n*4);
 v.setUint16(h+18,count);v.setUint16(h+20,3200);v.setUint16(h+22,3204);
 v.setUint32(3200,(rights<<28)|(4<<16));
 const blocks=[];
 let sum=0;
 for(let i=0;i<n;i++){
  const at=3204+i*4,addr=800+32*(n-1-i);
  v.setUint16(at,addr);v.setUint16(at+2,i===n-1?0:at+4);
  for(let j=0;j<16&&blocks.length<count;j++){
   const bytes=new Uint8Array(4096),index=addr+j;
   const x=Math.imul(blocks.length+1,2654435761);
   new DataView(bytes.buffer).setInt32(0,x);sum^=x;
   disc.files.get(0)[index>>3]|=128>>(index&7);
   blocks.push(index);disc.files.set(index,bytes);
  }
 }
 return {disc,blocks,expected:'PAGE CHECK '+(sum>>>0).toString(16).toUpperCase().padStart(8,'0')+'\nCOMMAND:'};
}
