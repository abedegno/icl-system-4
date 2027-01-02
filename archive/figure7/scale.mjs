import {exercise} from './trial.mjs';
for(const n of [50,100,200,250,300,500,1000,2500]){
 const r=exercise(n,Math.floor(500000/(n-7)),n>500?'flat':'guest');
 console.log(JSON.stringify(r));
}
