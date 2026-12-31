// Read the two 1980 decks independently. Match the vector by signed
// service number, not the line's position or a presumed vector stride.
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const dir=process.argv[2]??'build/toal78/dcap/ercm';
const read=name=>readFileSync(join(dir,name+'.txt'),'ascii').trimEnd().split(/\r?\n/);
const build=read('node_subpb1145'), go=read('node_go');
assert.match(build[0],/16.JUNE.80/);
assert.match(go[0],/08.AUG.80/);
const vectors=new Map();
for(const row of build.slice(build.indexOf('END')+1)){
  if(row.trim()==='0')break;
  const [,id,vector,rest]=row.match(/^(-\d+)\s+([0-7]+)(.*)$/);
  assert(!vectors.has(+id));
  vectors.set(+id,{vector,rest});
}
assert.equal(go.at(-1),'END');
const lines=new Set();
for(const row of go.slice(1,-1)){
  const [task,params]=row.split(';');
  if(!params)continue;
  const [line,type,rx,tx,csr]=params.trim().split(/\s+/);
  assert(!lines.has(+line));
  lines.add(+line);
  const address=parseInt(csr,8);
  const input=vectors.get(+rx),output=vectors.get(+tx);
  assert(input&&output);
  const recorded=(input.rest+output.rest).match(/ADDR\s*=\s*([0-7]+)/);
  if(recorded)assert.equal(recorded[1],csr);
  // NODE2S obtains SER and REPLY dynamically. Preserve just the six
  // known parameter bytes in PDP-11 memory order.
  const p=Buffer.from([+line,+type,0,0,+rx,+tx]);
  p.writeUInt16LE(address&0o77777,2);
  assert.equal(p.readInt8(4),+rx);
  assert.equal(p.readInt8(5),+tx);
  assert.equal(task,+line<=10?'PRT9Y':'PARR1Y');
  if(+line===17){
    assert.match(input.rest,/2970 PARR/);
    assert.equal(p.toString('hex'),'1103a06adcdb');
  }
  console.log(task,line,csr,input.vector,output.vector,p.toString('hex'));
}
assert.deepEqual([...lines],[1,2,3,4,5,6,7,8,9,10,15,16,17,18,19]);
