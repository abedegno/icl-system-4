import {inspect,checkSelector} from "./audit.mjs";
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Boot55} from '../../docs/781a/boot55.js';
import {format} from '../../docs/781a/cold.js';

const media=format(readFileSync('build/boot55/system.bin'));
const users=process.argv.includes('--all')?Array.from({length:55},(_,i)=>i):[0,14,28,42,54];
let m;
let verified=0;
function boot(){
 m=new Boot55(media);
 m.observe=p=>{verified=Math.max(verified,inspect(m,p))};
 assert.equal(m.cpu.memory.length,1048576);
 assert.equal(m.get(63340),4);
 assert.deepEqual(m.output,Array(55).fill('SYSTEM NAME:'));
 assert.equal(new Set(m.output.map((_,i)=>m.port(i))).size,55);
 assert.throws(()=>m.lines('USER01','X'.repeat(127)),/unavailable/);
 assert.equal(m.get(m.port(0)),0);
 assert.equal(m.lines('USER01')[0],'PASSWORD:');
 assert.equal(m.lines('BAD')[0],'SYSTEM NAME:');
 send(i=>'USER'+String(i+1).padStart(2,'0'),'PASSWORD:');
 send('DEMO','EMAS 781A   RECONSTRUCTION\nCOMMAND:');
}
function send(input,expected){
 const lines=[],reply=Array(55).fill('');
 for(const i of users){
  lines[i]=typeof input==='function'?input(i):input;
  reply[i]=typeof expected==='function'?expected(i):expected;
 }
 const result=m.lines(...lines);
 checkSelector(m);
 console.log(lines[0],m.cpu.steps,m.peak,m.shared,m.get(40996),m.get(63352),m.drums.decisions);
 assert.deepEqual(result,reply);
}
boot();
send('EDIT(S)','>');
send('%BEGIN','>');
send(i=>'WRITE('+(i+1)+',1)','>');
send('%ENDOFPROGRAM','>');
send('.','SAVED\nCOMMAND:');
send('IMP(S,O)','SAVED\nCOMMAND:');
assert.ok(verified>=2);
assert.ok(m.drums.decisions>0);
if(users.length===55)assert.ok(m.get(63352)>0);
const answer=i=>' '+(i+1)+'\nCOMMAND:';
send('RUN(O)',answer);
// Power off without LOGOUT. Only RDU and file-store pages survive.
boot();
send('LIST(S)',i=>'%BEGIN\nWRITE('+(i+1)+',1)\n%ENDOFPROGRAM\nCOMMAND:');
send('RUN(O)',answer);
send('LOGOUT','SYSTEM NAME:');
assert.equal(m.get(41000),4);
assert.ok([...m.privatePages.keys()].every(k=>Math.floor((k-2000000)/4096)===56));
assert.equal(m.lines('USER01')[0],'PASSWORD:');
assert.match(m.lines('DEMO')[0],/COMMAND:$/);
assert.equal(m.lines('RUN(O)')[0],answer(0));
