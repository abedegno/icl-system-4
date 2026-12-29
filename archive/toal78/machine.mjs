// Only the student trial needs the photographed public record at X'1220'.
// The normal terminal uses this page as a template for cached commands.
import {code} from '../../docs/terminal-boot.js';
import {SharedProgram} from '../../docs/shared-program.js';
import {residentTerminal} from '../../docs/shared-run.js';

export class StudentMachine extends SharedProgram {
  attachTerminal(image) {
    const privateLogin=this.extent && !this.usingStandard;
    if (privateLogin) {
      const mem = new DataView(image.space.buffer, image.space.byteOffset);
      const cmd = code.symbols.get('CMDPAGE');
      if (mem.getUint32(cmd) !== 4096) throw Error('Unexpected command template address');
      // Keep the command template clear of the photographed public record.
      mem.setUint32(cmd, 176 * 65536 + 4096);
      image.space.set(new TextEncoder().encode('\x05LOCAL'), 0x1220 + 64);
    }
    return super.attachTerminal(image);
  }

  // Observe the initial activation during attach, before the first input wait.
  awaitInput(job) {
    if(this.extent && !this.usingStandard && !job.userInstructions) {
      let previous;
      this.entry=undefined;
      job.trace=pc=>{
        if(pc>=2000000 && pc<2001080) throw Error('Unexpected #BCI execution');
        if(pc===code.symbols.get('MOUNT') && this.cpu.regs[3]===code.symbols.get('BCINAME'))
          throw Error('Unexpected #BCI mount');
        if(pc===0x200010) {
          this.entry={pc,r0:this.cpu.regs[0]};
          this.caller=previous;
          job.trace=undefined;
        }
        previous=pc;
      };
    }
    return super.awaitInput(job);
  }
}

// A cold login restores the saved build files. A live login retains the Director catalogue.
// Once activated, every record goes straight to the guest SIM2 wait.
export async function bootStudent({files, selection, catalogue},machine) {
  // The selected file alone supplies all program-specific information.
  const item=catalogue.find(([name])=>name===selection[0]);
  if(!machine && (!item || item[1][0]!=='O')) throw Error('Selected BASEFILE missing');
  const live=machine?.retainedBase(selection[0]);
  const stored=live ?? Uint8Array.from(atob(item[1].slice(1)),c=>c.charCodeAt(0));
  const object=stored.subarray(8);
  const header=new DataView(stored.buffer,stored.byteOffset,stored.length);
  if(object.length<48 || object.length>65536 || header.getUint32(0)!==stored.length ||
      stored[4]!==79 || header.getUint32(8)!==object.length || header.getUint32(12)!==16 ||
      header.getUint32(16)<=16 || header.getUint32(16)>=header.getUint32(20) ||
      header.getUint32(20)>object.length-32) throw Error('Invalid private BASEFILE header');
  const site = machine ?? new StudentMachine(16,'GUEST1.TOALBASE');
  const t = residentTerminal(site, object, 'GUEST1', [...(machine ? [] : files),['#SFI',JSON.stringify(selection)]]);
  await t.line('GUEST1');
  const login=await t.line('DEMO');
  if (!login.startsWith('PROCESS STARTED')) throw Error(login);
  const director = t.director;
  const first = await director.scheduled('');
  if (!first.waiting) throw Error(first.message || 'No command prompt');
  return {site, director, first, enter: line => director.continueInput(line)};
}

// SVC 219 has returned to the local login harness. Keep only catalogue
// extents and the Director's seven names for the replacement process.
export async function nextLogin({site,director}) {
  const selection=Array.from({length:7},(_,i)=>director.systemName(i+1));
  site.retainCatalogue(director.process,'GUEST1');
  site.endTerminal(director.process);
  return bootStudent({selection,catalogue:[]},site);
}

export function replacementPending({site,director}) {
  const selected=director.systemName(1);
  return ['NEXTBASE','LASTBASE'].includes(selected) && site.mountedBase!=='GUEST1.'+selected;
}
