// Verify each file chain and also scan free space for script fragments.
import {catalogue,decodeRX02} from '../../deimos-perm.mjs';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
function probe(data){
 const text=data.toString('latin1').replace(/[\x80-\xff]/g,c=>String.fromCharCode(c.charCodeAt(0)&127)).replaceAll('\r','');
 const matches=[];
 if(/(?:^|\n)[ \t]*&[ \t]*\n[^\n]*\n *-?\d+ *\n *EMAS *\n[^\n]*\n *-?\d+ *(?:\n|$)/i.test(text))matches.push('script');
 if(/(?:^|\n) *\d+ +\d+ +\d+ *\n.{6}\n *\d+ *\n *\d+ *\n *\d+ *(?:\n|$)/.test(text))matches.push('parameters');
 // READIT consumes four leading numbers and six fields after the name.
 if(/(?:^|\n) *(?:\d+[ \n]+){3}\d+[ \n][^\n]{6}(?:[ \n]+\d+){6}(?=\s|$)/.test(text))matches.push('SIVC');
 if(/(?:^|\n)(?:[A-Z][^\n]{0,79}\n[^\n]{0,79}\n *\d+\n){2}/i.test(text))matches.push('triples');
 matches.push(...new Set(text.toUpperCase().match(/Z16301|TKPAR\w?|F1SCRI|F1UTIL|F1PROC|BENCH1|SCPT2S|CS1BM|\bERTE|\bSCRIPT/g)));
 return matches;
}
assert.deepEqual(probe(Buffer.from('1 25 10\nEXAMPL\n0\n1\n10\n&\n0\n1\nEMAS\n0\n-2')),['script','parameters']);
assert.deepEqual(probe(Buffer.from('0 1 25 10\nEXAMPL 0 1 10 2 3 4\n')),['SIVC']);
assert.deepEqual(probe(Buffer.from('FLIST\ncheck\n1\nSPACE\ncheck\n2\n')),['triples']);
for(const letter of 'abcd'){
 const disk=decodeRX02(readFileSync('build/boot55/acceptance/rx'+letter),letter);
 const files=catalogue(disk), hits=[],free=Buffer.from(disk);
 for(const [key,{name,data,blocks}] of files){
  const found=probe(Buffer.concat([Buffer.from(name+'\n'),data]));
  if(found.length)hits.push({key,name,found});
  for(const block of blocks)free.fill(0,block*512,(block+1)*512);
 }
 console.log(JSON.stringify({letter,files:files.size,hits,outside:probe(free)}));
}
