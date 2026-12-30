import {sources} from './sources.mjs';
import assert from 'node:assert/strict';

const f=sources('build/fep78/archweb/ecslib/emas-2900',process.argv.includes('--fetch'));
const parts=f.arthur.split('@@@@@@@@@@@@@@@\n').filter(Boolean);
assert.equal(parts.length,8);
assert.deepEqual(parts[0].split('\n')[1].trim().split(','),
  ['PDP16S','NEWSIMS','PDPDUMPS','WOMBLES','SIMPS','REDUCES','GRAPH16S','ARTHPS']);
assert.equal(parts[1],f.newsims);
assert.match(parts[1],/SAM : VERSION 3.8/);
assert.match(parts[3],/WOMBLE : VERSION 2.0/);
assert.equal(parts[3].length,41098);
assert.equal(parts[3].split('\0').length,2);
assert.equal(parts[6].slice(1).replace("INFILE=S\nOUTFILE='' %UNLESS ->INFILE.('/').OUTFILE\n",''),f.graph16s);
console.log('Verified 13 extracts. ARTHUR includes NEWSIMS and a 41098-byte WOMBLES member.');
