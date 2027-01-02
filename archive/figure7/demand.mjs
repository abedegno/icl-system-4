import {exercise} from './trial.mjs';
import {histograms} from './figure.mjs';
import assert from 'node:assert/strict';
// Experimental loop counts. They are independent of the hardware clock.
for(const {through,count} of histograms.at(-1).bins){
 const row=exercise(100,3000*through,'guest');
 assert.ok(row.run);
 console.log(JSON.stringify({through,count,...row}));
}
