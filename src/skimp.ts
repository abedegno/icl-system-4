import { fileRequests } from './skimp-fdp.js';
import { readInteger } from './skimp-read.js';
import { reconstruct } from './emas-stream.js';
// ECSC04 teaching compiler and assembler/interpreter. Neither source is edited.
import { compileArchive, start } from './imp-self.js';
import { gla, base, linkObject } from './imp-object.js';
import { systemCode } from './system-code.js';
import { assemble } from './usercode.js';

export const skimpHashes = {
  skimps: '989c6570238ee75a19d03eed4c1724094a547b5405398ce4c8eee34165b02150',
  skimpps: 'd1e3355be0ec569eb0f2da4fa7618e1f00ab4adeda5fba23f77005843dd140dd',
  skimpais: 'd7547ebf7d1cbea4abdeb8bdd3bc366ce5a5d9a7411dcf5db2694e2220aa71ee',
};
type Files = Record<keyof typeof skimpHashes, Uint8Array>;
const runtime = 0x80000, stream1 = 3000000, stream0 = 5000000, output = 6000000;
const skimpO = 4000000, reconstructed = 7000000, terminal = 5100000;
const aiCode = 2200000, aiGlobals = 327680, aiStack = 331776;
const ascii = new TextDecoder();
const encoder = new TextEncoder();
function descriptor(s: string) {
  return [s.length, ...encoder.encode(s)].map(x => x.toString(16).padStart(2,'0')).join('');
}

