// Compare equal statement counts. Observe the machine's own clock charges.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Boot55} from '../../docs/781a/boot55.js';
import {format} from '../../docs/781a/cold.js';
import {routines} from '../../docs/imp-routines.js';
import {origin} from '../../docs/imp-object.js';
import {compileArchive} from '../../docs/imp-self.js';
const labels=Array(102080).fill('Main');
for(const [offset,name] of routines)labels.fill(name,offset);
const image=readFileSync('build/boot55/withdrawal/system.bin');
function trial(name,source,answer){
 const m=new Boot55(format(image));
 const send=s=>m.lines(s)[0];
 send('USER01');assert.match(send('DEMO'),/COMMAND:$/);
 for(const line of ['EDIT(S)',...source]){
  assert.ok(line.length<=72);
  assert.equal(send(line),'>');
 }
 assert.match(send('.'),/SAVED/);
 const start={...m.cost},requests=m.drums.counts.slice();
 const opcodes={},roles=[0,0,0,0];
 const cpu=m.cpu,charge=cpu.charge,step=cpu.step;
 const misses=cpu.paging.misses;
 const routineNs={},interrupts={};
 let pc=0,turns=0;
 cpu.step=function(){
  pc=this.pc;
  const state=this.state;
  step.call(this);
  if(state===1&&this.state!==1){
   const reason=this.pageFault?'turn':'weight'+this.interruptWeight;
   if(this.pageFault)turns++;
   interrupts[reason]=(interrupts[reason]??0)+1;
  }
 };
 cpu.charge=function(){
  const before=m.cost.virtual;
  charge.call(this);
  const ns=m.cost.virtual-before;
  if(!ns)return;
  const role=m.get(m.get(41060)+120);
  roles[role]+=ns;
  if(role===2){
   const label=labels[pc-origin]??'outside';
   routineNs[label]=(routineNs[label]??0)+ns;
  }
  const key=this.opcode.toString(16).padStart(2,'0');
  const stats=opcodes[key]??=[0,0];
  stats[0]++;stats[1]+=ns;
 };
 assert.equal(send('IMP(S,O)'),'SAVED\nCOMMAND:');
 delete cpu.charge;
 delete cpu.step;
 assert.equal(Object.values(routineNs).reduce((a,b)=>a+b),roles[2]);
 const refills=cpu.paging.misses-misses-turns;
 assert.ok(refills>=0&&routineNs.COMPARE>0&&routineNs.CSS>0);
 const ns=m.cost.virtual-start.virtual;
 assert.equal(roles.reduce((a,b)=>a+b),ns);
 assert.ok(roles[2]>0);
 // Obtain the compiler's statement count separately, outside the clock.
 const {count:statements}=compileArchive(Buffer.from(source.join('\n')+'\n'));
 const result={name,lines:source.length,statements,
  chars:source.join('\n').length+1,ns,roles,supervisor:m.cost.supervisor-start.supervisor,
  interrupts,refills,routineNs,requests:m.drums.counts.map((v,i)=>v-requests[i]),opcodes};
 if(answer===undefined){
  console.log(JSON.stringify(result));
  return;
 }
 const reply=send('RUN(O)');
 if(answer!==null)assert.equal(reply,' '+answer+'\nCOMMAND:');
 else assert.match(reply,/PRIMES LESS THAN[\s\S]*97\s+COMMAND:$/);
 console.log(JSON.stringify(result));
}
if(process.argv.includes('--skimp')){
 for(const letter of 'bceda'){
  const name='skimp'+letter+'s';
  const src=readFileSync('docs/skimp/'+name+'.txt','ascii');
  assert.ok(src.endsWith('\n'));
  trial(name,src.slice(0,-1).split('\n'));
 }
}else{
 for(const [label,statement,group] of [
  ['compact','X=X+1',12],['lines','X=X+1',1],['spaces',' X = X + 1',1],
  ['expression','X=X+I*I+I',1],['conditional','%IF I>0 %THEN X=X+I',1]]){
  const src=['%BEGIN','%INTEGER I,X','I=1','X=0'];
  for(let j=0;j<269;j+=group)src.push(Array(Math.min(group,269-j)).fill(statement).join(';'));
  src.push('WRITE(X,1)','%ENDOFPROGRAM');
  assert.equal(src.join(';').split(';').length,275);
  trial(label,src,label==='expression'?538:269);
 }
 trial('Stephens',readFileSync('archive/boot55/primes.imp','ascii').trimEnd().split('\n'),null);
}
