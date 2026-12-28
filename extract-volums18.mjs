// Forensic extraction for the Edinburgh boot image only. No missing-page fill.
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const [, , input, destination] = process.argv;
if (!input || !destination) throw Error('Usage: node extract-volums18.mjs boottape.bin new-directory');
const image = readFileSync(input);
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const digest = sha(image);
assert.equal(digest, 'b158c9d82588958438ed9bd112bec6978b1281878991944a42b76bc359f51ce1', 'Unknown tape image');
const u = at => image.readUInt32BE(at);
const hex = n => n.toString(16).padStart(5,'0');
const fragments = [], files = new Map();
function fragment(name, offset, source, length) {
  const bytes = image.subarray(source,source+length);
  assert.equal(bytes.length,length);
  const file = hex(offset)+'-'+name+'.bin';
  files.set(file,bytes);
  fragments.push({file,offset,source,length,sha256:sha(bytes)});
}

// OHF, OFMF and LDATA in eutils/objanal6s.imp. Logical 0x35000 and
// 0x36000 are separate physical pages. Stop at the declared end.
const header = 0xe7000;
const [end,start,size,type,,stamp,lda,ofm] = Array.from({length:8},(_,i)=>u(header+i*4));
assert.deepEqual([start,size,type,lda,ofm,end],[32,0x37000,1,0x35888,0x36eac,0x36fed]);
function physical(pos) {
  assert(pos>=lda && pos<end);
  return (pos<0x36000?0xff000:0xf3000)+(pos&4095);
}
const word = pos => u(physical(pos));
const text = (pos,n) => {
  assert(pos+n<=end && physical(pos)+n-1===physical(pos+n-1));
  return image.toString('ascii',physical(pos),physical(pos)+n);
};
const byte = pos => image[physical(pos)];
const areas = {};
for (const [i,name] of ['code','GLA','PLT','SST','UST','ICMN','ISTK'].entries()) {
  const ptr=ofm+4+12*i;
  areas[name]={offset:word(ptr),length:word(ptr+4)};
  assert(word(ptr)+word(ptr+4)<=lda);
}
assert.equal(word(ofm),7);
assert.equal(word(lda),14);
const records = {}, relocations = [];
const seen = new Set();
for (const [list,label,skip] of [[1,'procedures',8],[4,'data',16],[7,'calls',8],[9,'references',12],[14,'blocks',0]]) {
  records[label]=[];
  for(let pos=word(lda+4*list);pos;pos=word(pos)){
    assert(!seen.has(pos) && pos%4===0 && pos<ofm);
    seen.add(pos);
    if(skip){
      const name=text(pos+skip+1,byte(pos+skip));
      assert(/^[!-~]+$/.test(name));
      records[label].push({pos,name,value:word(pos+4)});
    } else {
      const count=word(pos+4);
      records.blocks.push({pos,count});
      for(let k=0;k<count;k++) relocations.push([word(pos+8+k*8),word(pos+12+k*8)]);
    }
  }
}
assert.equal(seen.size-records.blocks.length,word(lda+8));
assert.equal(relocations.length,229);
function date(x) {
  const two=n=>String(n).padStart(2,'0');
  return (1970+(x>>>26))+'-'+two(x>>>22&15)+'-'+two(x>>>17&31)+' '+two(x>>>12&31)+':'+two(x>>>6&63)+':'+two(x&63);
}
const history=[];
for(let pos=word(lda+48);pos<end-1;){
  const tag=byte(pos), n=byte(pos+1);
  const value=tag===1||tag===4?text(pos+2,n):tag===6?date(word(pos+2)):image.subarray(physical(pos)+2,physical(pos)+2+n).toString('hex');
  history.push({pos,tag,value});
  pos+=2+n;
  if(tag===7){assert.equal(pos,end-1);break;}
}
assert.equal(history.at(-1).tag,7);
fragment('linkage',lda,physical(lda),0x36000-lda);
fragment('history-and-linkage',0x36000,physical(0x36000),end-0x36000);

