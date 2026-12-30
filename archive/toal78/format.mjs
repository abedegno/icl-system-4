// Factory preparation only. Follow the scatter list in docs/sysgens.txt.
// The reconstructed terminal decks are assembled on the host for this
// first pack. No Edinburgh March 1978 SYSGEN recipe has been recovered.
import {readFileSync} from 'node:fs';
import {assemble,emasOperations} from '../../docs/usercode.js';
import {volume} from '../../docs/terminal-volume.js';
import {formatAccounts} from './disc.mjs';

import {calls77,library77} from './commands77.mjs';

export async function formatDisc(image,updates=[]) {
  const {files,base}=await calls77(image);
  const pack=await formatAccounts({...image,files:[...new Map([...files,...updates])]},base);
  pack.set(library77(),96*65536);
  return bootDisc(pack);
}

export function bootDisc(pack) {
  const text=id=>readFileSync('docs/'+id+'.txt','utf8');
  const ops=emasOperations(text('asss'));
  function deck(id) {
    const source=text(id);
    const start=source.indexOf('IMAGE EQU *');
    if(start<0) throw Error('Missing deck origin');
    return assemble(source.slice(start),ops,8192).bytes;
  }
  const boot=deck('boots'), sup=deck('supers'), dir=deck('dirs');
  const copy=(to,from,at,n)=>pack.set(from.subarray(at,at+n),to);
  copy(0,boot,2048,24);
  copy(24,boot,0,176);
  copy(200,boot,1024,512);
  copy(712,boot,1536,16);
  copy(728,boot,3584,48);
  copy(776,sup,4672,156);
  copy(1032,sup,4160,492);
  copy(1544,sup,0,2112);
  copy(2056,sup,2112,1536);
  copy(3656,sup,3712,436);
  copy(4096,dir,0,8192);
  copy(12288,boot,4096,4096);

  const area=new Uint8Array(31*65536);
  for(const [at,data] of volume.blocks) area.set(Buffer.from(data,'base64'),at);
  // The installed manager module carries the system-volume revision word.
  new DataView(area.buffer).setUint32(volume.bciAt+8,1);
  area.fill(0,1617920,1748992);
  area.set(Buffer.from(volume.impi85,'base64'),1617920);
  let at=65536;
  for(const [from,n] of [[10280,24],[1966080,16384],[10232,48],[1617920,131072],
                        [10112,120],[1754112,211968]]) {
    copy(at,area,from,n);
    at+=n;
  }
  return pack;
}
