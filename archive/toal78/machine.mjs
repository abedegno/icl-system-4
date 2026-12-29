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
    return super.attachTerminal(image);
  }
}

// A fresh machine with just the linked subsystem, a source file, a probe object and its index.
// Once activated, every record goes straight to the guest SIM2 wait.
export async function bootStudent({bci, files}) {
  const site = new StudentMachine(16);
  const t = residentTerminal(site, bci, 'GUEST1', files);
  await t.line('GUEST1');
  await t.line('DEMO');
  const director = t.director;
  const first = await director.scheduled('');
  if (!first.waiting) throw Error(first.message || 'No command prompt');
  return {site, director, first, enter: line => director.continueInput(line)};
}
