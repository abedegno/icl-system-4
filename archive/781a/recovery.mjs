import {readFileSync} from 'node:fs';
import {assemble,emasOperations} from '../../docs/usercode.js';
import {compile918} from '../../docs/imp-self.js';
import {placeIMP} from '../../docs/resident.js';
import {supervisorRecords,tapeBytes} from '../../docs/tape.js';

export function recoveryBoot(old=false){
  const read=file=>readFileSync(new URL(file,import.meta.url),'ascii');
  const loader=assemble(read('../../docs/magipls.txt'),emasOperations(read('../../docs/asss.txt')));
  const memory=new Uint8Array(28672),v=new DataView(memory.buffer);
  const base=12288;
  [12288,64,4096,0].forEach((word,i)=>v.setUint32(base+i*4,word));
  const body=compile918(read('cold/restore.imp'));
  placeIMP(memory,body,base+80,base+4096,base+12288,base+8192,4016);
  memory.set(assemble(' L 10,12(12)\n LA 12,16(12)\n BCR 15,12').bytes,base+64);
  v.setUint32(base+64+12,base+8192);
  const pages=Array.from({length:4},(_,i)=>memory.slice(base+i*4096,base+(i+1)*4096));
  return tapeBytes(supervisorRecords(loader,old,pages));
}
