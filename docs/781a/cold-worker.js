import {Cold,format} from './cold.js?v=reel1';

// Separate from every previous trial, including the two-index 781A console.
let machine,db,revision=0;
const recovery=new URL(location.href).searchParams.get('recover');
const namespace=recovery?'icl-781a-restored-'+recovery:
  location.search.includes('fresh')?'icl-781a-generation-1':'icl-781a-ipl-1';
function open(){
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open(namespace,1);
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
    if(data?.notice){
      try{
        machine.message(data.notice);
        self.postMessage({notice:'Queued for GUEST1'});
      }catch(e){self.postMessage({notice:e.message});}
      return;
    }
    let boot,reply,reel;
    if(!machine){
      db??=await open();
      const saved=await mount();
      let media=saved?.media;
      if(!media&&recovery){
        if(!data?.tape)return self.postMessage({blank:true});
        const {recover}=await import('./recovery.js');
        let reel=data.boot;
        if(!reel){
          const response=await fetch('./recovery.tap?v=reel1');
          if(!response.ok)throw Error('Boot reel unavailable');
          reel=new Uint8Array(await response.arrayBuffer());
        }
        const restored=recover(reel,data.tape);
        media=restored.media;
        reply='MAGIPLS · '+restored.count+' pages restored';
      }
      if(!media){
        const response=await fetch('./system.bin?v=reel1');
        if(!response.ok)throw Error('System pack unavailable');
        media=format(new Uint8Array(await response.arrayBuffer()));
      }
      revision=saved?.revision??0;
      machine=new Cold(media);
      boot={existing:!!saved,loads:machine.loads,steps:machine.cpu.steps};
    }else if(data.operator){
      if(data.operator==='RESCUE'){
        const {rescueReel}=await import('./recovery.js');
        reel=rescueReel(machine.media);
        reply='BOOT REEL READY';
      }else if(data.operator==='DUMP'){
        const {checkpoint}=await import('./recovery.js');
        try{
          reel=checkpoint(machine);
          reply='DUMP COMPLETE';
        }catch(e){reply=e.message;}
      }else reply=machine.operator(data.operator);
      if(machine.get(55204)===2){
        const d=machine.media;
        [d.rdu,d.spare]=[d.spare,d.rdu];
      }
    }else{
      machine.input(data);
      for(const progress of machine.slices(500000)){
        self.postMessage({progress,messages:machine.get(55220)});
        await new Promise(resolve=>setTimeout(resolve,0));
      }
    }
    await mount(true);
    revision++;
    const m=machine,modern=m.media.files.has(91000);
    const closed=m.get(55204),phase=m.get(55200);
    const pack=m.get(1800)?'B':'A';
    const pair=[0,1].map(i=>{
      const b=53248+512*i;
      const user=modern&&m.get(b+272)?m.get(b+272)-1:i;
      const p=65536+2176*user;
      return {text:m.output[i],reason:1,attached:!!m.get(b+272),password:!!m.get(b+276),
        category:m.get(p+4),faults:m.get(p+84),dispatches:m.get(p+80),ticks:m.get(p+76)};
    });
    const held=m.trace.filter(x=>x.refs===2&&x.base&&x.gla&&x.domain===0);
    const a=held.find(x=>x.id===1);
    const b=a&&held.find(x=>x.id===2&&x.base===a.base&&x.gla!==a.gla);
    self.postMessage({pair,reel,rescue:data?.operator==='RESCUE',tapeOps:m.media.files.has(91256),revision,boot,modern,bootstrap:m.media.files.has(92000),reply,closed,pack,phase,
      detached:m.get(65536+96)===17||m.get(67712+96)===17,
      total:m.get(65536+76)+m.get(67712+76),frames:b?[a.base,a.gla,b.gla]:null,
      trace:m.trace.slice(-60).map(x=>x.id===3?'D':x.id)});
  }catch(e){self.postMessage({stop:e.message});}
};
