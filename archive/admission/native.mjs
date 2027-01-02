import {native} from '../../docs/781a/native.js';
import assert from 'node:assert/strict';
const n=Number(process.argv[2]??5);
const r=native(n);
assert.deepEqual(r.results,Array.from({length:n},(_,i)=>50001+i));
assert.equal(r.compile.peak,Math.min(n,4));
assert.equal(r.compile.waiting,Math.max(n-4,0));
console.log(JSON.stringify(r,null,2));
