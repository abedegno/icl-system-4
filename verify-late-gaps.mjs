import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {coverageGaps} from './lput-coverage.mjs';
// In optimised builds IMP918S line 2141 passes COMPILER (=1) as the
// source address for a switch table. Line 1702 replaces each defined
// halfword. Track the last writer independently of the two guest images.
const source=readFileSync('docs/imp918s.txt');
const last=new Uint8Array(7184);
export const gaps=coverageGaps(source,102080,last.length,600000000,
  (at,len,from)=>last.fill(from===1?1:2,at,at+len));
assert.equal(gaps.length,77);
export const switchBytes=Array.from(last.keys()).filter(i=>last[i]===1).map(i=>102096+i);
// SW(30), SW(4..6), S(13) have no label definitions in their blocks.
assert.deepEqual(switchBytes,[104454,104455,104792,104793,104794,104795,104796,104797,105210,105211]);
console.log('Ten bytes retain switch initialisation, distinct from the 77 unwritten bytes');
