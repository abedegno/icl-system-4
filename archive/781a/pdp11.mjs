// Optional lab connection. The guest decides how to block and retry.
// The external station is the separate DEIMOS DVDUPY experiment.
import {spawn} from 'node:child_process';
import {createInterface} from 'node:readline';
import {resolve} from 'node:path';
import {readFileSync,mkdtempSync,mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
import {Cold,format} from '../../docs/781a/cold.js';
import {request,panel,punch} from '../../docs/781a/unit-record.js';

import {startBackup,finishBackup} from '../../docs/781a/online.js';
const day=process.argv.includes('--day');
const m=new Cold(format(readFileSync(day?'build/781a/day.bin':'docs/781a/system.bin')));
m.lines('GUEST1','GUEST2');
m.lines('DEMO','DEMO');
const line='EDINBURGH 781A PAPER TAPE TEST FROM DEMONS';
for(const cmd of ['EDIT(T)',line,'SECOND RECORD','.','CHERISH(T)','LIST(T,.PP)'])m.lines(cmd);
assert.equal(panel(m).jobs[0].device,'.PP');
for(const cmd of ['EDIT(S)','%BEGIN','WRITE(55,1)','%ENDOFPROGRAM','.'])m.lines(null,cmd);
mkdirSync("build/781a",{recursive:true});
const cwd=mkdtempSync(resolve('build/781a/station-'));
const driver=resolve('build/toal78/dcap/DVDUPY');
const child=spawn('python3',['-B',resolve('archive/sdvs/station.py'),'--dup',driver],
  {cwd,stdio:['pipe','pipe','inherit']});
const closed=new Promise((ok,fail)=>{child.once('exit',ok);child.once('error',fail);});
const responses=createInterface({input:child.stdout})[Symbol.asyncIterator]();
async function read(){
  const r=await responses.next();
  if(r.done)throw Error('DUP station stopped');
  return r.value;
}
try{
  assert.equal(await read(),'READY');
  const blocks=[];
  request(m,{action:'punch',lines:[null,'IMP(S,O)']});
  if(day)startBackup(m,true,1,null);
  let interrupted=false;
  await m.punch.drain(async packet=>{
    blocks.push(packet);
    if(day&&blocks.length===3)child.stdin.write(Uint8Array.of(0,2));
    child.stdin.write(packet);
    const reply=await read();
    if(blocks.length===1){
      assert.equal(reply,'N');
      interrupted=m.trace.some(t=>t.id===2&&t.domain===2)&&m.get(65536+(day?6:2)*2176+96)===25;
      child.stdin.write(Uint8Array.of(0,1));
      assert.equal(await read(),'ATTACHED');
    }else if(day&&blocks.length===3)assert.equal(reply,'N');
    else assert.equal(reply,'Y');
    return reply;
  });
  assert.deepEqual(blocks[0],blocks[1]);
  assert.ok(interrupted);
  if(day){
    assert.deepEqual(blocks[2],blocks[3]);
    assert.equal(finishBackup(m).length,2);
    assert.ok(m.channel.history.length);
    console.log('Tape requests during trial',m.channel.history.length);
  }
  assert.match(m.output[1],/SAVED/);
  assert.match(m.lines(null,'RUN(O)')[1],/ 55/);
  child.stdin.end(Uint8Array.of(0,0));
  assert.equal(await closed,0);
  assert.deepEqual(new Uint8Array(readFileSync(cwd+'/punched.bin')),punch(line+'\nSECOND RECORD\n'));
  console.log('DVDUPY punched',2,'blocks with',blocks.length-2,'guest retries. GUEST2 compiled and printed 55.',cwd);
}finally{
  if(!child.stdin.writableEnded)child.stdin.end();
  await closed;
}
