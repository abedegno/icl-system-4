// Modern browser durability boundary. Keep all reels with their disc revision.
// No CPU, core, drum, private work pages or live connections survive IPL.
export async function openPack(){
 const db=await new Promise((resolve,reject)=>{
  const r=indexedDB.open('icl-781a-55-1',1);
  r.onupgradeneeded=()=>r.result.createObjectStore('media');
  r.onsuccess=()=>resolve(r.result);
  r.onerror=()=>reject(r.error);
 });
 let revision=0;
 function access(pack){
  return new Promise((resolve,reject)=>{
   const tx=db.transaction('media',pack?'readwrite':'readonly');
   const store=tx.objectStore('media'),r=store.get('revision');
   let value;
   r.onsuccess=()=>{
    value=r.result??0;
    if(!pack){
     const saved=store.get('pack');
     saved.onsuccess=()=>{revision=value;value=saved.result};
     return;
    }
    if(value!==revision)return tx.abort();
    store.put(pack,'pack');
    store.put(revision+1,'revision');
   };
   tx.onabort=()=>reject(tx.error??Error('Disc changed in another tab. Reload to remount.'));
   tx.oncomplete=()=>{if(pack)revision++;resolve(value)};
  });
 }
 return {load:()=>access(),save:access,get revision(){return revision}};
}
