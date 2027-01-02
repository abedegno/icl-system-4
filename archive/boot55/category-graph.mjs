// Report 4 Figure 4, 5 March 1974. Nonzero destinations only.
// Magnitudes of several entries are difficult to read in the scan.
import {categories} from '../mps74/table.mjs';
import {transitions} from './report7.mjs';
import assert from 'node:assert/strict';
const observed=[
 [1,8,11,17], [2,3],[2,3,4],[3,4],
 [5,6,8,11],[5,7,10],[7,10],[5,6,8,9,11],
 [7,8,10,11,13],[5,7,8,10,11,13],[8,9,11,12,14],[8,10,11,12,13,16],
 [8,10,11,13,16],[8,11,12,14,15,17],[11,13,14,15,16,19],[11,13,14,16,19],
 [8,11,14,15,17,18,20],[11,14,16,17,18,19,20],[11,14,16,17,19,20],[8,11,14,15,17,18,20]
];
const table=categories.map(row=>[...new Set(row.slice(6,10).filter(Boolean))]);
function reachable(graph,start){
 const seen=new Set([start]);
 for(const i of seen)for(const j of graph[i-1])seen.add(j);
 return [...seen].sort((a,b)=>a-b);
}
const executive=[2,3,4];
const user=categories.map(([i])=>i).filter(i=>!executive.includes(i));
for(const graph of [table,observed]){
 assert.equal(graph.length,20);
 assert.deepEqual(reachable(graph,1),user);
 assert.deepEqual(reachable(graph,2),executive);
}
function difference(a,b){
 return a.flatMap((row,i)=>row.filter(j=>!b[i].includes(j)).map(j=>[i+1,j]));
}
console.log(JSON.stringify({user,executive,report7ExecutiveShare:executive.reduce((s,i)=>s+transitions[i-1],0),
 observedOnly:difference(observed,table),tableOnly:difference(table,observed)}));
