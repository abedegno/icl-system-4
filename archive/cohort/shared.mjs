// Isolate compiler sharing from the six-account Director. Each processor
// reads its own text from a station before branching to unmodified IMP.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {assemble} from '../../docs/usercode.js';
import {compiler,application} from '../../docs/781a/system.js';
import {Admission,timed} from '../../docs/781a/admission.js';
import deck from '../../docs/781a/deck.js';
import {compileArchive} from '../../docs/imp-self.js';
const gate=assemble(readFileSync('archive/cohort/start.uc','ascii')).bytes;
assert.ok(gate.length<=3800);
let source=deck.p.replace(/%integerfn common[^]*?%end/,`%integerfn common(%integer proc,n)
 %result=n-551 %if 552<=n<=578
 %result=0
%end`).replace('   integer(slot+8)=f',`   install(integer(pointer(proc)),n,f>>12)
   integer(pointer(proc)+256)=slot %if slot>lastslot(proc)
   integer(slot+8)=f`);
// Completed compilers have deposited their objects. Relinquish their drum
// sites in the guest before admitting more work, even in the same event.
source=source.replace('  reduce(proc,-1) %if integer(proc+96)=2 %or integer(proc+124)#0',
 `  %if integer(proc+96)=2 %start
   reduce(proc,-1)
   retire(proc)
  %finish`);
const program=compileArchive(Buffer.from(source.toUpperCase()));
const name=id=>'GUEST'+String(id).padStart(2,'0')+'\nDEMO\n';
function task(i){
 const t=compiler('%begin\n%endofprogram\n');
 const v=new DataView(t.memory.buffer);
 t.memory.set(gate.slice(3600),3600);
 t.memory.set(Buffer.from(name(i)),3840);
 v.setUint32(3880,3000000);v.setUint16(3884,4096);
 new DataView(t.pages.get(32).buffer).setUint32(136,3600);
 return t;
}
class Shared extends Admission{
 transfer(req,perform){
  // A second page-in can see the frame immediately. Complete the common
  // transfer before allowing P2 to post another reference.
  const n=this.get(req.slot);
  if(n>=552&&n<=578)this.drums.drain();
  super.transfer(req,perform);
  if(n>=552&&n<=578)this.drums.drain();
 }
 maxReferences=0;unique=new Set();stations=new Set();maxCopies=0;
 audit(){
  this.owners();
  const p=this.get(41060);
  const active=new Set();
  let copies=0;
  for(let i=1;i<=this.jobs.length;i++){
   for(const {page,frame} of this.pages(i)){
    if(!frame)continue;
    if(p===this.proc(i)&&page!==32){
     const t=this.get(60000+4*(i-1));
     const row=this.get(t+4*(page>>4));
     assert.equal(this.get(row+4*(page&15)),0x80000000|((page&15)<<12)|(frame>>12));
     this.checked++;
    }
    if(page>=552&&page<=578){
     assert.equal(frame,this.get(44032+4*(page-551)));
     this.unique.add(page);
     this.maxReferences=Math.max(this.maxReferences,this.get(44200+4*(page-551)));
     if(page===552)copies++;
     if(p===this.proc(i)){
      assert.equal(this.cpu.store.storageKey(frame)>>>4,3);
      this.stations.add(i);
     }
    }else{
     assert.ok(!active.has(frame));active.add(frame);
    }
   }
  }
  this.maxCopies=Math.max(this.maxCopies,copies);
 }
 block(i,text){
  const p=this.proc(i),a=61000+(i-1)*80;
  assert.ok(text.length<=80);
  this.symbol(i,text.charCodeAt(0));
  this.cpu.memory.set(Buffer.from(text.slice(1)),a);
  this.set(p+104,a);this.set(p+108,a+text.length-1);
 }
}
const n=Number(process.argv[2]??6);
const tasks=Array.from({length:n},(_,i)=>task(i+1));
for(const t of tasks)for(let i=552;i<=578;i++)assert.deepEqual(t.pages.get(i),tasks[0].pages.get(i));
const m=new Shared(tasks,{...timed,program});
const broadcast=fn=>{tasks.forEach((_,i)=>fn(i+1));m.cycle()};
broadcast(i=>m.wake(i));
broadcast(i=>m.block(i,name(i)));
for(let i=1;i<=n;i++)assert.equal(m.get(m.proc(i)+96),1);
console.error('All waiting for source',n);
broadcast(i=>m.block(i,'%BEGIN\nWRITE('+i+',1)\n%ENDOFPROGRAM\n\x04'));
const objects=tasks.map((t,i)=>{
 assert.equal(m.get(m.proc(i+1)+96),0);
 assert.equal(t.memory[3900],2);
 return t.finish(m.meters[i].instructions);
});
const run=new Admission(objects.map(o=>application(o)),timed);
const answers=run.run().map(Number);
assert.deepEqual(answers,objects.map((_,i)=>i+1));
assert.equal(m.stations.size,n);assert.ok(m.maxCopies>1);
assert.equal(m.get(41004),0);assert.equal(m.get(40996),0);
for(let i=1;i<=27;i++)assert.equal(m.get(44200+4*i),0);
console.log(JSON.stringify({compile:m.report(),execute:run.report(),answers,sharedPages:m.unique.size,peak:m.maxReferences,firstPageUsers:m.maxCopies}));
