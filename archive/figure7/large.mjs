import {exercise} from './trial.mjs';
import assert from 'node:assert/strict';
for(const n of [500,1000,2500]){
 const row=exercise(n,Math.floor(500000/(n-7)),'large');
 console.log(JSON.stringify(row));
 assert.ok(row.run);
}
