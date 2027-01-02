// Does the station compiler consume text beyond column 72?
import {Boot55} from '../../docs/781a/boot55.js';
import {format} from '../../docs/781a/cold.js';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const pack=readFileSync('build/boot55/april/system.bin');
for(const n of [12,13,16,20]){
 const m=new Boot55(format(pack));
 const send=text=>m.lines(text)[0];
 send('USER01');send('DEMO');
 const row=Array(n).fill('X=X+1').join(';');
 for(const s of ['EDIT(S)','%BEGIN','%INTEGER X','X=0',row,'WRITE(X,1)','%ENDOFPROGRAM'])assert.equal(send(s),'>');
 assert.equal(send('.'),'SAVED\nCOMMAND:');
 assert.equal(send('IMP(S,O)'),'SAVED\nCOMMAND:');
 const answer=send('RUN(O)');
 assert.equal(answer,' 12\nCOMMAND:');
 console.log(JSON.stringify({n,length:row.length,answer}));
}
