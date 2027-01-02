import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const sim=process.env.PDP11||'build/toal78/layout/simh-master/BIN/pdp11';
const oct=x=>x.toString(8),labels={},code=[];
let pc=0o1000;
for(const row of readFileSync('archive/scale/script.s','ascii').split('\n')){
 let text=row.split(';')[0].trim();
 if(!text)continue;
 if(text.includes(':')){
  const [label,s]=text.split(':');labels[label]=oct(pc);text=s.trim();
 }
 code.push('d '+oct(pc)+' '+text);
 pc+=2+2*(text.split('#').length-1)+2*Number(text.includes('-1('));
}
export function gate(records){
 assert.ok(records.length<=32);
 const input=records.map(([a,b,s])=>a+'\0'+s+'\0').join('');
 const reply=records.map(([a,b])=>b+'\0').join('');
 assert.ok(input.length<2048&&reply.length<2048);
 const load=(start,bytes)=>Array.from(bytes,(c,i)=>'d -b '+oct(start+i)+' '+oct(c.charCodeAt(0)));
 const length=records.reduce((n,[a,b,s])=>n+s.length+2,0);
 const commands=['set cpu 11/45','set cpu 56k','show cpu',...code.map(s=>s.replace(/@([a-z]+)/g,(_,id)=>labels[id])),
  'd 760 '+oct(records.length),'d 762 0',...load(0o2000,input),...load(0o6000,reply),
  'g 1000','e 762',...Array.from({length},(_,i)=>'e -b '+oct(0o12000+i)),'quit',''];
 const r=spawnSync(sim,['-q'],{input:commands.join('\n'),encoding:'utf8',timeout:30000});
 if(r.error)throw r.error;
 assert.equal(r.status,0);assert.match(r.stdout,/11\/45/);assert.match(r.stdout,/56KB/i);assert.match(r.stdout,/HALT instruction/);
 const out=[...r.stdout.matchAll(/^([0-7]+):\s+([0-7]+)$/gm)].map(a=>parseInt(a[2],8));
 assert.equal(out.length,length+1,r.stdout.slice(0,240));
 if(out.shift()!==0)throw Error('PDP-11 rejected prompt');
 return records.map(()=>{
  const n=out.shift();
  const line=String.fromCharCode(...out.splice(0,n));
  assert.equal(out.shift(),0);
  return line;
 });
}
