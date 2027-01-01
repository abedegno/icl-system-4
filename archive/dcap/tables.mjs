import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {single} from './sources.mjs';
export function parse(text){
 const [,last,raw,entry]=text.match(/SYMBOL\(1300:\s*(\d+)\)=([\s\S]*?);\s*%CONSTINTEGER SS=\s*(\d+)/);
 const numbers=raw.split(',').map(Number);
 assert.equal(numbers.length,Number(last)-1299);
 assert.ok(numbers.every(Number.isInteger));
 return {numbers,entry:Number(entry)};
}
const target=parse(single('ERCC07.JALG01S'));
assert.deepEqual([target.numbers.length,target.entry],[971,2178]);
const expected=[[982,2146],[967,2174],[967,2174],[979,2185],[980,2186],[1005,2211]];
for(const [i,pair] of expected.entries()){
 const text=k=>readFileSync('build/toal78/dcap/'+k+(4+i),'latin1');
 const table=parse(text('TAB'));
 assert.deepEqual(table,parse(text('REP')));
 assert.deepEqual([table.numbers.length,table.entry],pair);
 const diff=table.numbers.findIndex((v,j)=>v!==target.numbers[j]);
 assert.ok(diff>=0);
 console.log(4+i, ...pair,'first difference from JALG01S at',1300+diff);
}
