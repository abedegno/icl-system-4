import {Installation} from './installation.js?v=7bdee5e69075';

// Browser storage contains two opaque disc extents. Only guest IMP interprets
// descriptors, file types and linkage records. Commit the pair atomically.
let machine,db,revision;
function open(){
  return new Promise((resolve,reject)=>{
    const r=indexedDB.open('icl-781a-director-v1',1);
    r.onupgradeneeded=()=>r.result.createObjectStore('disc');
    r.onerror=()=>reject(r.error);
    r.onsuccess=()=>resolve(r.result);
  });
}
function transaction(write){
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('disc',write?'readwrite':'readonly');
    const disc=tx.objectStore('disc');
    const r=disc.get(1);
    r.onsuccess=()=>{
      if(!write)return;
      if((r.result?.revision??0)!==revision){
        tx.abort();
        return;
      }
      disc.put({revision:revision+1,areas:[machine.files(1),machine.files(2)]},1);
    };
    tx.oncomplete=()=>resolve(r.result);
    tx.onabort=()=>reject(tx.error??Error('Disc changed in another tab. Reload before continuing.'));
  });
}
self.onmessage=async({data})=>{
  try{
    if(!machine){
      db=await open();
      const saved=await transaction(false);
      revision=saved?.revision??0;
      machine=new Installation(saved?.areas);
    }else{
      machine.lines(...data);
      await transaction(true);
      revision++;
    }
    const m=machine;
    const pair=[1,2].map(id=>{
      const reason=m.get(m.proc(id)+96);
      return {reason,text:m.output[id-1],...m.statistics(id)};
    });
    const shared=m.dispatches.filter(d=>d.domain===2&&d.references===2&&d.gla&&d.key===3);
    let proof;
    for(let i=1;i<shared.length;i++){
      const a=shared[i-1],b=shared[i];
      if(a.id!==b.id&&a.frame===b.frame&&a.gla!==b.gla){
        proof=[a,b].sort((x,y)=>x.id-y.id);
        break;
      }
    }
    self.postMessage({pair,proof,revision,trace:m.dispatches.slice(-60).map(d=>d.id)});
  }catch(e){self.postMessage({stop:e.message});}
};
