import {Session,media,clock} from './machine.mjs';
import {observed} from './check.mjs';
import {format} from '../../docs/781a/cold.js';
import {request,panel,punch} from '../../docs/781a/unit-record.js';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const Checked=observed(Session);
const read=name=>readFileSync('docs/skimp/mk2/'+name+'.in','ascii').trimEnd();
const enhanced=()=>format(readFileSync('build/781a/integer-input.bin'));
function job(m,src,data='',tape=false,lines=[]){
 const text="//GUEST6 JOB 'EDINBURGH'\n// EXEC IMP\n//SYSIN DD *\n"+src+'\n'+data+"//\n";
 const start=m.cpu.steps;
 request(m,{action:'read',...(tape?{bytes:punch(text)}:{text}),lines});m.run();
 const terminals=m.output.slice();
 const ids=[...new Set(m.trace.map(r=>r.id))];
 const {rc}=panel(m,'read').jobs.at(-1);
 request(m,{action:'print'});m.run();
 const {listing}=panel(m,'print');
 console.log(tape?'Paper tape':'Cards',ids,rc,m.cpu.steps-start,'instructions');
 return {listing,terminals,rc,ids};
}
function solve(n,a,b){
 if(!n)return [];
 const c=6-a-b;
 return [...solve(n-1,a,c),[a,b],...solve(n-1,c,b)];
}
const hanoi=read('HANOI');
const missing=job(new Checked(media(),clock),hanoi,'3 1 3 0\n');
assert.equal(missing.rc,12);assert.match(missing.listing,/UNRESOLVED S#READ/);
console.log('Control reported UNRESOLVED S#READ');
for(const n of [3,6,7]){
 const m=new Checked(enhanced(),clock);
 m.lines('GUEST1','GUEST4');m.lines('DEMO','DEMO');
 for(const s of ['EDIT(S)',...read('TEST').split('\n'),'.'])m.lines(s,s);
 const tape=n!==3;
 const result=job(m,hanoi,n+' 1 3 0\n',tape,['IMP(S,O)','IMP(S,O)']);
 assert.equal(result.rc,0,result.listing.slice(-180));
 for(const id of [1,4,7,11])assert.ok(result.ids.includes(id));
 for(const r of result.terminals)assert.match(r,/SAVED/);
 // The guest printer substitutes FF for LF on line 60.
 if(tape)assert.ok(result.listing.includes("\f"));
 const moves=[...result.listing.replaceAll("\f","\n").matchAll(/^ ([123]) ([123]) *$/gm)].map(m=>[+m[1],+m[2]]);
 assert.deepEqual(moves,solve(n,1,3));
 const run=m.lines('RUN(O)','RUN(O)');
 assert.deepEqual(run,['\nCOMMAND:','\nCOMMAND:']);
 console.log('Rees TEST on two terminals, HANOI',n,'discs,',moves.length,'moves verified',m.observations.dispatches,'maps checked');
}
const signed=job(new Checked(enhanced(),clock),'%BEGIN\n%INTEGER I,J\nREAD(I)\nREAD(J)\nWRITE(I+J,1)\n%ENDOFPROGRAM','-27 +8\n');
assert.match(signed.listing,/\n ?-19\n/);
assert.equal(signed.rc,0);
console.log('Signed input',signed.listing.slice(signed.listing.indexOf('-19')).trim());
