// Later SIVC task. Keep its PDP-11 compiler trial separate from the native harness.
import {assembly11,compile11} from '../../imp11.mjs';
import {Boot55} from '../../docs/781a/boot55.js';
import {format} from '../../docs/781a/cold.js';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const raw=readFileSync('build/boot55/bench/erte/erteicl_scpt2s.txt');
assert.equal(createHash('sha256').update(raw).digest('hex'),'74271b0d3a3bb32fe2f2629a010a9982a4c0affd74f0791e3c037e848f44d0b3');
const source=raw.toString('latin1').replace(/^.*[^\x00-\x7f].*$/gm,s=>{
 assert.match(s,/^\s*!/);return '!';
});
const probe=text=>{
 try{
  const {assembly}=assembly11(text);
  return {assemblyBytes:assembly.length};
 }catch(e){
  const match=e.message.match(/STMTS FAULTS\s*;\s*(\d+)\s+(\d+)/);
  if(!match)throw e;
  return {statements:+match[1],faults:+match[2]};
 }
};
const task=probe(source);
const reader=source.match(/%ROUTINE READIT[\s\S]*?^%END$/m)[0]
 .replace(/         %IF INQ[\s\S]*?REPORT\(-9\)/,'         %STOP');
const data='0 1 25 10\nEXAMPL 0 1 10 2 3 4\n';
const lines=['%BEGIN','%INTEGER X,DPOS','%BYTEINTEGERARRAY DBLK(0:511)',
 '%ROUTINE REPORT(%INTEGER N)','%STOP','%END',...reader.split('\n'),
 ...Array.from(data,(c,i)=>'DBLK('+i+')='+c.charCodeAt(0)),'DPOS=0',
 ...[0,0,0,0,1,1,1,1,1,1,1,0,0,0,0,0,0].flatMap(mode=>['READIT(X,'+mode+')','WRITE(X,1)']),
 '%ENDOFPROGRAM'].map(s=>s.trim()).filter(s=>s&&!s.startsWith('!'));
const deck=lines.map(s=>s.replaceAll('=NL','=10')).join('\n')+'\n';
const subset=probe(deck);
assert.ok(subset.assemblyBytes>0);
// Absolute inspection layout only. No substituted trap vectors.
const layout='*.ABSOLUTE\n*MAIN\n*ENDCO\n*SYSSTK\n*.=100\n*0\n*STB:.=.+4000\n*SYSSTK:\n%CONTROL 4\n';
const binary=compile11(layout+deck);
subset.tapeBytes=binary.tape.length;
subset.records=binary.records.length;
subset.sha256=createHash('sha256').update(binary.tape).digest('hex');
const m=new Boot55(format(readFileSync('build/boot55/files/system.bin')));
const send=line=>m.lines(line)[0];
send('USER01');send('DEMO');
for(const line of ['EDIT(S)',...lines])assert.equal(send(line),'>',line);
assert.match(send('.'),/SAVED/);
assert.equal(send('IMP(S,O)'),'SAVED\nCOMMAND:');
const reply=send('RUN(O)');
assert.equal(reply,' 0 1 25 10 10 69 88 65 77 80 76 0 1 10 2 3 4\nCOMMAND:');
console.log(JSON.stringify({task,subset,data,reply}));
