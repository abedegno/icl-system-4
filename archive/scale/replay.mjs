import {shortcut} from './admit.mjs';
import {profile} from './profile.mjs';
import deck from '../../docs/781a/scale-deck.js';
import assert from 'node:assert/strict';
import {Scale,name,execute} from '../../docs/781a/scale.js';
const n=Number(process.argv[2]||6);
const ids=Array.from({length:n},(_,i)=>i+1);
const trialP2=process.argv.includes('--shortcut')?shortcut(deck.p):undefined;
const m=new Scale(n,{trialP2,group:!process.argv.includes("--blocks"),overlap:!process.argv.includes('--serial')});
const measure=process.argv.includes('--profile')?profile(m,trialP2??deck.p):null;
const counters=()=>({steps:m.cpu.steps,...m.report(),chains:m.drums.decisions,
 pseudo:m.pseudo,migrations:m.migrations,locked:m.get(63340),refs:[...m.refs],requests:[...m.drums.counts]});
const rows=[];
function verify(output){
 const value=m.replies();
 assert.deepEqual(value,ids.map(()=>output));
 assert.equal(m.get(63340),Math.ceil(n/14));
 assert.equal(new Set(ids.map(i=>m.port(i))).size,n);
 assert.equal(new Set(ids.map(i=>m.list(i))).size,n);
}
function send(text,output){
 m.send(ids.map(i=>typeof text==='function'?text(i):text));
 verify(output);
}
m.open(ids);verify('SYSTEM NAME:');
send(name,'PASSWORD:');send('DEMO','COMMAND:');
for(const i of ids)assert.equal(m.get(m.port(i)+20),127+i);
rows.push(counters());
send('FLIST','S COMMAND:');
send('IMP','>');send('%BEGIN','>');
send(i=>'WRITE('+i+',1)','>');send('%ENDOFPROGRAM','>');
rows.push(counters());
m.send(ids.map(()=>'.'));rows.push(counters());
assert.equal(m.get(41000),0);assert.equal(m.get(40996),0);
for(const i of ids){
 assert.equal(m.port(i),0);assert.equal(m.list(i),0);
 assert.equal(m.store[i-1][128+83*24+12],0);
 const view=new DataView(m.files[i-1].buffer);
 assert.equal(view.getUint32(4),24);
 assert.equal(new TextDecoder().decode(m.files[i-1].slice(24,view.getUint32(0))),'%BEGIN\nWRITE('+i+',1)\n%ENDOFPROGRAM\n');
}
for(let i=1;i<=201;i++)assert.equal(m.get(43008+i*4),0);
for(let i=1;i<=2048;i++)assert.equal(m.get(45052+4*i),0);
for(let i=1;i<=29;i++)assert.equal(m.get(44200+4*i),0);
const answers=execute(m.objects());
assert.deepEqual(answers,ids);
console.log(JSON.stringify({group:m.options.group,overlap:m.options.overlap,login:rows[0],source:rows[1],compile:rows[2],answers,profile:measure?.()},null,2));
