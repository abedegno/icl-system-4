import { Terminal } from './terminal.js';
import { Director } from './director.js';
import { volume } from './terminal-volume.js';
import { programBase, SharedProgram } from './shared-program.js';
import { timePage, frameMap } from './core.js';
import type { Process } from './timeshare.js';

export const counter = `%BEGIN
%OWNINTEGER N=48
%INTEGER I
N=N+1
PRINTSYMBOL(N)
%CYCLE I=1,1,20000
%REPEAT
N=N+1
PRINTSYMBOL(N)
%ENDOFPROGRAM`;

// Run the same terminal command twice without waiting for the first reply.
// Only the input line and operation byte cross the console interface.
function enqueue(site:SharedProgram, job:Process) {
  site.transfer(job,volume.symbols.LINE,new TextEncoder().encode('R(COUNTO)\0'),true);
  site.transfer(job,volume.symbols.OP,Uint8Array.of(2),true);
  site.resumeTerminal(job);
}

function result(site:SharedProgram, job:Process) {
  const read=(at:number,n:number)=>{
    const bytes=new Uint8Array(n);
    site.transfer(job,at,bytes);
    return bytes;
  };
  const response=new DataView(read(volume.symbols.RESPONSE,12).buffer);
  if (response.getUint32(0) || response.getUint32(8)>4096) throw Error('Terminal command failed');
  return {
    output:new TextDecoder().decode(read(response.getUint32(4),response.getUint32(8))),
    services:Array.from(read(volume.symbols.TRACE,6)).filter(n=>n!==0),
    faults:job.faults,
  };
}

export async function prepareReaders(bci:string, source=counter,frames=8) {
  const site=new SharedProgram(frames);
  const manager=new Terminal(undefined,false,site,'MANAGR');
  await manager.line('MANAGR');
  await manager.line('DEMO');
  await manager.line('NEW COUNT');
  for(const line of source.split('\n')) await manager.line(line);
  await manager.line('.END');
  const listing=await manager.line('IMP COUNT,COUNTO');
  site.mount('COUNTO');
  const users=['GUEST1','GUEST2'].map(name=>new Director(site,[],bci,undefined,'8d',
    [name,'MANAGR.BASEFILE','','SS#LIB','SS#LIB','','MANAGR.BASELIB','']));
  return {site,users,listing};
}

export async function runReaders(
  machine: Awaited<ReturnType<typeof prepareReaders>>,
  update?: (readers:number,slices:number)=>Promise<void>,
) {
  const {site,users}=machine;
  const view=new DataView(site.cpu.memory.buffer);
  // Sample the active process's PTE after an instruction retires.
  // Reading the page table does not fault in a page or touch its age.
  function frame(at:number) {
    const pte=view.getUint32(timePage(at>>>12));
    return pte>>>31 ? (pte&4095)<<12 : 0;
  }
  let peak=0, turns=0, previous=0;
  const stats=users.map(({process:job})=>{
    const row={id:job.id,code:0,globals:0,physical:0,steps:0,overlap:0};
    job.trace=pc=>{
      if(pc<programBase+16 || pc>=programBase+site.extent) return;
      row.steps++;
      if(pc===programBase+16) {
        row.code=frame(pc);
        row.globals=site.cpu.regs[13];
      }
      if(site.readers===2) {
        row.overlap++;
        if(previous!==job.id) turns++;
        previous=job.id;
      }
    };
    enqueue(site,job);
    return row;
  });
  const start=site.slices;
  let last=-1;
  while(site.runSlice()) {
    peak=Math.max(peak,site.readers);
    // Sample both private frame records at one P2 scheduling boundary.
    if(site.readers===2 && !stats[0].physical && stats.every(s=>s.overlap)) {
      const frames=site.frames;
      const slots=stats.map(s=>frames.findIndex(f=>f?.job.id===s.id && f.page===s.globals>>>12));
      if(slots.every(i=>i>=0))
        stats.forEach((s,i)=>s.physical=view.getUint32(frameMap+32*slots[i]+8));
    }
    if(update && (last!==site.readers || site.slices%100===0)) {
      last=site.readers;
      await update(last,site.slices-start);
    }
  }
  const rows=users.map(({process:job},i)=>{
    job.trace=undefined;
    if(job.status!=='input') throw Error(job.error || 'Reader stopped');
    return {...stats[i],...result(site,job)};
  });
  return {rows,peak,turns,remaining:site.readers,reads:site.store.reads,writes:site.store.writes};
}
