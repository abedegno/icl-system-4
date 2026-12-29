// Only the student trial needs the photographed public record at X'1220'.
// The normal terminal uses this page as a template for cached commands.
import {code} from '../../docs/terminal-boot.js';
import {SharedProgram} from '../../docs/shared-program.js';
import {residentTerminal} from '../../docs/shared-run.js';

class StudentMachine extends SharedProgram {
  attachTerminal(image) {
    if (this.extent) {
      const mem = new DataView(image.space.buffer, image.space.byteOffset);
      const cmd = code.symbols.get('CMDPAGE');
      if (mem.getUint32(cmd) !== 4096) throw Error('Unexpected command template address');
      // The private negative COMREG fixture uses page 0 of segment 176.
      mem.setUint32(cmd, 176 * 65536 + 4096);
      image.space.set(new TextEncoder().encode('\x05LOCAL'), 0x1220 + 64);
    }
    const job=super.attachTerminal(image);
    if(this.extent) job.trace=pc=>{
      if(pc!==0x200010) return;
      this.entry={pc,r0:this.cpu.regs[0]};
      job.trace=undefined;
    };
    return job;
  }
}

// A fresh machine with just the linked subsystem, a source file, a probe object and its index.
// Once activated, every record goes straight to the guest SIM2 wait.
export async function bootStudent({prefix, files, selection, catalogue}) {
  // Read the object selected at logoff. The local linker records travel
  // separately and never occupy the first sixteen bytes of the file.
  const item=catalogue.find(([name])=>name===selection[0]);
  if(!item || item[1][0]!=='O') throw Error('Selected BASEFILE missing');
  const stored=atob(item[1].slice(1));
  const object=stored.slice(8);
  const header=new DataView(Uint8Array.from(stored.slice(0,24),c=>c.charCodeAt(0)).buffer);
  if(object.length<48 || object.length>65536 || header.getUint32(0)!==stored.length ||
      stored[4]!=='O' || header.getUint32(8)!==object.length || header.getUint32(12)!==16 ||
      header.getUint32(16)<=16 || header.getUint32(16)>=header.getUint32(20) ||
      header.getUint32(20)>object.length-32) throw Error('Invalid private BASEFILE header');
  const bci=btoa(atob(prefix)+object);
  const site = new StudentMachine(16,'GUEST1.TOALBASE');
  const t = residentTerminal(site, bci, 'GUEST1', [...files,['#SFI',JSON.stringify(selection)]]);
  await t.line('GUEST1');
  const login=await t.line('DEMO');
  if (!login.startsWith('PROCESS STARTED')) throw Error(login);
  const director = t.director;
  const first = await director.scheduled('');
  if (!first.waiting) throw Error(first.message || 'No command prompt');
  return {site, director, first, enter: line => director.continueInput(line)};
}
