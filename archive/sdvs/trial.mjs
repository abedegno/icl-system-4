// Node relays only lines between the guest terminal and the local SIMH adapter.
import {existsSync,readFileSync,mkdtempSync,writeFileSync} from 'node:fs';
import {spawn} from 'node:child_process';
import {createInterface} from 'node:readline';
import {resolve,isAbsolute} from 'node:path';
import assert from 'node:assert/strict';
import {DiscMachine} from '../toal78/disc.mjs';
import {decode,ppByte,punchStrip,readStrip} from '../dcap/decode.mjs';

const dup=!process.argv.includes('--console');
const dir='build/toal78/dcap/';
const args=['-B',resolve('archive/sdvs/station.py')];
if(dup){
 const driver=resolve(dir,'DVDUPY');
 if(!existsSync(driver))throw Error('Run npm run verify:sdvs-disks -- /path/to/disk-images first');
 args.push('--dup',driver);
}
const open=pack=>new DiscMachine(pack,{libraries:true,accounts:['ECSC04','GUEST2']});
function enter(user,line,expected=''){
 const r=user.enter(line);
 assert.equal(r.message,expected,line+' '+r.message.slice(0,100));
 return r;
}
async function submit(disc,mode){
 const site=open(disc);
 const user=await site.login('GUEST2');
 enter(user,'QUEUEPP(TAPE,'+mode+')');
 enter(user,'POSTPP');
 enter(user,'QUIT');
 site.close('GUEST2');
 return site.image();
}
async function transfer(disc,mode){
 const site=open(disc);
 const service=await site.login('ECSC04');
 const client=await site.login('GUEST2');
 assert.notEqual(service.director.process,client.director.process);
 enter(service,'USERLIB(DESIGN)','USERLIB DESIGN\n');
 const cwd=mkdtempSync(resolve(dir,'station-'));
 const env={...process.env};
 if(env.PDP11?.includes('/')&&!isAbsolute(env.PDP11))env.PDP11=resolve(env.PDP11);
 const child=spawn('python3',args,{cwd,env,stdio:['pipe','pipe','inherit']});
 const exit=new Promise(res=>child.on('exit',res));
 const responses=createInterface({input:child.stdout})[Symbol.asyncIterator]();
 async function exchange(s){
   if(s)child.stdin.write(s+'\n');
   const r=await responses.next();
   if(r.done)throw Error('PDP-11 halted without a reply');
   return r.value;
 }
 try{
   assert.equal(await exchange(),'READY');
   let r=service.enter('PPLINK'),blocks=0;
   const log=[];
   while(r.prompt.trim()==='DATA:'){
     const block=r.message.trim();
     assert.match(block,/^[12][0-9A-F]{2}(?:[0-9A-F]{2}){1,32}$/);
     assert.equal(block.length,3+2*parseInt(block.slice(1,3),16));
     if(!blocks){
       // A second user can keep working while the service is blocked.
       const pending=exchange(block);
       const listing=client.enter('LIST(DEMULT)');
       assert.match(listing.message,/A\(5\)<-A0/);
       assert.equal(listing.prompt.trim(),'COMMAND:');
       const negative=await pending;
       assert.equal(negative,'N');
       r=service.enter(negative);
       assert.equal(r.message.trim(),block);
       assert.equal(await exchange('ATTACH'),'ATTACHED');
       log.push('N '+block);
     }
     const reply=await exchange(r.message.trim());
     assert.equal(reply,'Y');
     log.push(reply+' '+block);
     r=service.enter(reply);
     blocks++;
     assert.ok(blocks<=2048);
   }
   assert.equal(blocks,28);
   assert.equal(r.message,'COMPLETE\n');
   child.stdin.end('END\n');
   assert.equal(await exit,0);
   const actual=readFileSync(cwd+'/punched.bin');
   const reference=readFileSync('docs/dcap/demult2.tap');
   assert.ok(actual.equals(mode==='.PP'?reference.map(ppByte):reference),'Punch mismatch');
   const strip=punchStrip(actual);
   const wires=decode(readStrip(strip,mode),serviceListing(client));
   assert.equal(wires.length,21);
   writeFileSync(cwd+'/exchange.txt',log.join('\n')+'\n');
   writeFileSync(cwd+'/strip.txt',strip);
   console.log(mode,blocks,'blocks, 1 retry,',actual.length,'rows,',wires.length,'wires',cwd);
 }finally{
   if(!child.stdin.writableEnded)child.stdin.end();
   await exit;
 }
 enter(service,'QUIT');
 site.close('ECSC04');
 site.close('GUEST2');
}
function serviceListing(client){
 enter(client,'QUIT');
 return client.director.read('LISTING').slice(1);
}
const site=open(readFileSync(dir+'station.disc'));
const user=await site.login('GUEST2');
enter(user,'APPENDLIB(ECSC04.DESIGN)');
enter(user,'.CPULIMIT(5,0)');
assert.equal(enter(user,'DCAPA(DEMULT,LISTING,DATA,TAPE)').waiting,false);
site.close('GUEST2');
const disc=site.image();
for(const mode of ['.PP','.BPP']){
 const path=dir+'queued'+mode+'.disc';
 writeFileSync(path,await submit(disc,mode));
 await transfer(readFileSync(path),mode);
}
