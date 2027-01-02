// Test necessary conditions on explanations for the movement print.
import {readFileSync} from 'node:fs';
import {categories} from '../mps74/table.mjs';
import assert from 'node:assert/strict';
const graph=JSON.parse(readFileSync(new URL('results/categories/graph.json',import.meta.url)));
const pairs=a=>a.map(([i,j])=>i*100+j);
const absent=new Set(pairs(graph.tableOnly));
const printed=categories.map(r=>r.slice(6,10));
const actual=printed.map((row,i)=>new Set(row.filter(j=>j&&!absent.has((i+1)*100+j))));
for(const [i,j] of graph.observedOnly)actual[i-1].add(j);
const wide=actual.flatMap((s,i)=>s.size>4?[[i+1,s.size]]:[]);
const excess=wide.reduce((sum,[,width])=>sum+width-4,0);
// Shortest nonempty paths. A repeated source is a real transition too.
function distance(i,j){
 let layer=new Set([i]);
 for(let n=1;n<=20;n++){
  layer=new Set([...layer].flatMap(k=>printed[k-1]).filter(Boolean));
  if(layer.has(j))return n;
 }
 return null;
}
const paths={};
for(const [i,j] of graph.observedOnly){
 const d=distance(i,j);
 assert.notEqual(d,1);
 (paths[d??'impossible']??=[]).push([i,j]);
}
// Adams Table 1.1 (802), only changes to the NCY columns.
const later=printed.map(row=>row.slice());
for(const [i,to] of [[2,2],[5,5],[6,6],[7,8]])later[i-1][2]=to;
const covered=graph.observedOnly.filter(([i,j])=>later[i-1].includes(j));
assert.deepEqual(paths.impossible,[[1,1]]);
assert.equal(graph.observedOnly.length,31);
console.log(JSON.stringify({wide,excess,paths,covered}));
