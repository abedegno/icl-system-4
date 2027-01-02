import {replacement} from '../../docs/781a/boot55-pack.js';
import {Boot55} from '../../docs/781a/boot55.js';
import {format} from '../../docs/781a/cold.js';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const media=format(readFileSync('build/boot55/system.bin'));
const m=new Boot55(media);
m.lines('USER01','USER02');
m.lines('DEMO','DEMO');
assert.match(m.lines(null,'SYSGEN')[1],/FAILED/);
for(let i=0;i<5;i++){
 const [msg,other]=m.lines('SYSGEN','FLIST');
 console.log("Stage",i,msg.split("\n")[0],m.cpu.steps);
 assert.match(other,/COMMAND:/);
 assert.equal(msg,(i===4?'PACK READY':'VERIFIED')+'\nCOMMAND:');
}
for(let i=0;i<57;i++){
 const rebuilt=media.files.get(66000+i);
 const ref=i<52?media.rdu.subarray(i*4096,(i+1)*4096):media.files.get(84270+i-52)??new Uint8Array(4096);
 assert.equal(rebuilt.findIndex((x,j)=>x!==ref[j]),-1,'Generated page '+i);
}
const guest=new Boot55(replacement(media));
guest.lines('USER01');guest.lines('DEMO');
for(const line of ['EDIT(S)','%BEGIN','WRITE(55,1)','%ENDOFPROGRAM','.','IMP(S,O)'])guest.lines(line);
assert.equal(guest.lines('RUN(O)')[0],' 55\nCOMMAND:');