// Reconstructed batch control and character streams for these two listings.
// Both images are linked before entry. The first P6 closes SKIMPO and
// dispatches SKIMPAIS. The second returns to the standalone stop.
const io = systemCode('skimpIO', ` USING 0,12
EXIT CLI PAGED,0
 BNE PEXIT
 CLI PHASE,2
 BE FINISH
 CLI PHASE,1
 BNE FAIL
 MVC FILEEND(4),3400
 MVC 3400(8),CONSOLE
 MVI PHASE,2
 LM 10,13,AIREGS
 BR 10
FINISH B 40
AIREGS DC F'${aiCode}'
 DC F'${aiStack}'
 DC F'${base}'
 DC F'${aiGlobals}'
CONSOLE DC F'${output}'
 DC F'${output+1000000}'
FILE DC F'${skimpO}'
FILEEND DC F'${skimpO+1000000}'
PHASE DS C
DEFINED DS C
DEFINE CLI PAGED,0
 BNE PDEFINE
 CLI PHASE,2
 BE REOPEN
 CLI DEFINED,1
 BE CREATE
 CLC 64(24,11),SOURCE
 BNE FAIL
 MVI DEFINED,1
 LM 8,9,DECK
 B JOIN
CREATE CLC 64(16,11),DEST
 BNE FAIL
 MVI DEFINED,2
 B BACK
REOPEN CLC 64(16,11),OBJECT
 BNE FAIL
 LM 8,9,FILE
JOIN ST 9,LAST
 L 9,BUFFER
 BAL 14,REBUILD
 ST 9,ENDIN+8
 MVC POS+8(4),BUFFER
 B BACK
SOURCE DC X'${descriptor("STREAM01,SKIMPPS+SKIMPI")}'
DEST DC X'${descriptor("STREAM02,SKIMPO")}'
OBJECT DC X'${descriptor("STREAM01,SKIMPO")}'
DECK DC F'${stream1}'
DECKEND DS F
BUFFER DC F'${reconstructed}'
LAST DS F
${reconstruct}
BACK LM 7,14,28(11)
 BR 15
FAIL SVC 255
IOCP L 7,64(11)
 LA 8,8
 CR 7,8
 BE INPUT
 BH OUTPUT
 LA 8,3
 CR 7,8
 BL SYMBOL
 BNE RAWCH
 NI 71(11),127
 B PUT
RAWCH LA 8,5
 CR 7,8
 BNE FAIL
PUT L 8,3400
 C 8,3404
 BNL FAIL
 MVC 0(1,8),71(11)
 LA 8,1(8)
 ST 8,3400
 B BACK
INPUT L 8,68(11)
 LTR 8,8
 BNE CHOOSE
 CLI PHASE,2
 BNE FAIL
 LM 8,9,DATA
 ST 9,LAST
 L 9,TERM
 BAL 14,REBUILD
 ST 9,ENDIN
 MVC POS(4),TERM
 SR 8,8
CHOOSE LA 7,1
 CR 8,7
 BH FAIL
 SLL 8,3
 ST 8,WHICH
 B BACK
OUTPUT LA 8,9
 CR 7,8
 BNE FAIL
 LA 8,2
 C 8,68(11)
 BNE FAIL
 CLI DEFINED,2
 BNE FAIL
 CLI PHASE,0
 BNE FAIL
 CLI PAGED,1
 BE POUT
 MVC 3400(8),FILE
 MVI PHASE,1
 B BACK
SYMBOL L 8,WHICH
 L 9,POS(8)
 C 9,ENDIN(8)
 BNL FAIL
 SR 1,1
 IC 1,0(9)
 LA 2,1
 CR 7,2
 BNE BACK
 LA 9,1(9)
 ST 9,POS(8)
 B BACK
${readInteger()}
WHICH DS F
POS DS F
ENDIN DS F
 DS 2F
DATA DC F'${stream0}'
DATAEND DS F
TERM DC F'${terminal}'
* The paged login supplies one borrowed input and one optional output.
* An ordinary catalogue text file starts with a count including the S.
PDEFINE CLI PAGED,2
 BE POBJECT
 CLI DEFINED,1
 BE CREATE
 CLC 64(24,11),SOURCE
 BNE FAIL
 MVI DEFINED,1
 LM 8,9,DECK
 ST 9,LAST
 L 9,BUFFER
 BAL 14,REBUILD
 ST 9,APPEND
 MVC REQ+4(9),INPUTKEY
 B PREAD
POBJECT CLC 64(16,11),OBJECT
 BNE FAIL
 MVC APPEND(4),BUFFER
 MVC REQ+4(9),OUTKEY
PREAD MVI REQ+3,7
 BAL 3,FDP
 L 8,VIEW
 CLI 4(8),83
 BNE FAIL
 L 9,0(8)
 A 9,FOUR
 AR 9,8
 ST 9,LAST
 LA 8,5(8)
 L 9,APPEND
 BAL 14,REBUILD
 ST 9,ENDIN+8
 MVC POS+8(4),BUFFER
 MVI REQ+3,2
 BAL 3,FDP
 B BACK
* Create the Director alias and connect the reserved window in mode 3.
POUT MVC REQ+4(9),OUTKEY
 MVI REQ+3,162
 MVI REQ+27,16
 BAL 3,FDP
 MVI REQ+3,1
 MVI REQ+27,3
 XC VIEW(4),VIEW
 BAL 3,FDP
 L 8,VIEW
 MVC 0(16,8),HEADER
 LA 9,16(8)
 ST 9,3400
 A 8,HEADER+8
 ST 8,3404
 MVI PHASE,1
 B BACK
PEXIT CLI PHASE,2
 BE FINISH
 CLI PHASE,1
 BNE FAIL
 L 8,VIEW
 L 9,3400
 SR 9,8
 ST 9,0(8)
 MVI REQ+3,2
 BAL 3,FDP
 MVC 3400(8),CONSOLE
 B FINISH
INPUTKEY DC X'06534B494D50490000'
OUTKEY DC X'06534B494D504F0000'
${fileRequests}
APPEND DS F`);

