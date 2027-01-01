// Read-only check of the published control and saved evidence. --replay
// builds the three local variants and compares fresh observations as well.
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const dir='archive/fidelity/';
const read=p=>readFileSync(dir+p,'utf8');
const data=read('BACKLOG.md');
const rows=[...data.matchAll(/^\| ([A-Z]\d\d) \| (done|blocked) \| /gm)];
const sizes={S:12,R:12,H:10,D:10,B:12,C:10,A:10,G:8,V:8};
assert.deepEqual(rows.map(r=>r[1]),Object.entries(sizes).flatMap(([k,n])=>Array.from({length:n},(_,i)=>k+String(i+1).padStart(2,'0'))));
const blocked=rows.filter(r=>r[2]==='blocked').map(r=>r[1]);
assert.deepEqual([...data.matchAll(/^\* \*\*([A-Z]\d\d)\*\* .{30,}$/gm)].map(r=>r[1]),blocked);
for(const file of ['BACKLOG.md','README.md','EVIDENCE.md','FOLLOWUP.md']){
 for(const [,target] of read(file).matchAll(/\]\(([^)#]+)(?:#[^)]*)?\)/g)){
  if(!target.startsWith('https://'))assert.ok(existsSync(dir+target),file+' missing '+target);
 }
}
console.log(rows.length,'items,',rows.length-blocked.length,'done, blocked:',blocked.join(' '));
const sha=b=>createHash('sha256').update(b).digest('hex');
const hashes=JSON.parse(readFileSync('archive/781a/day/results/load.jsonl','utf8').split('\n')[0]);
assert.equal(sha(readFileSync('docs/781a/day.bin')),hashes.image);
for(let i=1;i<=6;i++){
 const source=['%BEGIN','%INTEGER X','X=0',...Array(8).fill('X=X+1'),'WRITE(X+'+i+',1)','%ENDOFPROGRAM',''].join('\n');
 assert.equal(sha(source),hashes.sources[i-1]);
}
const tsv=name=>read(name+'.tsv').trimEnd().split('\n').slice(1).map(row=>row.split('\t'));
const manifest=readFileSync('arch475-payloads.tsv','utf8').trimEnd().split('\n').slice(1).map(row=>row.split('\t'));
assert.deepEqual(tsv('members').map(r=>r.slice(0,3)),manifest.map(r=>r.slice(0,3)));
assert.equal(tsv('symbols').filter(r=>r[1]==='-').length,136);
const run=(...args)=>execFileSync(process.execPath,args,{encoding:'utf8'});
console.log(run('--test',dir+'checks.mjs').trim());
assert.equal(run(dir+'locations.mjs',dir+'results/timing.jsonl'),read('results/locations.tsv'));
if(process.argv.includes('--replay')){
 const audit=JSON.parse(run(dir+'profile.mjs','--transfers','short'));
 assert.deepEqual(audit.transfers,JSON.parse(read('results/transfers.json')));
 const observed=[],windows=[];
 for(const [flag,work] of [['',['short','loop','long','resident']],['--bounded',['short','loop']],['--site',['short']],['--chain',[]]]){
  if(flag)console.log(run('archive/781a/cold/build.mjs',flag));
  if(flag==='--chain'){
   assert.equal(run(dir+'rebuild.mjs'),read('results/chain.txt'));
   continue;
  }
  for(const name of work){
   console.log('Profiling',flag||'control',name);
   for(const line of run(dir+'profile.mjs',...[flag,'--windows',name].filter(Boolean)).trim().split('\n')){
    const {windows:stats,...r}=JSON.parse(line);
    observed.push(r);
    if(!flag&&['short','resident'].includes(name)){
     const {workload,mode,model,drum}=r;
     windows.push({workload,mode,model,drum,windows:stats});
    }
   }
  }
 }
 assert.deepEqual(windows,read('results/windows.jsonl').trim().split('\n').map(line=>JSON.parse(line)));
 assert.deepEqual(observed,read('results/timing.jsonl').trim().split('\n').map(line=>JSON.parse(line)));
}
console.log('Fidelity checks passed');
