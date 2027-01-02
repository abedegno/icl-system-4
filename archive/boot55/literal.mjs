// Record the station's response to long PRINTSTRING actual parameters.
import {Boot55} from '../../docs/781a/boot55.js';
import {format} from '../../docs/781a/cold.js';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const pack=readFileSync('build/boot55/april/system.bin');
for(const sizes of [[47],[48],[49],[50],[51],[52],[53],[54],[55],[56],[57],[58],[59],[60],[61],[62],[63],[64],[65],[32,32]]){
 const m=new Boot55(format(pack));
 const send=text=>m.lines(text)[0];
 send('USER01');send('DEMO');
 for(const s of ['EDIT(S)','%BEGIN',...sizes.map(n=>'PRINTSTRING("'+'X'.repeat(n)+'")'),'%ENDOFPROGRAM'])assert.equal(send(s),'>');
 assert.equal(send('.'),'SAVED\nCOMMAND:');
 const result=send('IMP(S,O)');
 const state=m.get(65632);
 const ran=result=== 'SAVED\nCOMMAND:';
 if(ran)assert.equal(send('RUN(O)'),'X'.repeat(sizes.reduce((a,b)=>a+b))+'\nCOMMAND:');
 assert.equal(ran,sizes.every(n=>n+15<=72));
 if(sizes[0]===58)assert.match(result,/SYNTAX/);
 console.log(JSON.stringify({sizes,result,state,ran}));
}
