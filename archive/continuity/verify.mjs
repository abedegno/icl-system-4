import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {execFileSync,spawnSync} from 'node:child_process';
const dir='archive/continuity/';
const read=p=>readFileSync(dir+p,'utf8');
const rows=[...read('BACKLOG.md').matchAll(/^\| ([A-Z]\d\d) \| (done|blocked) \| [^|]+ \| [^|]+ \|$/gm)];
assert.deepEqual(rows.map(r=>r[1]),[...'AFTHDSCPMB'].flatMap(c=>Array.from({length:10},(_,i)=>c+String(i+1).padStart(2,'0'))));
const blocked=rows.filter(r=>r[2]==='blocked').map(r=>r[1]);
for(const f of ['README.md','BACKLOG.md']){
 for(const [,path] of read(f).matchAll(/\]\(([^)#]+)(?:#[^)]*)?\)/g))
  if(!path.startsWith('https://'))assert.ok(existsSync(dir+path),path);
}
console.log(rows.length,'items,',rows.length-blocked.length,'done, blocked',blocked.join(' '));
const run=(...args)=>execFileSync(process.execPath,args,{encoding:'utf8'});
for(const [name,ext] of [['controller','txt'],['cards','txt'],['media','json']]){
 assert.equal(run(dir+name+'.mjs'),read('results/'+name+'.'+ext));
 console.log(name,'matched');
}
execFileSync(process.execPath,['--test',dir+'disc-tests.mjs'],{stdio:'inherit'});
if(process.argv.includes('--archive')){
 assert.equal(run(dir+'parser.mjs'),read('results/parser.txt'));
 const result=spawnSync(process.execPath,[dir+'jalg.mjs','--corpus'],{encoding:'utf8'});
 assert.equal(result.status,0,result.stderr);
 assert.equal(result.stdout,read('results/jalg.txt'));
 assert.equal(result.stderr,read('results/corpus.tsv'));
 console.log('ALGOL parser, compiler and 33 benchmark diagnostics matched');
}
