// The ordinary compiler builds TOALLIB and the small calling stubs. The
// library itself is prelinked once at format time, outside the BASEFILE.
import {readFileSync} from 'node:fs';
import {StudentMachine} from './machine.mjs';
import {residentTerminal} from '../../docs/shared-run.js';
import {systemSource,readerSource} from './jiocp.mjs';
import {withTerminal} from './terminal77.mjs';
import {build77} from '../../ios77.mjs';
import {compile918,compileArchive,start as startCPU} from '../../docs/imp-self.js';
import {installResolution} from '../../docs/imp-resolution.js';
import {assemble} from '../../docs/usercode.js';
import {image as impImage} from '../../docs/imp-self-image.js';
import {mathsSource} from '../../make-maths.mjs';
import {createHash} from 'node:crypto';

const read=file=>readFileSync(file,'latin1');
export const entries=['PERMIT','PERMISSI','RESTRICT','CNNCT','DISCONNE','NEWNAME','BUFFER1','MODEL','TESTRAND','E'];
export async function calls77(image) {
  const {bci}=JSON.parse(read('docs/shared475.json'));
  const t=residentTerminal(new StudentMachine(16,'GUEST1.TOALBASE'),bci,'GUEST1',image.files);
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
  t.director.saveSource('SRC6',withTerminal(new Map(image.files).get('SRC6').slice(1),read('archive/toal78/sim475.imp'),read('archive/toal78/run78.imp')));
  for(const cmd of ['IMP SRC6,MOD6','IMP BCIS,TOALOBJ','R(PACKO)']) {
    const r=await t.line(cmd);
    if(cmd.startsWith('IMP')&&!r.includes('COMPILED SUCCESSFULLY')) throw Error(r);
    console.log(cmd,r.slice(-120));
  }
  const base=t.director.read('TOALBASE',true);
  if(!base||base[0]!=='O'||Buffer.from(base.slice(1),'base64').length>65536) throw Error('Terminal pack failed');
  const files=JSON.parse(t.snapshot(false)).filter(([name])=>name!=='TOALOBJ'&&name!=='TOALBASE');
  return {files,base};
}

