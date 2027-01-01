// Offline consistency check on the reconstructed working-day disc only.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {format} from '../../docs/781a/cold.js';
import {decks} from '../781a/day/profile.mjs';
import {pathToFileURL} from 'node:url';
const sha=b=>createHash('sha256').update(b).digest('hex');
export const fresh=()=>format(readFileSync('docs/781a/day.bin'));
export function inspect({files,rdu}){
 assert.equal(new DataView(rdu.buffer,rdu.byteOffset).getUint32(31*4096+528),11);
 return Array.from({length:6},(_,i)=>{
  const q=(i>2?40960:0)+(i%3)*12288;
  const bytes=files.get(q+2),v=new DataView(bytes.buffer,bytes.byteOffset,bytes.length);
  const text=(b,p)=>Buffer.from(b.subarray(p+1,p+1+b[p])).toString('latin1');
  const owner='GUEST'+(i+1);
  assert.equal(text(bytes,0),owner);
  assert.equal(text(files.get(q+1),1024),owner);
  const cells=new Set(),pages=new Set(),names=new Set();
  function cell(n){
   assert.ok(n>=3200&&n<=4092&&n%4===0&&!cells.has(n),'bad continuation');
   cells.add(n);
   return v.getUint32(n);
  }
  for(let n=v.getUint32(12);n;)n=cell(n);
  assert.equal(cells.size,v.getUint32(8));
  for(let k=128;k<3200;k+=24){
   if(!bytes[k])continue;
   const name=text(bytes,k);
   assert.ok(name.length<=8&&!names.has(name),'bad name');
   names.add(name);
   const n=v.getUint16(k+18),more=v.getUint16(k+20);
   assert.ok(n>=1&&n<=32&&(n>16)===!!more,'bad extent');
   function claim(start,length){
    assert.ok(start>=720&&start+length<=12288,'outside owner');
    for(let j=start;j<start+length;j++){
     assert.ok(!pages.has(j),'overlap');
     pages.add(j);
    }
   }
   claim(v.getUint16(k+22),Math.min(16,n));
   if(more)claim(cell(more)&65535,n-16);
  }
  assert.equal(names.size,v.getUint32(16));
  assert.equal(cells.size,224);
  return {owner,q,names:[...names],pages:[...pages]};
 });
}
export function provenance(media){
 const linked=decks(p=>readFileSync(new URL('../781a/cold/'+p,import.meta.url),'ascii'));
 const upper=s=>s.replace(/'[^']*'|"[^"]*"|[a-z]+/g,t=>/^[a-z]/.test(t)?t.toUpperCase():t);
 const read=(n,count)=>Buffer.concat(Array.from({length:count},(_,j)=>media.files.get(n+j)??Buffer.alloc(4096)));
 const results=[];
 function record(name,page,b,expected){
  if(expected)assert.ok(b.equals(expected),name);
  results.push({name,page,length:b.length,sha256:sha(b)});
 }
 for(const [i,name] of ['p2','files','unit','base','asss','minperms','permrts','boot'].entries()){
  const page=i<4?91064+32*i:91200+(i-4)*16;
  const data=read(page,i<4?32:16);
  const size=data.readUInt32BE();
  assert.ok(size&&size<=data.length-4);
  const expected=i<4?Buffer.from(i?upper(linked[name]):linked[name].toUpperCase()):i<6?readFileSync('docs/'+name+'.txt'):null;
  record(name,page,data.subarray(4,4+size),expected);
 }
 for(const [name,page,count] of [['magipls',91252,3],['restore',91256,1],['tapes',91257,6]]){
  const b=read(page,count),size=b.readUInt32BE();
  assert.ok(size&&size<=b.length-4);
  record(name,page,b.subarray(4,4+size),name==='tapes'?Buffer.from(upper(linked.tapes)):null);
 }
 const imp=read(92000,97).subarray(3000000%4096);
 assert.equal(imp.readUInt32BE(4),24);
 record('IMP 9/18',92000,imp.subarray(24,imp.readUInt32BE()),readFileSync('docs/imp918s.txt'));
 return results;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
 console.log(JSON.stringify(provenance(fresh()),null,2));
