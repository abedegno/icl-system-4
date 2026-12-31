import {Stations} from './stations.js?v=3e7ba15e8257';
let pair;
self.onmessage=({data})=>{
  try{
    switch(data.op){
      case 'boot': pair=new Stations(data.sources);break;
      case 'send': pair.send(data.lines);break;
      case 'compile': pair.reload(data.id,data.source);break;
      case 'idle': pair.machine.idle(120);break;
      default: throw Error('Unknown station request');
    }
    self.postMessage(pair.snapshot());
  }catch(e){ self.postMessage({stop:e.message}); }
};
