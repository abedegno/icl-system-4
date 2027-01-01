import {Cold,format} from './cold.js?v=online1';

// Separate from every previous trial, including the two-index 781A console.
import {startBackup,finishBackup} from './online.js';
import {tapeBytes} from '../tape.js';
let machine,db,revision=0,tapes=[],running=false,pending;

const recovery=new URL(location.href).searchParams.get('recover');
const namespace=recovery?'icl-781a-restored-'+recovery:
  location.search.includes('executives')?'icl-781a-executives-1':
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
      store.put({revision:revision+1,media:machine.media,tapes},1);
    };
    tx.onabort=()=>reject(tx.error??Error('Newer disc in another tab. Reload to remount.'));
    tx.oncomplete=()=>resolve(read.result);
  });
}
self.onmessage=async({data})=>{
  try{
    if(data?.interruptBackup){
      if(!running||pending||machine.get(55200)){
        self.postMessage({notice:'Backup not started. Select the operation again at the prompt.'});
        return;
      }
      startBackup(machine,data.interruptBackup==='WEEKLY',
        (machine.media.backupSerial??0)+1,null);
      pending=data.interruptBackup;
      self.postMessage({notice:pending+' queued for P2'});
      return;
    }
    if(data?.notice){
      try{
        machine.message(data.notice);
        self.postMessage({notice:'Queued for GUEST1'});
      }catch(e){self.postMessage({notice:e.message});}
      return;
    }
    let boot,reply,reel,report;
    if(!machine){
      db??=await open();
      const saved=await mount();
      let media=saved?.media;
      tapes=saved?.tapes??[];
      if(!media&&recovery){
        if(!data?.tape)return self.postMessage({blank:true});
        const {recover}=await import('./recovery.js');
        let reel=data.boot;
        if(!reel){
          const response=await fetch('./recovery.tap?v=online1');
          if(!response.ok)throw Error('Boot reel unavailable');
          reel=new Uint8Array(await response.arrayBuffer());
        }
        const restored=recover(reel,data.tape);
        media=restored.media;
        reply='MAGIPLS · '+restored.count+' pages restored';
      }
      if(!media){
        const response=await fetch('./system.bin?v=online1');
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
      if(data.backup)startBackup(machine,data.backup==='WEEKLY',
        (machine.media.backupSerial??0)+1,data.lines);
      else machine.input(data);
      pending=data.backup;
      running=true;
      for(const progress of machine.slices(200000)){
        self.postMessage({progress,messages:machine.get(55220),
          available:!pending&&!machine.get(55200)&&machine.media.files.has(91257),
          daily:tapes.length>0&&!machine.media.weeklyRequired});
        await new Promise(resolve=>setTimeout(resolve,0));
      }
    }
    running=false;
    const mode=pending;
    pending=null;
    if(mode){
      // A request may arrive after the final dispatch, just before P2 waits.
      if(machine.cpu.memory[55000])machine.run();
      try{
        const results=finishBackup(machine);
        const serial=machine.media.backupSerial;
        const fresh=results.map(({name,chapters,records})=>({
          name,serial,chapters,mode,bytes:tapeBytes(records)
        }));
        tapes=mode==='WEEKLY'?fresh:tapes.concat(fresh);
        report=results.map(d=>d.name+' read back '+d.verified+' records').join(' · ');
        reply=mode+' '+serial+' VERIFIED';
      }catch(e){machine.media.weeklyRequired=true;reply=report=e.message;}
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
    self.postMessage({pair,reel,report,tapes:boot||mode?tapes:undefined,
      executives:m.media.files.has(91257),canIncrement:tapes.length>0&&!m.media.weeklyRequired,
      rescue:data?.operator==='RESCUE',tapeOps:m.media.files.has(91256),revision,boot,modern,bootstrap:m.media.files.has(92000),reply,closed,pack,phase,
      detached:m.get(65536+96)===17||m.get(67712+96)===17,
      total:m.get(65536+76)+m.get(67712+76),frames:b?[a.base,a.gla,b.gla]:null,
      trace:m.trace.slice(-60).map(x=>[null,1,2,'D','M','E'][x.id])});
  }catch(e){running=false;self.postMessage({stop:e.message});}
};
