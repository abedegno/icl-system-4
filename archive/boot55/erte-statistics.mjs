// Run the four later ERTE modules on measured 4/75 compiler command times.
import {Boot55} from '../../docs/781a/boot55.js';
import {format} from '../../docs/781a/cold.js';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const rows=name=>readFileSync('archive/boot55/results/workload/'+name+'.jsonl','utf8').trim().split('\n').map(s=>JSON.parse(s));
const hashes=new Map(rows('erte').map(x=>[x.name,x.sha256]));
const sample=rows('skimp').map(x=>Math.round(x.ns/1e8));
function local(name){
 const file='erteicl_'+name+'.txt';
 const data=readFileSync('build/boot55/bench/erte/'+file);
 assert.equal(createHash('sha256').update(data).digest('hex'),hashes.get(file));
 const lines=data.toString('ascii').split('\n');
 const start=lines.findIndex(line=>line.startsWith('%EXTERNALROUTINE '));
 assert.ok(start>=0);
 const result=[];
 let skip=false;
 for(const line of lines.slice(start)){
  if(skip||line.startsWith('%EXTERNALROUTINESPEC')){
   skip=line.endsWith('%C');
   continue;
  }
  if(!line.trim()||line.startsWith('!')||line==='%ENDOFFILE')continue;
  // 9/18 requires literal switch labels. Use ARITH's own constants.
  result.push(line.replace(/^SW\((ADD|SUB|MPY|DIV)\):/,(_,label)=>
   'SW('+['ADD','SUB','MPY','DIV'].indexOf(label)+'):').replace('%EXTERNALROUTINE ','%ROUTINE ').replace(/PRINTSTRING\('([^']*)'\)/g,'PRINTSTRING("$1")'));
 }
 return result;
}
const src=['%BEGIN',...['arith2','printd','sqrts','avars'].flatMap(local),
 '%INTEGERARRAY A(1:5)',...sample.map((n,i)=>'A('+(i+1)+')='+n),'AVAR(A,5,1,1,0,0)','%ENDOFPROGRAM'];
const m=new Boot55(format(readFileSync('build/boot55/extra/system.bin')));
const send=line=>m.lines(line)[0];
send('USER01');send('DEMO');
for(const line of ['EDIT(S)',...src]){
 assert.ok(line.length<=72,line);
 assert.equal(send(line),'>');
}
assert.match(send('.'),/SAVED/);
assert.equal(send('IMP(S,O)'),'SAVED\nCOMMAND:');
const reply=send('RUN(O)');
// Match AVAR mode 1's integer truncation before computing variance.
const avg=f=>Math.floor(sample.reduce((s,x)=>s+f(x),0)/sample.length);
const mean=avg(x=>x),variance=avg(x=>x*x)-mean*mean;
const sd=Math.floor(Math.sqrt(variance));
const cv=(Math.floor(100*variance/(mean*mean))/100).toFixed(2);
assert.ok(reply.includes('AVERAGE ='+String(mean).padStart(8)+'\n'));
assert.ok(reply.includes('STANDARD DEVIATION='+String(sd).padStart(8)+'\n'));
assert.ok(reply.endsWith('SQUARED COEFFICIENT OF VARIATION='+cv.padStart(9)+'\n\nCOMMAND:'));
console.log(JSON.stringify({sample,reply}));
