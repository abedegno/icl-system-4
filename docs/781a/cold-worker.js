import {Cold,format} from './cold.js';

// Separate from every previous trial, including the two-index 781A console.
let machine,db,revision=0;
function open(){
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open('icl-781a-ipl-1',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('pack');
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error);
  });
}
function mount(write=false){
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('pack',write?'readwrite':'readonly');
    const store=tx.objectStore('pack'),read=store.get(1);
    read.onsuccess=()=>{
      if(!write)return;
      if((read.result?.revision??0)!==revision)return tx.abort();
      store.put({revision:revision+1,media:machine.media},1);
    };
    tx.onabort=()=>reject(tx.error??Error('Newer disc in another tab. Reload to remount.'));
    tx.oncomplete=()=>resolve(read.result);
  });
}
self.onmessage=async({data})=>{
  try{
    let boot;
    if(!machine){
      db=await open();
      const saved=await mount();
      let media=saved?.media;
      if(!media){
        const response=await fetch('./system.bin');
        if(!response.ok)throw Error('System pack unavailable');
        media=format(new Uint8Array(await response.arrayBuffer()));
      }
      revision=saved?.revision??0;
      machine=new Cold(media);
      boot={existing:!!saved,loads:machine.loads,steps:machine.cpu.steps};
    }else machine.lines(...data);
    await mount(true);
    revision++;
    const m=machine;
    const pair=[0,1].map(i=>{
      const b=53248+512*i,p=65536+2176*i;
      return {text:m.output[i],reason:1,attached:!!m.get(b+272),password:!!m.get(b+276),
        category:m.get(p+4),faults:m.get(p+84),dispatches:m.get(p+80),ticks:m.get(p+76)};
    });
    const held=m.trace.filter(x=>x.refs===2&&x.base&&x.gla&&x.domain===0);
    const a=held.find(x=>x.id===1);
    const b=a&&held.find(x=>x.id===2&&x.base===a.base&&x.gla!==a.gla);
    self.postMessage({pair,revision,boot,frames:b?[a.base,a.gla,b.gla]:null,
      trace:m.trace.slice(-60).map(x=>x.id===3?'D':x.id)});
  }catch(e){self.postMessage({stop:e.message});}
};
