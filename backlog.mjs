// The Markdown table is the only task store. No credentials or network required.
import {readFileSync,existsSync} from 'node:fs';
import {strict as assert} from 'node:assert';
const file=new URL('BACKLOG.md',import.meta.url);
const md=readFileSync(file,'utf8');
const tasks=new Map();
for(const line of md.split('\n')){
  if(!line.startsWith('|')||line.startsWith('| ID |')||line.startsWith('|---'))continue;
  const fields=line.split('|').map(s=>s.trim());
  assert.equal(fields.length,6,line);
  const [,id,state,needs,work]=fields;
  assert.match(id,/^[A-Z]+\d+$/);
  assert(!tasks.has(id),'Duplicate '+id);
  assert(['todo','active','blocked','done'].includes(state),line);
  assert(work.length>0,line);
  if(state==='done')assert(work.includes(']('),'Missing evidence for '+id);
  tasks.set(id,{id,state,deps:needs==='-'?[]:needs.split(',').map(x=>x.trim()),work});
}
assert(tasks.size,'Empty queue');
const visited=new Set(),pending=new Set();
function check(id){
  if(visited.has(id))return;
  assert(tasks.has(id),'Unknown dependency '+id);
  assert(!pending.has(id),'Dependency cycle through '+id);
  pending.add(id);
  const {deps,state}=tasks.get(id);
  for(const dep of deps){
    check(dep);
    if(state==='active'||state==='done')assert.equal(tasks.get(dep).state,'done',id+' needs '+dep);
  }
  pending.delete(id);
  visited.add(id);
}
for(const id of tasks.keys())check(id);
for(const [,path] of md.matchAll(/\]\(([^)#]+)(?:#[^)]*)?\)/g)){
  if(!path.startsWith('https://'))assert(existsSync(new URL(path,file)),'Missing reference '+path);
}
const all=[...tasks.values()];
const active=all.filter(t=>t.state==='active');
const ready=all.filter(t=>t.state==='todo'&&t.deps.every(id=>tasks.get(id).state==='done'));
const blocked=all.filter(t=>t.state==='blocked');
const done=all.filter(t=>t.state==='done');
console.log(all.length,'items ·',done.length,'done ·',active.length,'active ·',ready.length,'ready ·',blocked.length,'blocked ·',
  all.length-done.length-active.length-ready.length-blocked.length,'waiting on dependencies');
for(const t of [...active,...ready,...blocked])console.log(t.id,t.state==='todo'?'ready':t.state,t.work);
