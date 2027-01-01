// The operator mounts complete reels. Selection of files, addressing chapters,
// allocation, permission handling and the catalogue are all guest IMP.
import {Cold} from './cold.js?v=day1';
import {BackupDrive,selectPair} from './online.js?v=day1';
import {tapeRecords,tapeBytes} from '../tape.js';

class Reader extends BackupDrive {
  loadReel(reel){
    this.records=tapeRecords(reel.bytes);
    this.position=0;
    this.writeRing=false;
  }
  service(){
    // Local mount operations extend the read/mark commands in online.js.
    // -6 requests an archive serial, -3 the next dump, -4 checks the
    // physical end, and -5 senses a second mark without moving the tape.
    const s=this.cpu.store,b=this.buffer+4464,op=s.controlWord(b)|0;
    s.putWord(b+4,1);
    if(op===-6||op===-3){
      const tape=op===-6?this.mount?.(s.controlWord(b+8),s.controlWord(b+16)):this.queue?.shift();
      if(!tape)return;
      this.records=tape;
      this.position=0;
    }else if(op===-4){
      if(this.position!==this.records.length)return;
    }else if(op===-5){
      s.putWord(b+28,Number(this.records[this.position]===null));
    }else if([-80,-4120,-2].includes(op))return super.service();
    else return;
    s.putWord(b+4,0);
  }
}

export function mountVolumes(machine,archives=[],copy=0){
  const drive=new Reader(machine.cpu,2);
  if(machine.day)drive.cc+=36864;
  drive.selector=0x210;
  drive.writeRing=false;
  drive.manual=machine.asyncTape&&copy==='manual';
  drive.mount=(q,serial)=>{
    const reel=archives.find(a=>a.q===q&&a.serial===serial&&a.copy===copy);
    return reel&&tapeRecords(reel.bytes);
  };
  machine.volumeDrive=drive;
}

function dispatch(machine,op,serial,drives){
  if(!machine.media.files.has(91258)||machine.get(55200)||machine.get(55204)||machine.backupDrives)
    throw Error('Executive unavailable');
  // P2 can omit MANAGR (4) or ENGINR (5) on a single-quadrant recovery.
  const omitted=drives.indexOf(null);
  machine.set(55252,omitted<0?0:(machine.day?8:4)+omitted);
  if(machine.day)for(const d of drives)if(d){
    d.cc+=36864;
    if(d.other)d.other.cc+=36864;
  }
  machine.backupDrives=drives;
  machine.set(55232,serial);
  machine.cpu.memory.set([op.length,...new TextEncoder().encode(op)],55000);
  try{
    machine.run();
    for(const [q,drive] of drives.entries())
      if(drive&&(machine.get(65536+2176*((machine.day?7:3)+q)+96)!==1||machine.get(drive.buffer+4488)))
        throw Error(op+' failed on quadrant '+q);
  }finally{machine.backupDrives=null;}
}

// One stack of mounted tapes per quadrant, newest first, ending at weekly.
// Use a private replacement pack. A rejected sequence is never installed.
export function recoverFiles(blank,stacks,serial,pair=0,Machine=Cold){
  if(!Number.isInteger(serial)||serial<1||serial>0x7fffffff)throw Error('Invalid dump number');
  if(!stacks[0]&&!stacks[1])throw Error('Missing tapes');
  const machine=new Machine(structuredClone(blank));
  selectPair(machine,pair);
  const drives=[0,1].map(q=>{
    if(!stacks[q])return null;
    const drive=new Reader(machine.cpu,q);
    drive.queue=stacks[q].slice();
    drive.records=drive.queue.shift()??[];
    return drive;
  });
  dispatch(machine,'RECOVER',serial,drives);
  if(drives.some(d=>d?.queue.length))throw Error('Reels beyond weekly checkpoint');
  const series=machine.day?((machine.media.series??=[])[pair]??={}):machine.media;
  series.backupSerial=serial;
  series.weeklyRequired=true;
  return machine;
}

class Twin extends BackupDrive {
  constructor(cpu,q){
    super(cpu,q);
    this.other=new BackupDrive(cpu,q);
    this.other.selector=0x210+q;
  }
  service(){
    if(this.cpu.store.controlWord(this.buffer+4496))this.other.service();
    else super.service();
  }
}

// One period per operator request. Commit the four reels with the disc.
export function archiveDate(media,pair=0){
  const page=media.files.get(pair*12288+3);
  const period=page?new DataView(page.buffer,page.byteOffset).getUint32(4):0;
  return new Date(Date.UTC(1974,2,1+7*period)).toLocaleDateString('en-GB',
    {timeZone:'UTC',year:'2-digit',month:'2-digit',day:'2-digit'});
}
export function migrate(machine,pair=0){
  if(machine.channel.mount)throw Error('VOLUMES waiting for a tape');
  selectPair(machine,pair);
  const stamp=archiveDate(machine.media,pair);
  if(!/^\d\d\/\d\d\/\d\d$/.test(stamp))throw Error('Expected DD/MM/YY');
  machine.cpu.memory.set([8,...new TextEncoder().encode(stamp)],machine.day?56800:55480);
  const drives=[0,1].map(q=>new Twin(machine.cpu,q));
  dispatch(machine,'MIGRATE',0,drives);

  return drives.flatMap((drive,q)=>[drive,drive.other].map((d,copy)=>({
    q:machine.day?3*q+pair:q,copy,serial:machine.get(d.buffer+4480),mode:'ARCHIVE',name:['MANAGR','ENGINR'][q]+(copy?'-B':'-A'),
    chapters:machine.get(d.buffer+4484),bytes:tapeBytes(d.records)
  })));
}

// An external label identifies the reel on the shelf. Only VOLUMES checks
// the on-tape identity and chapter against the guest's own catalogue.
export function mountArchiveReels(archives,files){
  const next=archives.slice();
  for(const {name,bytes} of files){
    const match=/^(MANAGR|ENGINR)-([AB])-(\d+)-ARCHIVE\.tap$/.exec(name);
    if(!match)throw Error('Select downloaded archive tapes');
    const q=Number(match[1]==='ENGINR'),copy=Number(match[2]==='B'),serial=+match[3];
    if(!Number.isInteger(serial)||serial<1||serial>0x7fffffff)throw Error('Invalid tape number');
    if(next.some(t=>t.q===q&&t.copy===copy&&t.serial===serial))throw Error('Tape already mounted');
    tapeRecords(bytes);
    next.push({q,copy,serial,name:match[1]+'-'+match[2],mode:'ARCHIVE',bytes});
  }
  return next;
}
