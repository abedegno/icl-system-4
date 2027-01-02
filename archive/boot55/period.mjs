// Surviving teaching examples on the April experimental installation.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Boot55} from '../../docs/781a/boot55.js';
import {format} from '../../docs/781a/cold.js';
const media=format(readFileSync('build/boot55/april-read/system.bin'));
const read=name=>readFileSync(name,'ascii').trimEnd().split(/\r?\n/);
const m=new Boot55(media);
function send(s){return m.lines(s)[0]}
send('USER01');assert.match(send('DEMO'),/COMMAND:$/);
function compile(lines){
 for(const s of ['EDIT(S)',...lines])assert.equal(send(s),'>');
 assert.match(send('.'),/SAVED/);
 assert.equal(send('IMP(S,O)'),'SAVED\nCOMMAND:');
}
function moves(n,a,b){
 if(!n)return '';
 const c=6-a-b;
 return moves(n-1,a,c)+' '+a+' '+b+'\n'+moves(n-1,c,b);
}
compile(read('docs/skimp/mk2/TEST.in'));
assert.equal(send('RUN(O)'),'\nCOMMAND:');
console.log('TEST returned');
compile(read('docs/skimp/mk2/HANOI.in'));
for(const n of [3,7,9]){
 assert.equal(send('RUN(O)'),'');
 const out=send(n+' 1 3 0');
 assert.equal(out,moves(n,1,3)+'\nCOMMAND:');
 console.log('HANOI',n,2**n-1,'moves',out.length,'characters');
}
const primes=read('archive/boot55/primes.imp').map(s=>s==='GIVEN=99'?'READ(GIVEN)':s);
compile(primes);
for(const limit of [99,251]){
 assert.equal(send('RUN(O)'),'');
 const out=send(String(limit));
 const primes=[];
 for(let i=2;i<limit;i++)if(!primes.some(p=>i%p===0))primes.push(i);
 assert.deepEqual(out.match(/\d+/g).map(Number),[limit,...primes]);
 console.log('PRIMES',limit,primes.length,'primes');
}
