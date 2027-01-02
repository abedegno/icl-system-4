import {BackupDrive} from './online.js';

function mount(m,q){
 const drive=new BackupDrive(m.cpu,q);
 drive.buffer=(252+2*q)*4096;
 drive.cc=55400+q*16;
 return drive;
}
export function start(m,weekly=true){
 if(m.drives||m.get(55028)||m.get(55024))throw Error('Drive busy');
 if(!weekly&&(m.weeklyRequired||!m.series?.length))throw Error('Weekly required');
 m.drives=[mount(m,0),mount(m,1)];
 m.set(55036,weekly?1:m.series.length+1);
 m.set(55024,weekly?1:2);
}
export function finish(m){
 const drives=m.drives;
 if(!drives||m.get(55028))throw Error('No completed backup');
 // At a CPU wait the request may still be unaccepted under frame pressure.
 // Withdraw it before removing the drives so a later arrival cannot start it.
 if(m.get(55024)){
  m.set(55024,0);
  m.drives=null;
  throw Error('Buffers unavailable. Retry backup');
 }
 m.drives=null;
 const serial=m.get(55036);
 if(m.get(55044)||
   drives.some(d=>!d.verified||d.verified!==d.records.length-1||d.records.at(-1)!==null)){
  m.weeklyRequired=true;
  throw Error('Backup incomplete. Weekly required');
 }
 m.weeklyRequired=false;
 if(serial===1)m.series=[];
 m.series.push(drives.map(d=>d.records));
 return m.series;
}
export function replay(m,series){
 if(!series.length||m.drives)throw Error('Missing weekly or active drive');
 for(const [i,pair] of series.entries()){
  if(pair.length!==2)throw Error('Missing reel');
  for(const [q,records] of pair.entries()){
   if(records.length<2||records.at(-1)!==null)throw Error('Incomplete tape');
   const d=mount(m,q);
   d.records=records;
   d.writeRing=false;
   m.drives=[];
   m.drives[q]=d;
   m.set(55032,q);
   m.set(55036,i+1);
   m.set(55040,records.length-1);
   m.set(55024,3);
   m.run();
   m.drives=null;
   if(m.get(55024)||m.get(55028)||m.get(55044)||d.position!==records.length)
    throw Error('Recovery failed');
  }
 }
}

// A fresh A/B pair per chapter. The guest selects the serial, pages,
// owner, catalogue slot and eligibility. The device only mounts media.
export function mountArchive(m,shelf,copy){
 if(m.drives||m.get(55024)||m.get(55028))throw Error('Drives busy');
 const requested=m.get(55060);
 const restore=copy!=null;
 if(restore&&!shelf.get(requested)?.[copy])throw Error('Requested reel unavailable');
 const pair=()=>[0,1].map(i=>{
  const d=mount(m,i);
  d.buffer=252*4096;
  return d;
 });
 const staged=new Map();
 let drives=pair();
 if(restore){
  drives[0].records=shelf.get(requested)[copy];
  drives[0].writeRing=false;
 }
 function service(){
  const master=m.get(2000),ctl=252*4096+4464;
  if(!restore&&(m.get(ctl)|0)===-6){
   const serial=m.get(master+772);
   if(shelf.has(serial)||staged.has(serial))throw Error('Reused archive serial');
   drives=pair();
   staged.set(serial,drives.map(d=>d.records));
   m.set(ctl+4,0);
  }else drives[restore?0:m.get(master+760)].service();
 }
 m.drives=[{service}];
 m.set(55032,0);
 m.set(55036,restore?requested:Math.max(0,...shelf.keys())+1);
 m.set(55024,restore?5:4);
 return ()=>{
  if(m.get(55024)||m.get(55028))throw Error('Archive run incomplete');
  m.drives=null;
  for(const [serial,reels] of staged)shelf.set(serial,reels);
  if(m.get(55044))return 'Archive operation failed';
  return restore?'Restored tape '+requested:'Migration complete · '+staged.size+' pairs';
 };
}
