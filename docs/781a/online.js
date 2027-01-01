// Two mounted drives. P1 supplies records and requests through the P2 gate.
// Zero writes a tape mark, -1 rewinds, -2 skips a mark. Local service codes.
import {Tape4} from '../tape.js';

export class BackupDrive extends Tape4 {
  constructor(cpu,q){
    super(cpu,[],0x212+q);
    this.buffer=90112+8192*q;
    this.cc=82560+q*16;
    this.verified=0;
    this.writeRing=true;
  }
  service(){
    const {store}=this.cpu,b=this.buffer,cc=this.cc;
    const size=store.controlWord(b+4464)|0;
    store.putWord(b+4468,1);
    if(this.unloaded||(!this.writeRing&&size>=0))return;
    if(!size){
      if(this.position!==this.records.length)return;
      this.records[this.position++]=null;
    }else{
      if(size===-2&&this.records[this.position]!==null)return;
      if(size<-2&&this.records[this.position]?.length!==-size)return;
      if(size===-1||size===-2){
        store.putWord(cc+8,size===-1?0x40000000:0x01000000);
        store.putWord(cc,0x07000000+cc+8);
        store.putWord(cc+4,1);
      }else{
        if(![80,4120].includes(Math.abs(size)))return;
        store.putWord(cc,(size>0?0x03000000:0x05000000)+b);
        store.putWord(cc+4,Math.abs(size));
      }
      if(!this.chain(cc,2))return;
      if(size<-2)this.verified++;
    }
    store.putWord(b+4468,0);
  }
}

export function startBackup(machine,weekly,serial,lines=[]){
  if(!Number.isInteger(serial)||serial<1||serial>0x7fffffff)throw Error('Invalid sequence');
  if(!machine.media.files.has(91257))throw Error('Executive programs missing');
  if(machine.get(55200)||machine.backupDrives)throw Error('Backup busy');
  if(!weekly&&machine.media.weeklyRequired)throw Error('Weekly backup required');
  if(serial<=(machine.media.backupSerial??0))throw Error('Sequence already used');
  if(lines!==null)machine.input(lines);
  machine.media.weeklyRequired=true;
  machine.media.backupSerial=serial;
  machine.backupDrives=[0,1].map(q=>new BackupDrive(machine.cpu,q));
  machine.set(55232,serial);
  const op=weekly?'WEEKLY':'DAILY';
  machine.cpu.memory.set([op.length,...new TextEncoder().encode(op)],55000);
}

export function finishBackup(machine){
  const drives=machine.backupDrives;
  machine.backupDrives=null;
  if(!drives||machine.get(55204))throw Error('No active backup');
  const pair=drives.map((drive,q)=>{
    const status=drive.buffer+4464;
    const chapters=machine.get(status+20);
    if(machine.get(65536+2176*(3+q)+96)!==1||machine.get(status+24)||!drive.verified||drive.position!==drive.records.length)
      throw Error('Tape check on '+(q?'ENGINR':'MANAGR')+' · repeat weekly backup');
    return {name:q?'ENGINR':'MANAGR',chapters,verified:drive.verified,records:drive.records};
  });
  machine.media.weeklyRequired=false;
  return pair;
}
