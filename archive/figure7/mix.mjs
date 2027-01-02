// A two-terminal sensitivity trial. The paper supplies marginal
// distributions only. All pairings, loops, text and ordering are local.
import {Session,media} from './pool.mjs';
import {program,meter} from './trial.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {format} from '../../docs/781a/cold.js';
const fixed=process.argv.includes('--fixed');
const machine=fixed?format(readFileSync('build/781a/figure7.bin')):media();
const m=new Session(machine,()=>Date.UTC(1974,3,22,15));
m.operator('AUTO');m.lines('GUEST1','GUEST4');m.lines('DEMO','DEMO');
const paging=m.cpu.paging,translate=paging.translate.bind(paging);
const conversions={loads:0,turns:0,hits:0};
const start=[paging.hits,paging.misses];
paging.translate=at=>{
 const before=paging.misses;
 try{
  const result=translate(at);
  if(before===paging.misses)conversions.hits++;else conversions.loads++;
  return result;
 }catch(e){
  if(e.constructor.name==='PageTurn')conversions.turns++;
  throw e;
 }
};
const measured=meter(m,process.argv.includes('--advance'));
const counts=[0,0,0,0],times=[0,0,0,0];
let total=0,wait=0,steps=0;
const cpu=[0,0,0,0,0];
function issue(type,a,b=null){
 const r=measured(()=>m.lines(a,b));
 counts[type]+=Number(a!==null)+Number(b!==null);
 times[type]+=r.times[1];
 cpu.forEach((x,i)=>cpu[i]+=r.times[i]);
 total+=r.total;wait+=r.wait;steps+=r.steps;
 return r.output;
}
function edit(a,b,name){
 const lines=x=>x?['EDIT('+name+')',...x,'.']:[];
 const x=lines(a),y=lines(b);
 for(let i=0;i<Math.max(x.length,y.length);i++){
  const [p,q]=issue(0,x[i]??null,y[i]??null);
  for(const [list,out] of [[x,p],[y,q]])if(i===list.length-1)assert.match(out,/SAVED/);
 }
 counts[0]-=(a?.length??0)+(b?.length??0)+Number(!!a)+Number(!!b);
}
const text=Array.from({length:11},(_,i)=>'ABCD EFGH IJK'.slice(0,i<8?13:12));
assert.equal(text.join('').length,140);
for(let i=0;i<3;i++)edit(text,i===2?null:text,'D');
const pairs=process.argv.includes("--tail")?[[[50,1],[100,2]],[[125,3],[175,7]],[[925,38]]]:[[[50,1],[75,1]],[[130,2],[180,5]],[[600,30]]];
for(const [a,b] of pairs){
 function deck([size,seconds]){
  const cycles=Math.floor(278000*seconds/(size-7));
  return {src:program(size,cycles),out:' '+(size-7)*cycles+'\nCOMMAND:'};
 }
 const first=deck(a),second=b&&deck(b);
 edit(first.src,second?.src,'S');
 const r=issue(1,'IMP(S,O)',b?'IMP(S,O)':null);
 for(const s of r.slice(0,b?2:1))assert.match(s,/SAVED/);
 const run=(both)=>{
  const result=issue(2,'RUN(O)',both?'RUN(O)':null);
  assert.equal(result[0],first.out);
  if(both)assert.equal(result[1],second.out);
 };
 run(!!b);
 if(b)run(a[0]===50);
 for(let i=0;i<5;i++)issue(3,'FLIST',i===4?null:'FLIST');
 console.error(counts,steps);
}
assert.deepEqual(counts,[10,5,8,27]);
assert.equal(cpu.reduce((x,y)=>x+y)+wait,total);
assert.equal(times.reduce((x,y)=>x+y),cpu[1]);
assert.equal(paging.misses-start[1],conversions.loads+conversions.turns);
assert.equal(paging.hits-start[0],conversions.hits);
console.log(JSON.stringify({fixed,conversions,pairs,counts,times,cpu,total,wait,steps,share:100*cpu[1]/total},null,2));
