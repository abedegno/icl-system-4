import {readFileSync,existsSync} from 'node:fs';
import assert from 'node:assert/strict';
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8');
const register=read('REGISTER.md');
const rows=[...register.matchAll(/^\| ([A-Z]\d\d) \| (Run|Review|Blocked) \| (.*) \|$/gm)];
const expected=Object.entries({P:15,S:15,D:10,M:15,I:10,B:15,F:8,A:7,W:5})
 .flatMap(([prefix,n])=>Array.from({length:n},(_,i)=>prefix+String(i+1).padStart(2,'0')));
assert.deepEqual(rows.map(r=>r[1]),expected);
for(const row of rows){
 const matches=[...row[3].matchAll(/\]\(([^)#]+)/g)];
 assert.ok(matches.length,row[1]);
 for(const [,path] of matches)assert.ok(existsSync(new URL(path,import.meta.url)),path);
}
for(const state of ['Run','Review','Blocked'])console.log(state,rows.filter(r=>r[2]===state).length);
