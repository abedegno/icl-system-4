// Build inputs for a paged ASSS job. The code length is ASSS's own
// forward reference, independent of the bootstrap's TypeScript assembler.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { compileArchive, start, compilerTask } from './docs/imp-self.js';
import { file, gla, origin } from './docs/imp-object.js';
import { assemble } from './docs/usercode.js';

const read = name => readFileSync(new URL('./docs/' + name, import.meta.url));
export const decks = ['control', 'dump', 'main', 'dispatch', 'perm', 'loader', 'ipl'];
export function deck(source) {
  // docs/asss.txt requires four header words, all offsets from START.
  // Only ORG changes origin. Machine operands remain as in the input.
  const lines = source.trimEnd().replace(/^\*.*$\n?/gm, "").replace(/^ ORG (\d+)$/gm, ' ORG II+$1');
  return Buffer.from(`GATE START
 DC A(LIMIT-GATE)
 DC F'16'
 DC A(LIMIT-GATE)
 DC A(LIMIT-GATE)
II EQU *
${lines}
LIMIT DS 0D
 END
`);
}

// compilerExit normally selects one of four terminal-specific headers.
// This build uses a zero-GLA, zero-link-data object. R4 is the address
// passed to LPUT(1,...), R9 the output buffer, R12 the PERM address.
// Wrap the ASSS output with the same 48-byte prefix as P2's IMP results.
const done = assemble(` ORG 3884
 C 4,LOWASM
 BC 4,FAIL
 C 4,HIGHASM
 BC 2,FAIL
 L 6,3072(12)
 TM 3075(12),7
 BC 7,FAIL
 L 2,3076(12)
 O 2,3080(12)
 BC 7,FAIL
 LTR 6,6
 BC 12,FAIL
 LA 2,1
 SLL 2,12
 CR 6,2
 BC 2,FAIL
 XC 0(48,9),0(9)
 ST 6,16(9)
 LR 1,6
 LA 1,48(1)
 LA 5,48(9)
 SRL 6,3
 LTR 6,6
 BC 8,FAIL
MOVE MVC 0(8,5),0(4)
 LA 4,8(4)
 LA 5,8(5)
 BCT 6,MOVE
 LA 0,1
 SVC 2
FAIL LA 0,2
 SVC 2
 DS 0F
LOWASM DC F'32784'
HIGHASM DC F'941808'`).bytes;
if (done.length > 4096) throw Error('ASSS exit exceeds low page');

export function installAssembler(data, reference = false) {
  const archive = read('asss.txt');
  if (createHash('sha256').update(archive).digest('hex') !==
      'ac41bed927fefff6286522339dbea8e6d022966a41375b1e1de729edd126d3da')
    throw Error('Unexpected ASSS source');
  if (reference) {
    const ass = compileArchive(archive);
    const { cpu, v } = start(ass, 8000000, new Map([['S#LPUT', 1432]]));
    if (ass.sections[0].length + ass.sections[3].length + origin % 4096 > 5 * 4096)
      throw Error('ASSS text extent');
    v.setUint32(gla + 3072 + 46 * 4, file);
    // Runs with standard compiler registers, workspace, MINPERM and IOCP.
    data(171).set(cpu.memory.subarray(gla, gla + 4096));
    for (let p = 488; p <= 492; p++)
      data(172 + p - 488).set(cpu.memory.subarray(p * 4096, (p + 1) * 4096));
  }
  data(170).set(compilerTask().memory.subarray(0, 4096));
  data(170).set(done.subarray(3884), 3884);
  for (const [i, name] of decks.entries()) {
    const source = deck(read('729' + name + '.uc').toString());
    const page = data(180 + i);
    if (source.length > page.length - 1752) throw Error('ASSS input extent ' + name);
    const view = new DataView(page.buffer, page.byteOffset, page.length);
    view.setUint32(1728, source.length + 24);
    view.setUint32(1732, 24);
    page.fill(0, 1752);
    page.set(source, 1752);
  }
  return decks;
}
