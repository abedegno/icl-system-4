// Test the two upper source-size bins without changing the pack.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Boot55} from '../../docs/781a/boot55.js';
import {format} from '../../docs/781a/cold.js';
const large=process.argv.includes("--april");
for(const size of large?[750,1750,2500]:[750,1750]){
 const m=new Boot55(format(readFileSync(large?'build/boot55/april/system.bin':'docs/781a/boot55.bin')));
 const send=line=>m.lines(line)[0];
 send('USER01');assert.match(send('DEMO'),/COMMAND:$/);
 const lines=['%BEGIN','%INTEGER I,X','X=0','%CYCLE I=1,1,1'];
 for(let j=0;j<size-7;j+=10)lines.push(Array(Math.min(10,size-7-j)).fill('X=X+1').join(';'));
 lines.push('%REPEAT','WRITE(X,1)','%ENDOFPROGRAM');
 assert.equal(lines.join(';').split(';').length,size);
 for(const line of ['EDIT(S)',...lines])assert.equal(send(line),'>');
 assert.match(send('.'),/SAVED/);
 const before={...m.cost},start=m.drums.now;
 const result=send('IMP(S,O)');
 console.log(JSON.stringify({size,result,virtual:(m.cost.virtual-before.virtual)/1e9,
  supervisor:(m.cost.supervisor-before.supervisor)/1e9,elapsed:(m.drums.now-start)/1e9}));
 if(large){
  assert.equal(result,"SAVED\nCOMMAND:");
  assert.equal(send("RUN(O)")," "+(size-7)+"\nCOMMAND:");
 }
 assert.match(result,/^(OBJECT TOO LARGE|SAVED)\nCOMMAND:$/);
}
