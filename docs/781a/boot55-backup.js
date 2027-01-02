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
