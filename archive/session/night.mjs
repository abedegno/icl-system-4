import {Session,media,clock} from './target.mjs';
import {request,panel} from '../../docs/781a/unit-record.js';
import assert from 'node:assert/strict';
const d=media();
d.tariff=1976;
const m=new Session(d,clock);
for(let i=1;i<=6;i+=2){
 m.lines('GUEST'+i,'GUEST'+(i+1));
 for(const x of ['DEMO','EDIT(S)','%BEGIN','WRITE(41,1)','%ENDOFPROGRAM','.','EDIT(J)','PROJECT(A9)','IMP(S,O)','RUN(O)','.','DETACH(J)','STOP'])
  m.lines(x.replace('41',''+(40+i)),x.replace('41',''+(41+i)));
}
const jobs=panel(m,'night').jobs;
console.log('Queued',jobs.length);
assert.equal(jobs.length,6);
const cold=new Session(structuredClone(m.media),()=>Date.UTC(1974,2,6,2));
request(cold,{action:'night'});cold.run();
const done=panel(cold,'night').jobs;
console.log(done.map(j=>[j.name,j.rc,j.state]),cold.counts);
assert.equal(done.length,6);
for(const j of done){assert.equal(j.rc,0);assert.equal(j.state,3)}
for(let i=1;i<=6;i+=2){
 cold.lines('GUEST'+i,'GUEST'+(i+1));cold.lines('DEMO','DEMO');
 const r=cold.lines('RUN(O)','RUN(O)');
 console.log(r);
 assert.deepEqual(r,[40+i,41+i].map(v=>' '+v+'\nCOMMAND:'));
 cold.lines('LOGOUT','LOGOUT');
}
