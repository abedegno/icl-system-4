// A locally written pressure test. Write a different value into each
// 4 KiB page, then traverse in the opposite order after active-store cuts.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Boot55} from '../../docs/781a/boot55.js';
import {format} from '../../docs/781a/cold.js';
const image=readFileSync(process.argv[2]??'build/boot55/system.bin');
const source=`%BEGIN
%INTEGER I,N
%INTEGERARRAY A(0:131071)
N=0
%CYCLE I=0,1,127
A(I*1024)=I+1
%REPEAT
%CYCLE I=127,-1,0
N=N+1 %IF A(I*1024)=I+1
%REPEAT
WRITE(N,1)
%ENDOFPROGRAM`;
for(const mode of [3,1,2]){
 const media=format(image);
 new DataView(media.rdu.buffer).setUint32(41040,mode);
 const m=new Boot55(media);
 const send=s=>m.lines(s)[0];
 send('USER01');send('DEMO');
 for(const s of ['EDIT(S)',...source.split('\n'),'.'])assert.match(send(s),/^>|SAVED/);
 assert.match(send('IMP(S,O)'),/SAVED/);
 const start=m.get(65536+60);
 const out=send('RUN(O)');
 console.log({mode,checkpoints:m.get(65536+60)-start,out});
 assert.ok(m.get(65536+60)>start);
 assert.equal(out,' 128\nCOMMAND:');
}
