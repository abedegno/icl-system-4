// Reconstruct the SBLDRX3S core from RX02 A. Boot only the unmodified disc.
import {down4m} from './node6.mjs';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync, readFileSync, writeFileSync, unlinkSync, rmdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {catalogue, verifyDisks} from '../../deimos-perm.mjs';

const dir=process.argv.slice(2).find(a=>a!=='--netboot');
if (!dir) throw Error('Supply the directory containing rx02a.bin through rx02d.bin');
verifyDisks(dir);
const disk=readFileSync(join(dir,'rx02a.bin'));
const image=disk.subarray(14*512,71*512);
const core=Buffer.alloc(image.length);
const word=a=>core.readUInt16LE(a);
const set=(a,v)=>core.writeUInt16LE(v,a);
const files=catalogue(disk);
const file=name=>{
  const entries=[...files.values()].filter(f=>f.name.trim()===name);
  assert.equal(entries.length,1,name);
  return entries[0].data;
};
const oct=x=>x.toString(8).padStart(6,'0');
const parse=s=>parseInt(s,8);
const align=x=>(x+63)&~63;

// IMP linked tasks have a 38-byte task descriptor and extra location
// information after each code record. DVDUPY and PERM2Y are absolute tapes.
function* records(data,task) {
  const first=task?47:0;
  if(task) assert.equal(data.readUInt16LE(2),44);
  for(let p=first;;){
    while(data[p]===0)p++;
    assert.equal(data.readUInt16LE(p),1,'DEC record');
    const n=data.readUInt16LE(p+2), at=data.readUInt16LE(p+4);
    assert(n>=6&&p+n<data.length);
    assert.equal(data.subarray(p,p+n+1).reduce((x,b)=>x+b,0)&255,0,'checksum');
    if(n===6) return;
    // SBLDRX3S counts BC down to zero inclusive. The last byte
    // copied is the checksum, often overwritten by the next record.
    yield [at,data.subarray(p+6,p+n+1)];
    p+=n+1;
    if(task) p+=at>=0o140000?2:4;
  }
}

function deck(name) {
  return file(name).toString('ascii').split('\x04')[0].trim().split(/\r?\n/);
}
const spec=deck('SUPENG');
const end=spec.indexOf('END');
assert.deepEqual(spec.slice(1,end+1),deck('SUPUBC').slice(1,end+1));
const base=parse(spec[1]);
let last=0;
for (const [i,row] of spec.slice(2,end).entries()){
  const [name,loc,stack]=row.split(/ +/);
  const pos=i===1?base:last;
  const task=i!==0&&i!==2;
  let top=0,save=0,gla=0;
  for(const [a,data] of records(file(name),task)){
    if(a===0o61000)save=top;
    let target;
    if(!task) target=pos+a-(i===2?0o20000:0);
    else if(a<0o100000)target=i===1?a:pos+a-0o40000;
    else {
      if(!gla)gla=align(save||top);
      target=gla+a-0o140000;
    }
    top=target+data.length;
    assert(top<=core.length);
    data.copy(core,target);
  }
  last=align(top+parse(stack));
  if(loc!=='N'){
    set(parse(loc),pos);
    set(parse(loc)+2,gla);
    set(parse(loc)+4,last);
  }
  console.log(name.padEnd(6),oct(pos),oct(gla),oct(last));
}
set(0o60000,last);
for (let i=0;i<=20;i++)set(0o60120+2*i,word(0o400+2*i));
[5,0o240,0o12706,0o1300,0o13701,0o60004,0o16101,2,0o4731]
  .forEach((v,i)=>set(0o400+2*i,v));

// Only the -11/-12 pair from SUPENG is present on the installed image.
// Leave the two pairs of direct DUP vectors as supplied by DVDUPY.
for(const line of spec.slice(end+1,end+3)){
  const [interrupt,vector]=line.split(/ +/);
  assert([-11,-12].includes(Number(interrupt)));
  const addr=parse(vector);
  set(addr,word(0o40)+(-6-Number(interrupt))*8+4);
  set(addr+2,0o340);
}
assert(core.equals(image),'Rebuilt supervisor differs from RX02 A');
console.log('Rebuilt all',core.length,'bytes in RX02 A blocks 14–70.');

