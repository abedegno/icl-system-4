import {trial,replay,timed} from './admission.js';
import {scripts} from './scripts.js';
import {native} from './native.js';
onmessage=({data})=>{
  try{
    const send=(stage,r,outputs=[])=>postMessage({stage,r,outputs});
    const n=parseInt(data);
    if(data.endsWith('c')){
      const r=native(n,x=>send('Compile',x));
      send('Execute',r.run,r.results);
    }else if(n===136){
      for(const [i,wave] of scripts().entries()){
        const r=replay(wave);
        send('Group '+(i+1),r,r.outputs);
      }
    }else{
      const r=trial(Array.from({length:n},(_,i)=>String.fromCharCode(33+i)),timed);
      send('Terminals',r,r.outputs);
    }
    postMessage({done:true});
  }catch(e){postMessage({error:e.message})}
};