// Local pack extension in three unused segments. Code and initialised
// data are placed as in verify-ios77, with no probe or test caller.
export function library77() {
  const start=220<<16, bytes=new Uint8Array(3<<16), view=new DataView(bytes.buffer);
  const put=(a,n)=>view.setUint32(a-start,n);
  const original=(path,hash)=>{
    const raw=readFileSync('archive/'+path);
    if(createHash('sha256').update(raw).digest('hex')!==hash) throw Error('Changed archive input '+path);
    return compileArchive(raw,0x810000);
  };
  const buffers=original('toal78/buffers.txt',
    'b1e920dc3b8899f95382680956f5826031e6c8229bbe3aa67df5a1006070ecee');
  const queues=original('toal78/queues.txt',
    '1ca337ec936ac9ab261ccadabaddda2fb494c45e9a0dad301f62d87931735ae2');
  const editor=original('../docs/edsrc21.txt',
    '00931e15beb0c1856808de85ca174b301a199a3c864e8dff363b9d72bdc4fbcd');
  const checker=original('late-emas/check.imp',
    'dee98e2aee5ee07bbf5cdc8dd90a4f6517aeaee772e6a015caa35a8b0e3dabd7');
  const editorNames={'S#CONNEC':'EDIN','S#CONMEM':'EDMEMBER','S#OUTFIL':'EDOUT',
    'S#CHFSIZ':'EDSIZE','S#RENAME':'EDREFUSE','S#DISCON':'EDDIS','S#NEWGEN':'EDSAVE',SSFMESSA:'EDITMSG'};
  const jiocp=compileArchive(Buffer.from(systemSource),0x810000);
  const modules=build77();
  const [ios]=modules;
  const adapters=compile918(readerSource+read('archive/toal78/streams78.imp'));
  const units=[...modules,original('ecsc03-1977/cs1packs.imp',
    '2efdc26e707372d5d815c5b8c4060029b2e4a08cdfc729b4790795852863495c'),
    compile918(read('archive/toal78/tty77.imp')),compile918(read('archive/toal78/files77.imp')),
    buffers,queues,editor,checker,compile918(read("archive/toal78/edit77.imp")),
    compile918(read('examples/desk-services.imp')),compileArchive(Buffer.from(mathsSource())),
    jiocp,adapters];
  const defs=new Map();
  let pc=start+512,g=start+2*65536;
  // Keep the low PERM gates fixed. Place the local stream adapters
  // above the private initialisation data in the third segment.
  const extra=start+bytes.length-8192;
  for(const obj of units) {
    if(obj===adapters) {
      if(pc>start+120*1024) throw Error('Library overlaps PERM');
      pc=extra;
    }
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
  // Keep the Edinburgh export for ordinary IMP. The library's other
  // clients retain their own terminal path outside a foreground R.
  const stream=defs.get('S#IOCP');
  if(stream?.pc!==jiocp.pc) throw Error('Missing JIOCP entry');
  defs.set('JSTREAM',stream);
  const aliases={'S#IOCP':'TTYIO','S#INT':'NEAREST','S#INTPT':'CUTNUM','S#FRACPT':'FRACTION',
    'S#PRINT':'SHOW','S#READ':'GETNUM','READ':'GETNUM','I#LOG':'ILOG',RUNMODEL:'MODEL'};
  for(const [id,name] of Object.entries(aliases)) {
    if(!defs.has(name)) throw Error('Missing library entry '+name);
    defs.set(id,defs.get(name));
  }
  const perm=start+120*1024, low=perm+4096;
  defs.set('I#PERM',{pc:perm,g:g+4096,target:perm});
  if(pc>start+bytes.length || g+8192>start+bytes.length) throw Error('Library overlap');
  const vector=(p,d)=>{
    put(p,d.pc);
    put(p+4,d.g);
    put(p+8,d.target);
  };
  // Keep P4 and P14 together with the original low MINPERM literals.
  // Rejoin the library IOCP at BETA, clear of the system low page.
  const {cpu}=startCPU({sections:Array.from({length:5},()=>new Uint8Array()),links:[]},4000000);
  bytes.set(cpu.memory.slice(1750000,1754096),perm-start);
  installResolution(bytes.subarray(perm-start,perm-start+4096),read('docs/asss.txt'),read('docs/minperms.txt'));
  put(perm+0x3ac,0xffffff); // Allocation limit of this private 24-bit address space.
  bytes.set(Buffer.from(impImage.low,'base64').subarray(16,1616),low-start);
  for(const [entry,gate] of [[16,2048],[56,2072]]) {
    put(perm+entry,0x47f0c000+gate);
    // PC0 returns immediately on a nonpositive count. Test before
    // changing the base register so that return cannot strand R12.
    bytes.set(assemble(` LTR 2,2
 BCR ${entry===56?13:0},15
 STM 4,15,352(11)
 L 12,2100(12)
 B ${entry}(12)`).bytes,perm-start+gate);
  }
  // MINPERM NPT1 rounds the inline text return address down to even.
  // Enter the same local IOCP gate as P4, keeping R1 on the IMP string.
  put(perm+120,0x47f0c000+2112);
  put(perm+20,0x47f0c000+2132);
  put(perm+2104,0xfffffffe);
  bytes.set(assemble(` LR 1,15
 SR 2,2
 IC 2,0(1)
 LA 15,2(2,15)
 N 15,2104(12)
 B 20(12)
 STM 4,15,352(11)
 L 12,2100(12)
 B 1500(12)`).bytes,perm-start+2112);
  // SERVS MESSAGE uses STOP on failure before IOS R has established
  // COMREG(36). Return to the saved call of R in this case. Preserve
  // the previous low-page exit for other library users.
  put(perm+24,0x47f0c000+2200);
  bytes.set(assemble(` L 1,2240(12)
 CLI 3(1),1
 BNE 40
 MVI 3(1),2
 L 11,2244(12)
 L 11,0(11)
 LM 4,15,16(11)
 BR 15`).bytes,perm-start+2200);
  put(perm+2240,2459220);
  put(perm+2244,2459164);
  put(perm+2100,low);
  put(low+460,0x47f0c000+1500);
  bytes.set(assemble(` LA 11,416(11)
 LA 0,7
 STM 0,1,64(11)
 STM 4,14,16(11)
 LM 12,14,1560(12)
 BALR 15,14
 SH 11,1550(12)
 LM 4,15,352(11)
 BR 15`).bytes,low-start+1500);
  view.setUint16(low-start+1550,416);
  vector(low+1560,defs.get('TTYIO'));
  // Separate copy of the MINPERM literals and BETA for R. Its return
  // gate calls the all-IMP IOCP directly. ECCE uses the TTYIO gate.
  bytes.copyWithin(low+2048-start,low-start,low+1600-start);
  vector(low+2048+1560,defs.get('JSTREAM'));
  const link=start+264;
  vector(link,defs.get('JSTREAM'));
  vector(link+12,defs.get('JREAD'));
  vector(link+24,defs.get('R'));
  vector(link+60,defs.get('SHOW'));
  for(const [i,id] of ['S#LOAD','S#UNLOAD'].entries())
    put(link+52+4*i,ios.g+ios.links.find(l=>l.name===id).offset);
  for(const [i,id] of ['S#SIM2','S#SIGNAL'].entries())
    put(link+36+4*i,jiocp.g+jiocp.links.find(l=>l.name===id).offset);
  // P4, P14 and P30 use a private PERM copy. Keep P6 and dynamic
  // linkage at their existing displacements in the trial BASEFILE.
  const gates=assemble(` STM 4,15,352(11)
 L 12,2500(12)
 B 16(12)
 LTR 2,2
 BCR 13,15
 STM 4,15,352(11)
 L 12,2500(12)
 B 56(12)
 LR 1,15
 SR 2,2
 IC 2,0(1)
 LA 15,2(2,15)
 N 15,2504(12)
 STM 4,15,352(11)
 L 12,2500(12)
 B 1500(12)`).bytes;
  if(gates.length!==56) throw Error('Check RUN475 PERM offsets');
  bytes.set(gates,352);
  put(start+452,low+2048);
  put(start+456,0xfffffffe);
  // The SIM2 adapter occupies 128. Two GLA copy descriptors follow at 140.
  if(entries.length*12>128) throw Error('Command vector overlap');
  ['INPUTMAR','OUTPUTMA','OBEYINT','APPROMPT','TESTINT'].forEach((id,i)=>vector(start+164+12*i,defs.get(id)));
  vector(start+128,defs.get('TTYCALL'));
  entries.forEach((id,i)=>vector(start+12*i,defs.get(({E:'EDIT77',MODEL:'LIFT',BUFFER1:'BUFFERS',TESTRAND:'RANDOM'})[id]??id)));
  for(const o of units) {
    const [code,data]=o.sections;
    const areas=[o.pc+code.length,o.g+data.length,o.pc,o.g];
    for(const {kind,name,offset} of o.links) {
      const p=o.g+offset;
      if(kind===11 || kind===14) continue;
      if(kind===12) {
        // Unresolved entries have an invalid instruction at offset 256.
        const symbol=o===jiocp && name==='S#IOCP'?'JSTREAM':
          o===editor ? editorNames[name]??name : o===queues && name==='RTOD'?'TIMEFMT':name;
        vector(p,defs.get(symbol)??{pc:start,g:o.g,target:start+256});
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
  let template=g+8192;
  for(const [i,obj] of [buffers,queues].entries()) {
    const size=obj.sections[1].length+obj.sections[4].length;
    const at=start+140+12*i;
    if(size%4||template+size>start+bytes.length) throw Error('Application data overlap');
    bytes.copyWithin(template-start,obj.g-start,obj.g-start+size);
    put(at,template);
    put(at+4,obj.g);
    put(at+8,size);
    template+=size;
  }
  const n=jiocp.sections[1].length+jiocp.sections[4].length;
  if(template+n>extra) throw Error('No room for initial IOCP data');
  bytes.copyWithin(template-start,jiocp.g-start,jiocp.g-start+n);
  put(link+44,template);
  put(link+48,n);
  return bytes;
}
