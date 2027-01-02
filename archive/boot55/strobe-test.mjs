import {Boot55} from '../../docs/781a/boot55.js';
import {format} from '../../docs/781a/cold.js';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
for(const pack of ['withdrawal','extra']){
 const m=new Boot55(format(readFileSync('build/boot55/'+pack+'/system.bin')));
 const source=['%BEGIN','%INTEGER I,S','%INTEGERARRAY A(0:16383)','S=0','%CYCLE I=0,1,15',
 'A(I*1024)=I','%REPEAT','%CYCLE I=15,-1,0','S=S+A(I*1024)','%REPEAT','WRITE(S,1)','%ENDOFPROGRAM'];
 const send=line=>m.lines(line)[0];
 send('USER01');send('DEMO');
 for(const s of ['EDIT(S)',...source])assert.equal(send(s),'>');
 assert.match(send('.'),/SAVED/);
 const events=[];
 for(const line of ['IMP(S,O)','RUN(O)','IMP(S,O)','RUN(O)','RUN(O)','FLIST']){
  const before=m.drums.counts.slice();
  const result=send(line);
  if(line==='RUN(O)')assert.equal(result,' 120\nCOMMAND:');
  if(line==='IMP(S,O)')assert.equal(result,'SAVED\nCOMMAND:');
  events.push({line,cat:m.get(65540),attempts:m.get(56560),rescued:m.get(56564),freed:m.get(56568),
   requests:m.drums.counts.map((n,i)=>n-before[i])});
 }
 const expected=pack==='extra'?1:0;
 assert.equal(events[1].attempts,0);
 assert.equal(events[2].rescued,expected);
 assert.equal(events.at(-1).attempts,expected);
 assert.equal(events.at(-1).freed,2*expected);
 console.log(JSON.stringify({pack,events}));
}
