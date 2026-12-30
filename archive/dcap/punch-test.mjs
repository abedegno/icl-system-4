import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {DiscMachine} from '../toal78/disc.mjs';
import {ppByte,readStrip,punchStrip,decode} from './decode.mjs';
const dir='build/toal78/dcap/';
const original=readFileSync(dir+'demult2.tap');
async function run(image,line,name){
 const site=new DiscMachine(image,{accounts:['ECSC04','GUEST2'],libraries:true});
 const user=await site.login('GUEST2');
 for(const cmd of [line,'QUIT']){
   const r=user.enter(cmd);
   console.log(cmd,r.message.slice(0,90));
   assert.equal(r.message,'');
 }
 const d=user.director;
 assert.equal(d.call(172,name),0,name);
 d.connect(name,2);
 const at=site.windowFor(d.process);
 const file=Buffer.from(d.get(at,65536));
 assert.equal(d.call(170,name),0);
 site.close('GUEST2');
 return {image:site.image(),bytes:file.subarray(file.readUInt32BE(4),file.readUInt32BE(0))};
}
for(const dev of ['.PP','.BPP']){
 const job=await run(readFileSync(dir+'demo.disc'),'QUEUEPP(TAPE,'+dev+')','PPJOB');
 assert.equal(job.bytes[0],dev==='.PP'?1:2);
 assert.ok(job.bytes.subarray(1).equals(original));
 const rows=await run(job.image,'DEMONPP','PPROWS');
 assert.ok(rows.bytes.equals(dev==='.PP'?original.map(ppByte):original));
 const strip=punchStrip(rows.bytes);
 const tape=readStrip(strip,dev);
 assert.ok(original.equals(tape));
 assert.equal(decode(tape,readFileSync(dir+'LISTING','latin1')).length,21);
 assert.throws(()=>readStrip(strip.slice(0,3)+'.'+strip.slice(4),dev),/feed hole/);
 if(dev==='.PP')assert.throws(()=>readStrip(strip.slice(0,8)+'o'+strip.slice(9),dev),/Parity/);
 console.log(dev,rows.bytes.length,'rows and 21 wires from the guest punch');
}
