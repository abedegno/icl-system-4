import {Cohort} from '../../docs/781a/cohort.js';
import {observed} from '../residency/check.mjs';
import {pack,clock,each,login} from './six.mjs';
import {meter,program} from '../figure7/trial.mjs';
import assert from 'node:assert/strict';
class Machine extends observed(Cohort){get cohort(){return true}}
const m=new Machine(pack(),clock);
assert.equal(m.operator('AUTO'),'AUTO');
login(m);
const measured=meter(m),rows=[];
function send(label,lines){
 const {output,times,wait,total,steps}=measured(()=>m.lines(...lines));
 const max=k=>Math.max(...m.trace.map(r=>r[k]));
 const ids=new Set(m.trace.filter(r=>r.compiler).map(r=>r.id));
 rows.push({label,steps,times,wait,total,compilerUsers:ids.size,refs:max('compilerRefs'),resident:max('resident')});
 return output;
}
const sendAll=(line)=>send(line,each(()=>line));
const sources=each(i=>program(47+i*10,100+i));
for(const line of ['EDIT(S)'])assert.deepEqual(sendAll(line),each(()=>'>'));
for(let k=0;k<Math.max(...sources.map(s=>s.length));k++){
 const lines=sources.map(s=>s[k]??null);
 assert.deepEqual(send('source',lines),lines.map(s=>s?'>':''));
}
assert.deepEqual(sendAll('.'),each(()=>'SAVED\nCOMMAND:'));
assert.deepEqual(sendAll('IMP(S,O)'),each(()=>'SAVED\nCOMMAND:'));
assert.ok(rows.at(-1).refs>1);
const expected=each(i=>' '+(40+i*10)*(100+i)+'\nCOMMAND:');
assert.deepEqual(sendAll('RUN(O)'),expected);
assert.deepEqual(sendAll('FLIST'),each(()=>'O\nS\nCOMMAND:'));
const logout=sendAll('LOGOUT');
for(const r of logout)assert.match(r,/SYSTEM NAME:$/);
for(let i=0;i<6;i++)assert.equal(m.get(53248+i*288+272),0);
for(let i=36;i<=38;i++)assert.equal(m.get(i*4096+972),0);
const restarted=new Machine(structuredClone(m.media),clock);
login(restarted);
assert.deepEqual(restarted.lines(...each(()=>'RUN(O)')),expected);
console.log(JSON.stringify({rows,expected,logout,observations:m.observations,afterRestart:restarted.observations,channel:m.counts},null,2));
