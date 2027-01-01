import {station} from './station.js';
import {accounts} from './accounts.js';
import {request as unitRequest,panel} from './unit-record.js?v=day1';
import {printerOutput} from './printer.js';
import {Cold as Standard,format} from './cold.js?v=day1';

// Separate from every previous trial, including the two-index 781A console.
import {startBackup,finishBackup} from './online.js?v=day1';
import {archiveDate,migrate,mountVolumes,mountArchiveReels,recoverFiles} from './volumes.js?v=day1';
import {tapeBytes,tapeRecords} from '../tape.js';
let machine,db,revision=0,archives=[],copy=0,tapes=[],running=false,pending;

const fileRecovery=new URL(location.href).searchParams.has('files');
const recovery=new URL(location.href).searchParams.get('recover');
const tariff=Number(new URL(location.href).searchParams.get('six'));
const day=!!tariff&&new URL(location.href).searchParams.has('day');
const installation=day&&new URL(location.href).searchParams.has('installation');
const namespace=installation?'icl-781a-installation-'+tariff+'-1':day?'icl-781a-day-'+tariff+'-1':tariff?'icl-781a-six-'+tariff+'-1':recovery?'icl-781a-restored-'+recovery:
  location.search.includes('overnight')?'icl-781a-overnight-1':
  location.search.includes('batch')?'icl-781a-batch-1':
  location.search.includes('operator')?'icl-781a-operator-1':
  location.search.includes('volumes')?'icl-781a-volumes-1':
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
      store.put({revision:revision+1,media:machine.media,tapes,archives,copy},1);
    };
    tx.onabort=()=>reject(tx.error??Error('Newer disc in another tab. Reload to remount.'));
    tx.oncomplete=()=>resolve(read.result);
  });
}
let ticket=0,commit;
self.onmessage=async({data})=>{
  try{
    if(installation&&data?.station!==undefined){
      if(commit)await commit;
      const {station,line}=data;
      ticket=data.ticket;
      if(running){
        machine.queueLine(station,line);
        return;
      }
      data=station?[null,line]:[line,null];
    }
    if(data?.mountReply!==undefined){
      if(!machine?.channel.mount)return self.postMessage({notice:'Mount request expired'});
      const reel=data.mountReply<0?null:archives[data.mountReply];
      machine.channel.respond(reel);
      if(running)return;
      data=[null,null];
    }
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
    let boot,reply,reel,report,readerError;
    if(!machine){
      const Cold=installation?(await import('./installation-machine.js?v=1')).Installed:Standard;
      db??=await open();
      const saved=await mount();
      let media=saved?.media;
      tapes=saved?.tapes??[];
      archives=saved?.archives??[];
      copy=saved?.copy??0;
      if(!media&&recovery&&fileRecovery&&!data?.files)return self.postMessage({filesBlank:true});
      if(!media&&recovery&&!fileRecovery){
        if(!data?.tape)return self.postMessage({blank:true});
        const {recover}=await import('./recovery.js');
        let reel=data.boot;
        if(!reel){
          const response=await fetch('./recovery.tap?v=day1');
          if(!response.ok)throw Error('Boot reel unavailable');
          reel=new Uint8Array(await response.arrayBuffer());
        }
        const restored=recover(reel,data.tape);
        media=restored.media;
        reply='MAGIPLS · '+restored.count+' pages restored';
      }
      if(!media){
        const response=await fetch(installation?'./installation.bin?v=1':day?'./day.bin?v=day1':tariff?'./six.bin?v=day1':'./system.bin?v=day1');
        if(!response.ok)throw Error('System pack unavailable');
        media=format(new Uint8Array(await response.arrayBuffer()));
      }
      revision=saved?.revision??0;
      if(data?.files){
        const sets=[[],[]];
        let serial=0;
        for(const file of data.files){
          const match=/^(MANAGR|ENGINR)-(\d+)-(WEEKLY|DAILY)\.tap$/.exec(file.name);
          if(!match)throw Error('Expected downloaded backup filenames');
          serial=Math.max(serial,+match[2]);
          sets[Number(match[1]==='ENGINR')].push({serial:+match[2],records:tapeRecords(file.bytes)});
        }
        const stacks=sets.map(set=>set.length?set.sort((a,b)=>b.serial-a.serial).map(f=>f.records):null);
        media=recoverFiles(media,stacks,serial,0,Cold).media;
        reply='BACKUP RECOVERY COMPLETE';
      }
      if(tariff)media.tariff=tariff;
      machine=new Cold(media);
      if(machine.asyncTape)copy='manual';
      mountVolumes(machine,archives,copy);
      boot={existing:!!saved,loads:machine.loads,steps:machine.cpu.steps};
    }else if(data.archiveFiles){
      machine.output=['',''];
      try{
        archives=mountArchiveReels(archives,data.archiveFiles);
        mountVolumes(machine,archives,copy);
        reply='ARCHIVE TAPES MOUNTED';
      }catch(e){reply=e.message;}
    }else if(data.operator){
      machine.output=["",""];
      if(data.operator==='MIGRATE'){
        const fresh=migrate(machine);
        archives.push(...fresh);
        reply=[fresh[0],fresh[2]].map(t=>t.name.slice(0,-2)+' '+t.serial+
          ' VERIFIED · '+t.chapters+' FILES').join(' / ');
      }else if(data.operator==='COPY'){
        copy=1-copy;
        mountVolumes(machine,archives,copy);
        reply='VOLUMES · COPY '+(copy?'B':'A');
      }else if(data.operator==='RESCUE'){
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
      if(data.batch){
        try{unitRequest(machine,{...data.batch,lines:data.lines});}
        catch(e){
          readerError=e.message;
          machine.input(data.lines);
          data.batch=null;
        }
      }else if(data.backup)startBackup(machine,data.backup==='WEEKLY',
        (machine.media.backupSerial??0)+1,data.lines);
      else machine.input(data);
      pending=data.backup;
      running=true;
      for(const progress of machine.slices(200000)){
        self.postMessage({progress,ticket:installation?ticket:0,request:machine.channel.mount,messages:machine.get(55220),
          available:!data.batch&&!pending&&!machine.get(55200)&&machine.media.files.has(91257),
          daily:tapes.length>0&&!machine.media.weeklyRequired});
        await new Promise(resolve=>setTimeout(resolve,0));
      }
    }
    if(machine.waitingInput){
      // P2 reached its wait before a further unmasked P1 instruction.
      // Submit at the normal wait boundary and retain the first response.
      const {station,line}=machine.waitingInput;
      machine.waitingInput=null;
      const prior=machine.output.slice();
      machine.lines(...(station?[null,line]:[line,null]));
      machine.output=prior.map((s,i)=>s+machine.output[i]);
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
    commit=mount(true);
    try{await commit}finally{commit=null}
    revision++;
    const m=machine,modern=m.media.files.has(91000);
    const closed=m.get(55204),phase=m.get(55200);
    const pack=m.get(1800)?'B':'A';
    const pair=[0,1].map(i=>station(m,i,modern));
    const held=m.trace.filter(x=>x.refs===2&&x.base&&x.gla&&x.domain===0);
    const a=held.find(x=>x.id===1);
    const b=a&&held.find(x=>x.id===2&&x.base===a.base&&x.gla!==a.gla);
    const batch=panel(m,data?.batch?.action);
    if(batch?.extended&&m.trace.some(x=>x.ownerJob)){
      batch.ownerRuns=[...new Set(m.trace.filter(x=>x.ownerJob&&x.domain===2).map(x=>x.id))];
    }
    if(m.six){
      batch.accounts=accounts(m);
      batch.rate=m.get(164656);
      batch.peak=Math.max(0,...m.trace.filter(x=>x.ownerJob&&x.domain===2).map(x=>x.compilerRefs));
    }else if(batch&&data?.batch){
      const shared=m.trace.find(x=>x.domain===2&&x.compiler&&x.compilerRefs===3);
      if(shared){
        batch.frame=shared.compiler;
        const work=[1,2,7].map(id=>m.trace.find(x=>x.id===id&&x.domain===2&&x.compiler===shared.compiler&&x.compilerRefs===3&&x.gla)?.gla);
        if(work.every(Boolean)&&new Set(work).size===3)batch.glas=work;
      }
      batch.dispatches=m.trace.filter(x=>x.domain===2&&x.id===7).length;
    }
    if(batch&&readerError)batch.error=readerError;
    self.postMessage({ticket:installation?ticket:0,batch,pair,reel,report,tapes:boot||mode||data?.archiveFiles||data?.operator==='MIGRATE'?tapes.concat(archives):undefined,
      manual:m.asyncTape,request:m.channel.mount,interrupts:m.channel.interrupts,
      nextDate:m.asyncTape?archiveDate(m.media):null,
      paper:m.asyncTape?[0,1].flatMap(q=>[printerOutput(m.media,q),printerOutput(m.media,q,true)]):[],
      volumes:m.media.files.has(91258),copy,
      executives:m.media.files.has(91257),canIncrement:tapes.length>0&&!m.media.weeklyRequired,
      rescue:data?.operator==='RESCUE',tapeOps:m.media.files.has(91256),revision,boot,modern,bootstrap:m.media.files.has(92000),reply,closed,pack,phase,
      detached:m.get(65536+96)===17||m.get(67712+96)===17,
      total:m.six?Array.from({length:6},(_,i)=>m.get(65536+2176*i+76)).reduce((a,b)=>a+b):m.get(65536+76)+m.get(67712+76),frames:b?[a.base,a.gla,b.gla]:null,
      trace:m.trace.slice(-60).map(x=>m.six?(x.id===7?'D':x.id===11?'B':x.id):[null,1,2,'D','M','E','V','B'][x.id])});
  }catch(e){running=false;self.postMessage({stop:e.message});}
};
