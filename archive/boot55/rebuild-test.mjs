import {Boot55} from '../../docs/781a/boot55.js';
import {format} from '../../docs/781a/cold.js';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const media=format(readFileSync('build/boot55/system.bin'));
const m=new Boot55(media);
m.lines('USER01','USER02');
m.lines('DEMO','DEMO');
let threshold=0;
m.observe=p=>{
 if(m.cpu.steps>=threshold){
  console.log('Steps',m.cpu.steps,m.get(65560),m.get(65656),m.get(2008));
  threshold+=10000000;
 }
};
for(const [command,end] of [['REBUILD','COMPILER READY'],['RUNTIME','TOOLS READY']]){
 const [answer,reply]=m.lines(command,'FLIST');
 console.log(command,answer.slice(-250),m.get(65632),m.get(2004),m.get(2008));
 assert.ok(answer.includes(end));
 assert.match(reply,/COMMAND:/);
 for(let i=command==='REBUILD'?0:28;i<(command==='REBUILD'?28:30);i++){
  const generated=media.files.get(66060+i);
  const ref=media.files.get(i<27?83000+i:[84320,84323,84321][i-27]);
  assert.equal(generated.findIndex((x,j)=>x!==ref[j]),-1,'Tool page '+i);
 }
}
for(const [index,rdu] of [[90,0],[92,44]]){
 const page=media.files.get(66000+index);
 assert.equal(page.findIndex((x,j)=>x!==media.rdu[rdu*4096+j]),-1,'RDU page '+rdu);
}
import {replacement} from '../../docs/781a/boot55-pack.js';
console.log('Guest tools match, starting generation');
for(let i=0;i<5;i++){
 const msg=m.lines('SYSGEN')[0];
 console.log(i,msg,m.cpu.steps);
 assert.match(msg,i===4?/PACK READY/:/VERIFIED/);
}
const original=replacement(media);
for(let i=0;i<27;i++)media.files.delete(83000+i);
for(const n of [82512,82518,82939,82940,84320,84321,84323,84276])media.files.delete(n);
for(const n of [0,44,50,51])media.files.get(66000+n).fill(0);
const next=replacement(media,true);
assert.deepEqual(next.rdu,original.rdu);
for(const [n,page] of original.files)if(n<66000||n>66092)assert.deepEqual(next.files.get(n),page);
const reboot=new Boot55(next);
for(const line of ['USER02','DEMO','EDIT(S)','%BEGIN','WRITE(75,1)','%ENDOFPROGRAM','.','IMP(S,O)'])reboot.lines(null,line);
assert.equal(reboot.lines(null,'RUN(O)')[1],' 75\nCOMMAND:');
console.log('Restaged tools booted and produced 75');
