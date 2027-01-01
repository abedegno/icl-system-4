// Local, synchronous SDV adapter. The tape channel uses System 4 CCWs.
// The disc extension uses a logical page number after the CCW.
import {Tape4,supervisorRecords,tapeBytes,tapeRecords} from '../tape.js';
import {startChain} from '../ipl.js';
import {StateMachine} from '../states.js';

function connect(cpu,media,drive,writingTape){
  const other=cpu.startDevice;
  cpu.startDevice=selector=>{
    if(selector!==304&&selector!==drive.selector)return other(selector);
    const cc=startChain(cpu);
    if(!cc)return 1;
    const {at,key}=cc,store=cpu.store;
    const word=store.controlWord(at),length=store.controlWord(at+4);
    const address=word&0xffffff,op=word>>>24;
    if(selector===drive.selector){
      if(op!==(writingTape?3:5)||length!==4120||drive.unloaded)return 3;
      if(writingTape&&drive.position!==drive.records.length)return 3;
      if(!writingTape&&drive.records[drive.position]?.length!==length)return 3;
      drive.chain(at,key);
      return 0;
    }
    const n=store.controlWord(at+8);
    if(op!==(writingTape?5:3)||length!==4096||!(n<93062||n>=1000000&&n<=1000051))return 3;
    const start=(n-1000000)*4096;
    const data=n>=1000000?media.rdu.subarray(start,start+4096):
      writingTape?media.files.get(n):new Uint8Array(4096);
    if(!data){
      store.status(selector,at+8,0,4096);
      return 0;
    }
    const result=store.transfer({address,data,direction:writingTape?'in':'out',selector,key});
    if(result.error)return 1;
    if(!writingTape&&n<1000000)media.files.set(n,data);
    store.status(selector,at+8,0,0);
    return 0;
  };
  return ()=>{cpu.startDevice=other;};
}

export function checkpoint(machine){
  for(const n of machine.media.files.keys())
    if(!Number.isInteger(n)||n<0||n>=93062)throw Error('Page outside dump range');
  const drive=new Tape4(machine.cpu,[],528);
  const detach=connect(machine.cpu,machine.media,drive,true);
  try{
    const answer=machine.operator('DUMP');
    if(answer!=='DUMP COMPLETE')throw Error(answer);
    if(machine.get(55224)!==drive.position)throw Error('Short dump');
    return tapeBytes([...drive.records,null,null]);
  }finally{detach();}
}

export function recover(boot,tape){
  const media={rdu:new Uint8Array(52*4096),files:new Map()};
  const cpu=new StateMachine({bytes:new Uint8Array(),codeEnd:-1},1<<20);
  const loader=new Tape4(cpu,tapeRecords(boot),528);
  const drive=new Tape4(cpu,tapeRecords(tape),529);
  loader.load();
  connect(cpu,media,drive,false);
  for(let steps=0;steps<50000000;steps++){
    if(cpu.state===2&&cpu.memory[cpu.pc]===0x80&&!loader.pending){
      const count=cpu.store.controlWord(73624),n=drive.position;
      if(!count||count+1!==n||drive.records.length!==n+2||
        drive.records[n]!==null||drive.records[n+1]!==null)
        throw Error('Incomplete recovery after '+n+' records');
      return {media,count,steps,interrupts:loader.interrupts};
    }
    if(cpu.state===3&&cpu.memory[cpu.pc]===0x80&&!loader.pending)throw Error('MAGIPLS stopped');
    loader.step();
  }
  throw Error('Recovery did not stop at '+cpu.pc+' state '+cpu.state+' record '+drive.position);
}

// Package the RDU's MAGIPLS, linked recovery program, GLA and common PERM.
// Only the IPL envelope, entry shim and record packing are supplied here.
export function rescueReel(media,old=false){
  const read=n=>media.rdu.slice(n*4096,(n+1)*4096);
  const bytes=read(38).slice(0,1064);
  if(new DataView(bytes.buffer).getUint32(0)!==1064)throw Error('No MAGIPLS on RDU');
  const first=new Uint8Array(4096),v=new DataView(first.buffer);
  [12288,64,4096,0].forEach((w,i)=>v.setUint32(i*4,w));
  // L 10,12(12) ; LA 12,16(12) ; BCR 15,12
  first.set([0x58,0xac,0,12,0x41,0xcc,0,16,7,0xfc],64);
  v.setUint32(76,20480);
  first.set(read(39).subarray(0,4016),80);
  const loader={origin:0x40000,symbols:new Map([['PROGRAM',16]]),bytes};
  return tapeBytes(supervisorRecords(loader,old,[first,read(40),read(49),new Uint8Array(4096)]));
}
