// Run with a local copy of pssbuild_suppss.txt and the Edinburgh RX02 directory.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {verifyDisks,readRX02,catalogue} from '../../deimos-perm.mjs';
const [path,dir]=process.argv.slice(2);
const bytes=readFileSync(path);
assert.equal(createHash('sha256').update(bytes).digest('hex'),'138b02c703df5ea42c59db2fe59e30f90ee5a94fbaa3d246890e8961ca595c24');
const lines=bytes.toString('ascii').split('\n');
console.log(lines[0]);
const names=lines.slice(3,lines.indexOf('END')).map(l=>l.split(' ')[0]);
assert.equal(names.length,9);
verifyDisks(dir);
const files=new Set();
for(const d of 'abcd'){
 const found=[...catalogue(readRX02(dir,d)).values()].map(f=>f.name.trim()).filter(n=>names.includes(n));
 console.log(d,found.join(' ')||'none');
 for(const n of found)files.add(n);
}
assert.deepEqual([...files].sort(),['DVDUPY','MOTH6Y','PERM2Y']);
console.log('No exact name match:',names.filter(n=>!files.has(n)).join(' '));