type ObjectCode = ReturnType<typeof compileArchive>;
function build(compiler: ObjectCode, interpreter: ObjectCode | undefined,
               input: Uint8Array, data: Uint8Array, stage = 0, agency = 0) {
  const entries = new Map([['DEFINE',0],['S#IOCP',0],['S#READ',0]]);
  const {cpu, v} = start(compiler, 8388608, entries, stage ? 0x20000 : 65536);
  if (interpreter) linkObject(cpu, interpreter, entries, aiStack, aiCode, aiGlobals);
  const addr = (name: string) => runtime + io.symbols.get(name)!;
  function bind(obj: typeof compiler, globals: number) {
    for (const link of obj.links) {
      if (link.kind !== 12 || !entries.has(link.name)) continue;
      v.setUint32(globals + link.offset, runtime);
      v.setUint32(globals + link.offset + 8, addr(link.name === 'DEFINE' ? 'DEFINE' : link.name.slice(2)));
    }
  }
  bind(compiler, gla);
  if (interpreter) bind(interpreter, aiGlobals);
  const m = cpu.memory;
  m.set(io.bytes, runtime);
  m.set(input, stream1);
  m.set(data, stream0);
  v.setUint32(addr('DECKEND'), stream1 + input.length);
  v.setUint32(addr('DATAEND'), stream0 + data.length);
  // P6 normally branches to 40. This local exit stub enters the batch control above.
  v.setUint32(base + 24, 0x47f00000 + 3800);
  v.setUint32(3796, runtime);
  m.set(assemble(' L 12,3796\n BC 15,0(12)').bytes, 3800);
  if (stage) {
    m[addr('PAGED')] = stage;
    if (stage === 2) m[addr('PHASE')] = 2;
    v.setUint32(addr('AGENT'), agency);
    v.setUint32(40, 0x0afd0a02);
  }
  return { cpu, v, addr };
}

export function skimpActivity(source: Uint8Array, grammar: Uint8Array, data: Uint8Array,
                              interpret: boolean, agency: number) {
  if (data.length > 4096 || grammar.length > 4096) throw Error('SKIMP stream too large');
  return build(compileArchive(source), undefined, grammar, data, interpret ? 2 : 1, agency).cpu.memory;
}

function execute(compiler: ObjectCode, interpreter: ObjectCode, input: Uint8Array, data: Uint8Array) {
  const {cpu,v,addr} = build(compiler, interpreter, input, data);
  const m = cpu.memory;
  const failure = addr('FAIL');
  while (!cpu.done) {
    if (cpu.steps >= 10000000) throw Error('SKIMP instruction limit');
    if (cpu.pc === failure || cpu.pc === base + 1500)
      throw Error('SKIMP stream error or exhausted input');
    cpu.step();
  }
  function read(from: number, end: number) {
    if (end < from || end > from + 1000000) throw Error('Invalid stream extent');
    return ascii.decode(m.subarray(from, end));
  }
  return {
    raw: read(skimpO, v.getUint32(addr('FILEEND'))),
    listing: read(reconstructed, v.getUint32(addr('ENDIN') + 8)),
    output: read(output, v.getUint32(3400)),
    steps: cpu.steps,
  };
}

export async function verifySkimpFile(key: keyof Files, bytes: Uint8Array) {
  const digest = await crypto.subtle.digest('SHA-256', new Uint8Array(bytes));
  if (Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2,'0')).join('') !== skimpHashes[key])
    throw Error('Unexpected archive bytes for ' + key);
}

export async function verifySkimp(files: Files) {
  for (const key of Object.keys(skimpHashes) as (keyof Files)[]) await verifySkimpFile(key, files[key]);
}

export async function prepareSkimp(files: Files) {
  await verifySkimp(files);
  const compiler = compileArchive(files.skimps);
  const interpreter = compileArchive(files.skimpais);
  const grammar = files.skimpps.slice();
  return (source: string, data = '') => {
    if (source.length > 16000 || data.length > 4096 || /[^\x00-\x7f]/.test(source + data))
      throw Error('Use ASCII text with LF line endings, up to 16000 source and 4096 data characters');
    const deck = new Uint8Array(grammar.length + source.length);
    deck.set(grammar);
    deck.set(encoder.encode(source), grammar.length);
    return execute(compiler, interpreter, deck, encoder.encode(data));
  };
}
