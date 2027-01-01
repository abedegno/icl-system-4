// Candidate finder only. Run after populating the ARCH4/75 audit cache.
import {readFileSync,readdirSync} from 'node:fs';
import {assemble,emasOperations} from '../../docs/usercode.js';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const ops=emasOperations(readFileSync('docs/asss.txt','utf8'));
const probes=new Map();
// Report 1 tables 2 and 3. These are sizes, not authenticated load headers.
const sizes={
 SPAM:[0xa370,0x19c0],CEDRIC:[0x23c8,0x1c18],PART:[0x3f88,0x3510],
 FAST:[0x26e0,0x1c68],TAPE:[0x32a8,0xa98],SLOW:[0x1520,0x8d0],
 PERM:[0x618,0x140],DIRECTOR:[0x9600,0x1c98],DEMONS:[0xc978,0x1089],
 ACP_BCI:[0x2680,0x5b0],EDCP:[0x3fc0,0x1928],FPD:[0x4880,0x1410],
 BCLL:[0x6298,0x9e0],EDIT:[0x2ca8,0x308],FORTE:[0x10058,0x14d0],IMPS:[0x16a78,0xd10]
};
for(const [name,[code,data]] of Object.entries(sizes)){
 const pair=Buffer.alloc(8);
 pair.writeUInt32BE(code);pair.writeUInt32BE(data,4);
 probes.set(name,pair);
}
// ASSS header with a 16-byte prefix, doubleword boundaries and six load lists.
function headers(b){
 const found=[];
 for(let p=b.indexOf(Buffer.of(0,0,0,16),4);p>=4&&p+12<=b.length;p=b.indexOf(Buffer.of(0,0,0,16),p+1)){
  const off=p-4,end=b.readUInt32BE(off),gla=b.readUInt32BE(p+4),ld=b.readUInt32BE(p+8);
  if((end|gla|ld)&7 || gla<=16 || ld<gla || ld+28>end || off+end>b.length)continue;
  if(b.readUInt32BE(off+ld)===6)found.push([off,end,gla,ld]);
 }
 return found;
}
for(const n of ['magipls','dumpsrce','minperms','intperms']){
 const a=assemble(readFileSync('docs/'+n+'.txt','utf8'),ops);
 const b=Buffer.from(a.bytes);
 assert.deepEqual(headers(b),[[0,b.readUInt32BE(0),b.readUInt32BE(8),b.readUInt32BE(12)]]);
 assert.deepEqual(headers(b.subarray(0,b.readUInt32BE(0)-1)),[]);
 const offset=a.instructions[0];
 probes.set(n,Buffer.from(a.bytes.slice(offset,offset+32)));
}
// Counted, eight-byte spellings observed in or suggested by linkage records.
// Also try the unprefixed names. A string alone need not be an export.
for(const name of ['S#CPUTIM','S#CPUTIME','ICL9CEZFORTRAN','S#OUTPUT','CPUTIME','OUTPUT','FORTE','IMPR','FPROG','BASE11S','CEDRIC','SPAM','DIRECTOR','781A']){
 probes.set('counted '+name,Buffer.concat([Buffer.of(name.length),Buffer.from(name)]));
}
function search(bytes){
 const hits=[];
 for(const [key,needle] of probes){
  const offsets=[];
  for(let p=bytes.indexOf(needle);p>=0;p=bytes.indexOf(needle,p+1))offsets.push(p);
  if(offsets.length)hits.push([key,offsets.join(',')]);
 }
 return hits;
}
for(const [name,needle] of probes)assert.deepEqual(search(Buffer.concat([Buffer.of(1),needle])),[[name,'1']]);
const base='build/fep78/';
const files=new Set();
for(const d of ['archweb','raw-objects','gt-objects']){
 for(const f of readdirSync(base+d,{recursive:true,withFileTypes:true})){
  if(f.isFile()&&!f.name.endsWith('.html'))files.add(f.parentPath+'/'+f.name);
 }
}
files.add(base+'os_emas_emas2_boottape_boottape.bin');
for(const d of 'abcd')files.add(base+'os_deimos_disk-images_rx02'+d+'.bin');
const hashes=new Set();
let bytes=0,matches=0;
for(const file of [...files].sort()){
 const b=readFileSync(file);
 const hash=createHash('sha256').update(b).digest('hex');
 if(hashes.has(hash))continue;
 hashes.add(hash);
 bytes+=b.length;
 for(const h of headers(b)){
  console.log(file,'possible ASSS header',h);
  matches++;
 }
 for(const [key,p] of search(b)){
  console.log(file,key,p);
  matches++;
 }
}
console.log(files.size,'files,',hashes.size,'distinct,',bytes,'bytes,',probes.size,'patterns,',matches,'file-pattern matches');
