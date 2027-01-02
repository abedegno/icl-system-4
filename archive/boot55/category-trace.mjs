// Read the transition matrix at successive dispatches. No simulated events.
import {Boot55} from '../../docs/781a/boot55.js';
import {format} from '../../docs/781a/cold.js';
import {categories} from '../mps74/table.mjs';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const user=65536,daemon=72576;
let demonsPreloads;
const trials=[['april',0],['demons',0],['withdrawal',0],
 ['withdrawal',500000],['withdrawal',1000000],['withdrawal',2000000]];
for(const [pack,cycles] of trials){
 const m=new Boot55(format(readFileSync('build/boot55/'+pack+'/system.bin')));
 const matrix=()=>Array.from({length:400},(_,i)=>m.get(58368+i*4));
 const records=[];
 let prev=matrix(),proc=0,cat=0;
 assert.equal(m.get(user+4),1);
 assert.equal(m.get(daemon+4),pack==='april'?14:2);
 function sample(next){
  const cur=matrix();
  cur.forEach((count,i)=>{
   if(count===prev[i])return;
   const from=1+Math.floor(i/20),to=1+i%20,reason=m.get(proc+44);
   assert.equal(count-prev[i],1);
   assert.equal(from,cat);
   assert.equal(categories[from-1][5+reason],to);
   assert.ok(proc===daemon||proc===user);
   if(pack!=='april')assert.equal(proc===daemon,from>=2&&from<=4);
   records.push([proc===daemon?'DEMONS':'USER01',from,to,reason]);
  });
  prev=cur;
  proc=next;
  cat=next?m.get(next+4):0;
 }
 const body=cycles?['%INTEGER I,S','S=0','%CYCLE I=1,1,'+cycles,'S=S+1','%REPEAT','WRITE(S,1)']:['WRITE(75,1)'];
 const commands=['USER01','DEMO','SPACE','EDIT(S)','%BEGIN',...body,'%ENDOFPROGRAM','.','IMP(S,O)','RUN(O)','SPACE','FLIST','LOGOUT','USER01','DEMO','SPACE','LOGOUT'];
 const output=[];
 for(const command of commands){
  let peak=0;
  m.observe=p=>{
   sample(p);
   if(p===user)peak=Math.max(peak,m.get(p+20));
  };
  const before=m.drums.counts.slice();
  const start=m.cost.virtual;
  const reply=m.lines(command)[0];
  sample(0);
  assert.ok(reply.length);
  if(command==='RUN(O)')assert.equal(reply,' '+(cycles||75)+'\nCOMMAND:');
  if(command==='LOGOUT')assert.equal(m.get(user+4),1);
  output.push({command,peak,virtualNs:m.cost.virtual-start,requests:m.drums.counts.map((v,i)=>v-before[i]),changes:records.splice(0)});
 }
 const compile=output.findIndex(r=>r.command==='IMP(S,O)');
 assert.deepEqual(output.at(-2).changes,[['USER01',14,14,4]]);
 if(cycles){
  const run=output[compile+1];
  const expected=cycles===500000?[[17,17,4]]:cycles===1000000?[[17,14,3],[14,14,4]]:
   [[17,14,3],[14,11,3],[11,8,3],[8,5,3],[5,6,2],[6,10,1],[10,8,4]];
  assert.deepEqual(run.changes,expected.map(row=>['USER01',...row]));
  assert.equal(run.virtualNs>=2e9,cycles>=1000000);
 }else{
  assert.deepEqual(output[compile].changes,[['USER01',14,17,1],['USER01',17,17,4]]);
  for(const r of output.slice(compile+1,compile+4))assert.deepEqual(r.changes,[['USER01',17,17,4]]);
  const preloads=output.find(r=>r.command==='FLIST').requests[1];
  if(pack==='demons')demonsPreloads=preloads;
  if(pack==='withdrawal')assert.ok(preloads<demonsPreloads);
 }
 console.log(JSON.stringify({pack,cycles,output}));
}
