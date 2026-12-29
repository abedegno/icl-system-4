// The ordinary compiler builds TOALLIB and the small calling stubs. The
// library itself is prelinked once at format time, outside the BASEFILE.
import {readFileSync} from 'node:fs';
import {StudentMachine} from './machine.mjs';
import {residentTerminal} from '../../docs/shared-run.js';
const read=file=>readFileSync(file,'latin1');
export const entries=['PERMIT','PERMISSI','RESTRICT','CNNCT','DISCONNE','NEWNAME'];
export async function calls77() {
  const {bci}=JSON.parse(read('docs/shared475.json'));
  const t=residentTerminal(new StudentMachine(16,'GUEST1.TOALBASE'),bci,'GUEST1');
  await t.line('GUEST1');
  await t.line('DEMO');
  const source=read('archive/toal78/probes.imp').split('%ENDOFFILE')[0]+
    entries.map((name,i)=>`%EXTERNALROUTINE ${name}(%STRING(63) S)
 %INTEGER DEST,SP
 DEST=${220*65536+i*12}
 *ST_11,SP
 STRING(SP+64)=S
 *STM_4,14,16(11)
 *L_1,DEST
 *LM_12,14,0(1)
 *BALR_15,14
%END
`).join('')+'%ENDOFFILE\n';
  t.director.saveSource('PROBES',source);
  await t.line('USERLIB(TOALLIB)');
  const log=await t.line('IMP PROBES,PROBEO');
  if(!log.includes('COMPILED SUCCESSFULLY')) throw Error(log);
  const files=JSON.parse(t.snapshot(false));
  return files.filter(([name])=>['PROBEO','TOALLIB','PROBES'].includes(name));
}

import {build77} from '../../ios77.mjs';
import {compile918} from '../../docs/imp-self.js';
import {assemble} from '../../docs/usercode.js';

// Local pack extension in three unused segments. Code and initialised
// data are placed as in verify-ios77, with no probe or test caller.
export function library77() {
  const start=220<<16, bytes=new Uint8Array(3<<16), view=new DataView(bytes.buffer);
  const put=(a,n)=>view.setUint32(a-start,n);
  const units=[...build77(),compile918(read('archive/toal78/files77.imp'))];
  const defs=new Map();
  let pc=start+512,g=start+2*65536;
  for(const obj of units) {
    Object.assign(obj,{pc,g});
    const [code,data,,tables,privateData]=obj.sections;
    for(const {kind,name,offset} of obj.links) if(kind===11 || kind===14) {
      if(defs.has(name)) throw Error('Duplicate '+name);
      defs.set(name,{pc,g,target:(kind===11?pc:g)+offset});
    }
    bytes.set(code,pc-start);
    bytes.set(tables,pc-start+code.length);
    bytes.set(data,g-start);
    bytes.set(privateData,g-start+data.length);
    pc+=code.length+tables.length;
    g+=data.length+privateData.length;
  }
  const streams=assemble(read('examples/imp11/streams.uc').replace(' BE OUTPUT',
    ' BNE SYMBOL\n CLI 71(11),0\n BE BACK\n B FAIL\nSYMBOL EQU *'));
  bytes.set(streams.bytes,pc-start);
  defs.set('S#IOCP',{pc,g,target:pc+streams.symbols.get('IOCP')});
  defs.set('I#PERM',{pc:1750000,g:g+4096,target:1750000});
  if(pc+streams.bytes.length>start+131072 || g+8192>start+bytes.length) throw Error('Library overlap');
  const vector=(p,d)=>{
    put(p,d.pc);
    put(p+4,d.g);
    put(p+8,d.target);
  };
  entries.forEach((id,i)=>vector(start+12*i,defs.get(id)));
  for(const o of units) {
    const [code,data]=o.sections;
    const areas=[o.pc+code.length,o.g+data.length,o.pc,o.g];
    for(const {kind,name,offset} of o.links) {
      const p=o.g+offset;
      if(kind===11 || kind===14) continue;
      if(kind===12) {
        // Unresolved entries have an invalid instruction at offset 256.
        vector(p,defs.get(name)??{pc:start,g:o.g,target:start+256});
      } else if(kind===16) {
        put(p,1);
        put(p+4,g+4096);
      } else {
        const a=kind===15?defs.get(name)?.target:areas[kind-18];
        if(!a) throw Error('Unresolved '+kind+' '+name);
        put(p,a+view.getInt32(p-start));
      }
    }
  }
  return bytes;
}
