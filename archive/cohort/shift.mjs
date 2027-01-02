// Six consoles and the backup pair share P2, interrupts and the disc indexes.
import assert from 'node:assert/strict';
import {Cohort} from '../../docs/781a/cohort.js';
import {boot,each,login,clock} from './six.mjs';
import {startBackup,finishBackup} from '../../docs/781a/online.js';
import {panel,request} from '../../docs/781a/unit-record.js';
import {observed} from '../residency/check.mjs';
class Checked extends observed(Cohort){get cohort(){return true}}
const m=boot();login(m);
const all=line=>m.lines(...each(i=>line.replace('@',i)));
for(const s of ['EDIT(F)','PERSONAL @','.','CHERISH(F)','EDIT(S)','%BEGIN','WRITE(7@,1)','%ENDOFPROGRAM','.'])all(s);
function transfer(weekly,serial,cmd){
 startBackup(m,weekly,serial,each(()=>cmd),0);
 m.run();
 const ids=new Set(m.trace.map(r=>r.id));
 assert.ok([1,2,3,4,5,6,8,9].every(i=>ids.has(i)));
 const drives=finishBackup(m);
 console.log(weekly?'Weekly':'Incremental',drives.map(r=>r.records.length),m.channel.interrupts);
 return m.output;
}
assert.deepEqual(transfer(true,1,'IMP(S,O)'),each(()=>'SAVED\nCOMMAND:'));
for(const s of ['EDIT(T)','SECOND @','.','CHERISH(T)'])all(s);
assert.deepEqual(transfer(false,2,'RUN(O)'),each(i=>' 7'+i+'\nCOMMAND:'));
assert.throws(()=>startBackup(m,false,2,[],0),/Sequence/);
assert.ok(m.channel.interrupts>0);
for(const s of ['EDIT(J)','PROJECT(A9)','RUN(O)','.'])all(s);
const replies=all('DETACH(J)');
replies.forEach((r,i)=>assert.ok(r.includes('GUEST'+(i+1)+'0'+(i+1)+' DETACHED'),r));
all('STOP');
const cold=new Checked(structuredClone(m.media),clock);
request(cold,{action:'night'});cold.run();
const jobs=panel(cold,'night').jobs;
assert.equal(jobs.length,6);
assert.ok(jobs.every(j=>j.rc===0&&j.state===3));
console.log('Six completions',jobs.map(j=>j.name).join(' '));
const payloads=[...cold.privatePages.keys()].filter(x=>x>=2028813&&x<=2028841);
for(let i=0;i<6;i++){
 for(const k of [2,3])assert.ok(payloads.includes(2028812+5*i+k));
}
console.log('DEMONS payload offsets',payloads.map(x=>x-2028812).sort((a,b)=>a-b).join(' '));
const printed=[];
for(let i=0;i<6;i++){
 request(cold,{action:'print'});cold.run();
 const listing=panel(cold,'print').listing;
 assert.match(listing,/\n 7[1-6]\n/);
 printed.push(listing.match(/\n 7[1-6]\n/)[0].trim());
 request(cold,{action:'release'});cold.run();
}
assert.deepEqual(printed.sort(),each(i=>'7'+i));console.log(printed);
console.log('Dispatches',cold.observations.dispatches,'entries',cold.observations.entries,'reused',cold.observations.reuse);
