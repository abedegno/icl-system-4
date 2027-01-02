// Search for operations rather than a specific reconstructed byte sequence.
// An isolated opcode in data is not evidence of a supervisor.
import {readdirSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {assemble} from '../../docs/usercode.js';
import assert from 'node:assert/strict';
const dir='build/fep78/';
const files=[];
for(const part of ['raw-objects','gt-objects','archweb']){
 for(const f of readdirSync(dir+part,{recursive:true,withFileTypes:true}))
  if(f.isFile()&&!f.name.endsWith('.html'))files.push(f.parentPath+'/'+f.name);
}
files.push(dir+'os_emas_emas2_boottape_boottape.bin');
for(const c of 'abcd')files.push(dir+'os_deimos_disk-images_rx02'+c+'.bin');
function scan(b){
 const groups=[];
 for(let i=0;i<=b.length-6;i++){
  if((b[i]!==0xd0&&b[i]!==0xd8)||b[i+2]!==0)continue;
  const slot=b[i+3],n=b[i+1]+1;
  const root=slot===0&&b[i]===0xd8&&n<=6;
  const cells=slot===128&&n<=8;
  const regs=[32,96].includes(slot)&&[4,16,24].includes(n);
  if(!root&&!cells&&!regs)continue;
  let pc=false,other=false;
  for(let j=Math.max(i&1,i-128);j<=Math.min(i+128,b.length-6);j+=2){
   if(j===i)continue;
   if(b[j]===0x82&&[0,1,2,4,6,17,22].includes(b[j+1]))pc=true;
   if([0xd0,0xd8].includes(b[j])&&b[j+2]===0&&[0,32,96,128].includes(b[j+3])&&b[j+1]<24)other=true;
  }
  const operand=b[i+4]*256+b[i+5];
  // PS scratch transfers need a whole-word effective address. A register
  // base could supply the low bits, so reject only absolute operands here.
  const impossible=operand<4096&&operand%4!==0;
  groups.push({i,operand,impossible,kind:root?'root':cells?'cells':'regs',pc,other});
 }
 return groups;
}
const gate=Buffer.from(assemble(readFileSync('archive/781a/gate.uc','ascii')).bytes);
for(const offset of [0,1])assert.ok(scan(Buffer.concat([Buffer.alloc(offset),gate])).some(g=>g.kind==='cells'&&g.pc&&g.other));
const load=assemble(' LSP 0(1),1996').bytes;
assert.equal(scan(load)[0].kind,'root');
// A PDP-11 absolute loader record has a little-endian count including
// its six-byte header. The following checksum makes the byte sum zero.
function boundary(data,i){
 const records=[];
 for(let j=Math.max(0,i-128);j<=i+6&&j+6<data.length;j++){
  if(data.readUInt16LE(j)!==1)continue;
  const n=data.readUInt16LE(j+2);
  if(n<6||j+n>=data.length)continue;
  let sum=0;
  for(let k=j;k<=j+n;k++)sum+=data[k];
  if(!(sum&255))records.push({start:j,end:j+n,address:data.readUInt16LE(j+4),bytes:n-6});
 }
 const prev=records.find(r=>r.end===i-1);
 const next=records.find(r=>r.start>i&&r.start<i+6);
 if(prev&&next&&prev.address+prev.bytes===next.address)return [prev,next];
}
const seen=new Set(),counts={bytes:0,root:0,cells:0,regs:0,paired:0,nearPC:0,triple:0,unaligned:0};
const candidates=[];
for(const path of files.sort()){
 const data=readFileSync(path),hash=createHash('sha256').update(data).digest('hex');
 if(seen.has(hash))continue;
 seen.add(hash);counts.bytes+=data.length;
 for(const g of scan(data)){
  counts[g.kind]++;
  if(g.impossible)counts.unaligned++;
  if(g.other)counts.paired++;
  if(g.pc)counts.nearPC++;
  if(g.other&&g.pc)counts.triple++;
  if(g.pc)candidates.push({path,...g,boundary:boundary(data,g.i),context:data.subarray(Math.max(0,g.i-16),g.i+22).toString("hex")});
 }
}
console.log(JSON.stringify({files:files.length,distinct:seen.size,counts,candidates},null,2));
