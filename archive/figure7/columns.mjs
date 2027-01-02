import {login} from './trial.mjs';
import assert from 'node:assert/strict';
const m=login();
for(const n of [64,72,73,80,95,120]){
 const line='1234567890'.repeat(12).slice(0,n);
 for(const s of ['EDIT(S)',line,'.'])m.lines(s,null);
 const r=m.lines('LIST(S)',null)[0];
 assert.equal(r,line+"\nCOMMAND:"); console.log(n,"bytes preserved");
}
// At column 73 the compiler's file-input path temporarily inserts LF.
for(const pos of [72,73,74,92]){
 const s='X=1;'.padEnd(pos-1)+'X=2';
 const test=pos===72?'X=1;'.padEnd(69)+'X=2':s;
 for(const line of ['EDIT(S)','%BEGIN','%INTEGER X',test,'WRITE(X,1)','%ENDOFPROGRAM','.'])m.lines(line,null);
 const r=m.lines('LIST(S)',null)[0];assert.ok(r.includes(test));
 const o=m.lines('IMP(S,O)',null)[0];
 assert.match(o,/SAVED/);
 const run=m.lines('RUN(O)',null)[0];
 assert.equal(run,' '+(pos===72?2:1)+'\nCOMMAND:');
 console.log(test.length,'columns printed',run.trim().split('\n')[0]);
}
