// Inspect unconverted bytes. A hit is a lead, never an identification.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,readdirSync,statSync} from 'node:fs';
import {join} from 'node:path';
import {gunzipSync} from 'node:zlib';
import {assemble,emasOperations} from './docs/usercode.js';

const sha=b=>createHash('sha256').update(b).digest('hex');
const ops=emasOperations(readFileSync('docs/asss.txt','latin1'));
const dir='build/fep78/archweb/ercc07/emas-2900';
function deck(path,hash,end){
  const input=readFileSync(path);
  assert.equal(sha(input),hash);
  // As in MINPERMS the work areas following PEND supply offsets only.
  const o=assemble(input.toString('latin1').replace(/^\w+ +DSECT.*$/gm,''),ops);
  assert.equal(o.symbols.get('PEND'),end);
  return Buffer.from(o.bytes.slice(0,end));
}
const min=deck('docs/minperms.txt','fa81a78b807779c619c1d6295c22930e7ccd920ec4a3b90b05145f6e6d961f9c',1824);
const mu=deck(join(dir,'muperms.txt'),'2d9f4d67a4f376fe78967e1b9193f96278e20e518420cb11486a146321e3ca03',1584);
import {relocatable} from './archive/newcli/perm-patterns.mjs';
const flex=relocatable([['MIN',min],['MU',mu]]);
for(const {bytes,keep} of flex.patterns){
  const moved=Buffer.concat([Buffer.alloc(3),bytes.map((x,i)=>x^~keep[i])]);
  assert.ok(flex.match(moved).some(m=>m.at===3));
  moved[3]=0;
  assert.ok(!flex.match(moved).some(m=>m.at===3));
}
const pieces=new Map();
for(const [label,buf] of [['MIN',min],['MU',mu]]){
  // Test every halfword boundary up to each PERMGLA. Exclude
  // low-entropy padding and the jump table, handled independently.
  for(let p=372;p+24<=buf.readUInt32BE(8);p+=2){
    const piece=buf.subarray(p,p+24);
    if(new Set(piece).size>=10)pieces.set(piece.toString('hex'),label+'+'+p);
  }
}
const patterns=[...pieces].map(([hex,label])=>[Buffer.from(hex,'hex'),label]);
// Independent of the local LH75 marker and provisional hash.
// SERVAS declares the F/S flags, 16-byte stride and two end offsets.
function libraries(data){
  const found=[];
  for(let i=data.indexOf(0);i>=0 && i+304<=data.length;i=data.indexOf(0,i+1)){
    if(data[i+1]!==0)continue;
    const n=data.readUInt32BE(i),end=data.readUInt32BE(i+24);
    if(n<304 || n%16 || i+n>data.length || end<32 || end>288 || end%16)continue;
    let local=0,shared=0;
    for(let j=i+288;j<i+n;j+=16){
      if(data[j+1]<1 || data[j+1]>8)continue;
      if(data[j]===70)local++;
      if(data[j]===83 && j+16<i+n && data[j+17]===6)shared++;
    }
    if(local+shared)found.push({at:i,n,local,shared});
  }
  return found;
}
function scan(data){
  const hits=[];
  for(const [piece,label] of patterns){
    const at=data.indexOf(piece);
    if(at>=0)hits.push([label,at]);
  }
  const tables=[];
  for(let i=data.indexOf(0x47);i>=0 && i+128<=data.length;i=data.indexOf(0x47,i+1)){
    if(data[i+1]!==0xf0 || data[i+2]>>4!==12)continue;
    let count=0;
    for(let p=i;p<i+128;p+=4)if((data.readUInt32BE(p)>>>12)===0x47f0c)count++;
    if(count>=24){
      const branch=k=>data.readUInt16BE(i+4*k+2)&4095;
      tables.push({at:i,count,p6:branch(6),p31:branch(31)});
      i+=127;
    }
  }
  return {tables,indexes:libraries(data),exact:hits.length,examples:hits.slice(0,3)};
}
for(const b of [min,mu]){
  const test=Buffer.concat([Buffer.alloc(5),b]);
  assert.equal(scan(test).tables[0].at,21);
  assert.ok(scan(test).exact>100);
  for(let p=21;p<149;p+=4)test[p+3]^=70;
  assert.equal(scan(test).tables[0].count,32);
  assert.ok(scan(test.subarray(400,520)).exact);
}
assert.deepEqual(scan(Buffer.alloc(65536)).tables,[]);
const fixture=Buffer.alloc(4099);
fixture.writeUInt32BE(4096,3);
fixture.writeUInt32BE(32,27);
fixture.set([70,1,65],291);
fixture.set([83,1,66],307);
fixture.set([0,6,65,66,67,68,69,70],323);
assert.deepEqual(libraries(fixture),[{at:3,n:4096,local:1,shared:1}]);
assert.deepEqual(libraries(fixture.subarray(0,4098)),[]);
if(process.argv.length===2){
  const manifest=readFileSync('archive/newcli/perm-inputs.txt','utf8').trim().split('\n');
  for(const line of manifest){
    const [expected,file]=line.split('  ');
    assert.equal(sha(readFileSync(join('build/fep78',file))),expected,file);
  }
}
const seen=new Set();
let bytes=0,codeHits=0,indexCandidates=0;
function inspect(path){
  if(statSync(path).isDirectory()){
    for(const leaf of readdirSync(path).sort())inspect(join(path,leaf));
    return;
  }
  let data=readFileSync(path);
  if(path.endsWith('.gz'))data=gunzipSync(data);
  const hash=sha(data);
  if(seen.has(hash))return;
  seen.add(hash);
  bytes+=data.length;
  const result=scan(data);
  const runs=flex.match(data);
  if(runs.length){
    console.log({path,fragments:runs.length,examples:runs.slice(0,4)});
    if(!result.tables.length && !result.exact)codeHits++;
  }
  if(result.tables.length || result.indexes.length || result.exact){
    console.log({path,hash,...result});
    if(result.tables.length || result.exact)codeHits++;
    indexCandidates+=result.indexes.length;
  }
}
for(const path of process.argv.length>2?process.argv.slice(2):[
  'build/fep78/archweb','build/fep78/gt-objects','build/fep78/raw-objects',
  'build/fep78/os_emas_emas2_boottape_boottape.bin',
  'build/fep78/os_emas_emas2_boottape_emas2900boot.tar.gz'
])inspect(path);
console.log({runs:flex.patterns.length,patterns:patterns.length,unique:seen.size,bytes,codeHits,indexCandidates});
