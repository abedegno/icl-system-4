import {Rotating,media,clock} from './machine.mjs';
import assert from 'node:assert/strict';
for(const [i,name] of ['UNION','STRICT','EMPTY'].entries()){
 const m=new Rotating(media(),clock);
 assert.equal(m.operator(name),name);
 assert.equal(m.get(41040),i+1);
 for(const line of ['GUEST1','DEMO','EDIT(S)','%BEGIN','WRITE(37,1)','%ENDOFPROGRAM','.','IMP(S,O)','RUN(O)']){
  const output=m.lines(line,line.replace('GUEST1','GUEST4').replace('37','61'));
  if(line==='RUN(O)')assert.deepEqual(output,[' 37\nCOMMAND:',' 61\nCOMMAND:']);
 }
 assert.ok(m.drums.decisions);
 console.log(name,m.cpu.steps,m.drums.now,...m.drums.counts,m.drums.decisions,m.get(65536+84),m.get(65536+3*2176+84));
}