// Loaded (relocated) global area, not pristine on-disc bytes.
fragment('loaded-gla',areas.GLA.offset,0xe65f0,0xa10);
fragment('loaded-gla',0x33000,0xf9000,0xdc0);
const gla=Buffer.concat([...files.values()].slice(-2));
assert.equal(gla.length,areas.GLA.length);
const groups=new Map();
for(const proc of records.procedures){
  assert.equal(proc.value>>>24,2);
  const d=proc.value&0xffffff;
  assert.equal(gla.readUInt32BE(d),0xe1000000);
  const addr=gla.readUInt32BE(d+4)-0x800000;
  assert(addr>=start && addr<start+areas.code.length);
  proc.offset=addr;
  const page=addr>>>12;
  if(!groups.has(page)) groups.set(page,[]);
  groups.get(page).push(proc);
}
// Match module-relative INCA and the LDB / STD / STLN entry sequence.
// Require every exported entry on a page, and a unique origin.
const listing=[];
for(const [page,entries] of groups){
  const candidates=[];
  for(let origin=0;origin<image.length;origin+=4096){
    if(entries.every(({value,offset})=>{
      const d=value&0xffffff;
      const base=[0x1650,0x430,0x110,0x38].find(x=>d>=x);
      let a=origin+(offset&4095);
      if(d!==base){
        if(u(a)!==0x15830000+((base-d)&65535)) return false;
        a+=4;
      }
      return u(a)>>>16===0x7780 && u(a+4)===0x58835d98;
    })) candidates.push(origin);
  }
  if(candidates.length!==1)continue;
  const origin=candidates[0];
  fragment(page?'code':'header-code',page*4096,origin,4096);
  for(const proc of entries){
    const a=origin+(proc.offset&4095);
    proc.source=a;
    const shift=u(a)>>>16===0x1583?4:0;
    const operations=shift?['INCA '+image.readInt16BE(a+2)]:[];
    operations.push('LDB '+image.readInt16BE(a+shift+2),'STD (LNB+3)','STLN TOS');
    const pc=a+shift+8;
    const load=u(pc);
    assert.equal(load>>>18,0x63900000>>>18);
    proc.idia=proc.offset+shift+8+2*((load<<14)>>14);
    operations.push('LSS [PC-relative IDIA '+hex(proc.idia)+']');
    listing.push(hex(proc.offset)+'  '+hex(a)+'  '+proc.name+'  '+image.subarray(a,a+shift+12).toString('hex')+'  '+operations.join(' / '));
  }
}
// The module containing CONTROL uses PC-relative loads of its IDIA word.
// Keep these inferred page locations distinct from exported entry matches.
const control = records.procedures.find(r=>r.name==='CONTROL');
assert.equal(control.idia,0x29a00);
const idia=Buffer.from('IDIA');
const locations=[];
for(let i=image.indexOf(idia);i!==-1;i=image.indexOf(idia,i+1)){
  if((i&4095)===(control.idia&4095)) locations.push(i);
}
assert.deepEqual(locations,[0x10ba00]);
const tail=locations[0]-0xa00;
assert.equal(image.toString('ascii',tail+0x5eb,tail+0x5ef),'4/75');
const inferred=[];
for(let origin=0;origin<image.length;origin+=4096){
  const targets=new Map();
  for(let i=origin+6;i<origin+4090;i+=2){
    if(u(i-6)!==0x58834d98 || image.readUInt16BE(i-2)!==0x5d98)continue;
    const load=u(i);
    if(load>>>18!==0x63900000>>>18 || image.readUInt16BE(i+4)!==0x4380)continue;
    const offset=control.idia-(i-origin)-2*((load<<14)>>14);
    if(offset<0x7000 || offset>0x28000 || offset%4096)continue;
    if(!targets.has(offset))targets.set(offset,[]);
    targets.get(offset).push({pc:i,diagnosticLine:image.readUInt16BE(i+6)});
  }
  for(const [offset,loads] of targets){
    if(offset===0x7000){assert.equal(origin,control.source&~4095);continue;}
    // The final code page also has a length-prefixed literal across its end.
    if(loads.length<2 && !(offset===0x28000 && image[origin+4095]===20 &&
        image.toString('ascii',tail,tail+20)==='SECURE INVALID STATE')) continue;
    inferred.push({offset,origin,loads});
    fragment('inferred',offset,origin,4096);
  }
}
fragment('inferred-idia',0x29000,tail,4096);
assert.equal(new Set(fragments.map(f=>f.offset)).size,fragments.length);
assert.deepEqual(inferred.map(x=>x.offset).sort((a,b)=>a-b),[0x8000,0xe000,0x19000,0x27000,0x28000]);
assert.equal(listing.length,37);
console.log(date(stamp),records.procedures.length,listing.length,fragments.map(f=>f.file));
mkdirSync(destination);
for(const [file,bytes] of files)writeFileSync(join(destination,file),bytes,{flag:'wx'});
writeFileSync(join(destination,'manifest.json'),JSON.stringify({digest,end,size,stamp:date(stamp),areas,history,records,relocations,inferred,fragments},null,2)+'\n');
writeFileSync(join(destination,'entries.txt'),['object  image  entry  bytes  prologue',...listing.sort()].join('\n')+'\n');
