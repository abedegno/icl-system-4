// Relocate the recovered compiler's source map against the actual P2 IPL.
import {readFileSync} from 'node:fs';
import {compileArchive} from '../../docs/imp-self.js';
import {decks} from '../781a/day/profile.mjs';
import {Cold,format} from '../../docs/781a/cold.js';
import {placeIMP} from '../../docs/resident.js';
import assert from 'node:assert/strict';
const {p2}=decks(path=>readFileSync(new URL('../781a/cold/'+path,import.meta.url),'ascii'));
const code=compileArchive(Buffer.from(p2.toUpperCase()));
const actual=new Cold(format(readFileSync('docs/781a/day.bin'))).cpu.memory;
const copy=new Uint8Array(1<<20);
placeIMP(copy,code,4096,28672,32768,36864,24576);
assert.deepEqual(copy.slice(4096,4096+code.sizes[0]),actual.slice(4096,4096+code.sizes[0]));
const sorted=Array.from(code.addresses).sort(([a],[b])=>b-a);
assert.ok(sorted.length);
const lines=p2.split('\n');
const data=JSON.parse(readFileSync(process.argv[2],'utf8').split('\n')[0]);
for(const [address,ns] of data.hot){
 const [offset,line]=sorted.find(([n])=>n<=address-4096);
 console.log([address,ns,4096+offset,line,lines[line-1].trim()].join('\t'));
}
