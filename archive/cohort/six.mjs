import {Cohort,format} from '../../docs/781a/cohort.js';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
export const pack=()=>format(readFileSync('docs/781a/cohort.bin'));
export const clock=()=>Date.UTC(1974,3,22,15);
export const each=fn=>Array.from({length:6},(_,i)=>fn(i+1));
export function boot(){
 const m=new Cohort(pack(),clock);
 assert.equal(m.operator('AUTO'),'AUTO');
 return m;
}
export function login(m){
 const send=(lines,pattern)=>{
  const replies=m.lines(...lines);
  assert.equal(replies.length,6);
  for(const r of replies)assert.match(r,pattern);
 };
 send(each(i=>'GUEST'+i),/PASSWORD:/);
 send(each(()=>'DEMO'),/COMMAND:/);
}