// Restore physical sector order from the map shipped with this disk.
const map=file('RXO22S').toString('ascii').match(/SECMAP\(1:26\)= %C\s*([0-9,]+)/)[1].split(',').map(Number);
assert.deepEqual([...map].sort((a,b)=>a-b),Array.from({length:26},(_,i)=>i+1));
const raw=Buffer.alloc(disk.length);
for(let i=0;i<77*26;i++){
  const sector=Math.floor(i/26)*26+map[i%26]-1;
  disk.copy(raw,sector*256,i*256,(i+1)*256);
}

// Do not deposit the rebuilt image. Require the original disc IPL to
// reach the SBLD entry, accept a command, and return to the idle loop.
const path=mkdtempSync(join(tmpdir(),'deimos-'));
const drive=join(path,'rx02a.bin');
try {
  writeFileSync(drive,raw);
  const expected=[...files].filter(([key])=>key.startsWith('0/')).map(([,f])=>f.name.trim()).sort();
  assert.equal(expected.length,24);
  const network=process.argv.includes('--netboot');
  for(const model of network?['11/45']:['11/23+','11/45']){
    const commands=[
      'set cpu '+model,'set cpu 128k','set rx disabled','set ry enabled',
      'set ry0 rx02','attach -r ry0 "'+drive+'"','set cpu history=100',
      'break 400','boot ry0','nobreak 400','step 3000000',
      'send "DIR\\r"','step 3000000','show cpu history=15','quit',''
    ];
    const sim=process.env.PDP11||'build/toal78/layout/simh-master/BIN/pdp11';
    const out=network?spawnSync('python3',['-B','archive/sdvs/station.py','--netboot',drive],
      {input:download(core),encoding:'latin1',timeout:150000}):spawnSync(sim,[],{input:commands.join('\n'),encoding:'latin1',timeout:15000});
    if(out.error)throw out.error;
    assert.equal(out.status,0,out.stderr);
    const text=out.stdout.replace(/[\x07\r]/g,'');
    if(network)assert.match(text,/DUP received and checked all 29184 bytes/);
    assert.doesNotMatch(text,/%SIM-ERROR|HALT instruction/);
    assert.match(text,/Breakpoint, PC: 000400 \(RESET\)[\s\S]*DEIMOS VSN 9/);
    assert.match(text,/\$[\s\S]*Step expired[\s\S]*DIR\n/);
    const listings=[...text.matchAll(/FSYS=\s*0\.00\s+24 FILES\s+([^$]+)\$/g)];
    assert.equal(listings.length,2,text);
    for(const listing of listings)
      assert.deepEqual(listing[1].trim().split(/\s+/).sort(),expected);
    assert.match(text,/001420 [^\n]*WAIT/);
    console.log(model,network?'DUP download,':'BOOT RY0,','DEIMOS VSN 9, DIR verified, idle WAIT at 001420');
  }
} finally {
  unlinkSync(drive);
  rmdirSync(path);
}

// Synthesise a DEC absolute carrier for the verified disk image. This
// conversion and the receiving stub are experimental, not a recovered tape.
function download(image){
  const records=[];
  function append(address,data){
    const block=Buffer.alloc(data.length+7);
    block[0]=1;
    block.writeUInt16LE(data.length+6,2);
    block.writeUInt16LE(address,4);
    data.copy(block,6);
    block[block.length-1]=-block.reduce((sum,x)=>sum+x,0);
    records.push(block);
  }
  for(let i=0;i<image.length;i+=240)append(i,image.subarray(i,i+240));
  append(0o400,Buffer.alloc(0));
  return [...down4m(Buffer.concat(records))].map(b=>b.toString('hex')+'\n').join('');
}
