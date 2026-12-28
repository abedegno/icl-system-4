// Build the terminal's read-only system files before publishing the emulator.
// Nothing here is imported by the browser.
import { editorBlock } from './make-ecce.mjs';
import { readFileSync, writeFileSync, appendFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { installBase } from './docs/basefile-install.js';
import { baseDirector, rduFault } from './docs/basefile-director.js';
import { code, runtime, basePort } from './docs/terminal-boot.js';
import { buildMarch } from './imp85.mjs';
import { imp8Sources, loadImp8 } from './imp8.mjs';
import { packImpi, bootstrapPages } from './docs/imp8.js';
import { popAt, popSize, popSlot, impiAt, index, count, segment, windowAt } from './docs/terminal-layout.js';
import { support } from './docs/edinburgh-support.js';
import { popLoader } from './docs/pop2-load.js';
import { popAgency } from './docs/pop2-guest.js';
import { assemble } from './docs/usercode.js';
import { base, origin, linkObject } from './docs/imp-object.js';
import { start, compileArchive, compile918, compilerTask, compilerSeed } from './docs/imp-self.js';
import { images } from './docs/imp-images.js';
import { programMemory, installConsole } from './docs/paged-imp.js';
import { residentImage, loader } from './docs/linkage.js';
import { bciSource } from './docs/bci.js';
import { fileCommands } from './docs/file-commands.js';
import { prepareSource } from './docs/compiler-port.js';
import { packSource, unpackSource, workspace } from './docs/program-file.js';
import { buildSource } from './docs/build-program.js';

const encode = (bytes) => Buffer.from(bytes).toString('base64');
const symbols = Object.fromEntries(code.symbols);
assert.ok(code.bytes.length - symbols.SUPERV <= 4096);
// The resident IMP Director in fileswitch.txt addresses this table directly.
assert.equal(symbols.INFOHEAD, 1116);
assert.equal(symbols.BRIDGE, 332);
assert.equal(65536 + symbols.SYSNAMES - symbols.SUPERV, 66906);
assert.equal(symbols.CHECK220-symbols.SUPERV,1776);
assert.ok(code.bytes.length - symbols.SUPERV <= 2044, 'overlap with multi-user console');
assert.equal(symbols.BOOTED, 1520);
assert.equal(symbols.CMDPAGE, 2704);
const blocks = [[0, encode(code.bytes.slice(0, symbols.SUPERV))]];
const directory = Buffer.alloc(24 * (count + 5));
for (let i = 0; i < count; i++) directory.writeUInt32BE((48 + i) * segment, 24 * i + 20);
// The boot files occupy the gap between MINPERM and the two recovery
// segments. Their headers and payloads are padded to 256-byte boundaries.
let nextFile = Math.ceil((base + 4096) / 256) * 256;
function file(name, number, bytes, limit) {
  assert.ok(bytes.length <= limit && limit + 16 <= segment, name + ' exceeds its boot allocation');
  const entry = (count + number) * 24;
  const at = nextFile;
  nextFile += Math.ceil((limit + 16) / 256) * 256;
  assert.ok(nextFile <= 28 * segment);
  const body = Buffer.alloc(16 + bytes.length);
  body[0] = name.length;
  body.write(name, 1);
  body.copy(directory, entry, 0, 9);
  directory.writeUInt32BE(16, entry + 16);
  directory.writeUInt32BE(at, entry + 20);
  body.writeUInt32BE(bytes.length, 12);
  body.set(bytes, 16);
  blocks.push([at, encode(body)]);
}
const { cpu } = start(
  { sections: Array.from({ length: 5 }, () => new Uint8Array()), links: [] },
  128 * segment,
);
installConsole(cpu.memory);
// Edinburgh DECODE expects a base address. RECODE supplies a code offset.
// Adapt the entry only, retaining the original opcode table and formatter.
const decode = imp8Sources('8d').get('intexts').toString('latin1').split('%SYSTEMROUTINE DECODE')[1]
  .split('!\n\n%SYSTEMINTEGERFN RTINFO')[0];
const recode = compileArchive(Buffer.from('%SYSTEMROUTINE RECODE' + decode
  .replace('S = S&', 'BASE=S-BASE\n          S = S&') + '%ENDOFFILE\n','latin1'));
const decoder = start({sections:Array.from({length:5},()=>new Uint8Array()),links:[]},128*segment).cpu;
assert.ok(recode.sections[1].length <= 256 && recode.sections[0].length + recode.sections[3].length <= 2296);
linkObject(decoder,{...recode,links:recode.links.filter(l=>l.kind!==11)},new Map(),32768,28104,27848);
assert.equal(popAt + popSize, 1982464);
const decoderBytes = decoder.memory.slice(27840,30400);
const { editor, supplement, interactive } = editorBlock(popAt + popSize + decoderBytes.length);
blocks.push([popAt + popSize,encode(Buffer.concat([decoderBytes, editor]))], supplement, interactive);
assert.ok(loader.bytes.length <= 512);
const perm = Buffer.alloc(8704 + 3 * 8192);
perm.set(cpu.memory.subarray(0, 4096));
for (const [from, to] of [
  [0, 6],
  [40, 44],
  [3500, runtime.bytes.length],
])
  perm.set(runtime.bytes.subarray(from, to), from);
perm.set(cpu.memory.subarray(base, base + 4096), 4096);
perm.set(loader.bytes, 8192);
// P2 installs these page pairs after the three variable image transfers.
const environments = [
  programMemory(),
  compilerTask(undefined, true).memory,
  compilerTask(undefined, true, true).memory,
];
environments.forEach((memory, i) => {
  assert.equal(memory.subarray(4096, base).some(Boolean), false);
  assert.equal(memory.subarray(base + 4096).some(Boolean), false);
  perm.set(memory.subarray(0, 4096), 8704 + i * 8192);
  perm.set(memory.subarray(base, base + 4096), 8704 + i * 8192 + 4096);
});
// SYSGEN preserves this tail of the RUN environment with its other port code.
const basefile = workspace(compile918(readFileSync('examples/basefile.imp', 'ascii')));
assert.equal(symbols.OBJVERSION, 1124);
assert.equal(symbols.BASECALL, 3744);
assert.equal(symbols.CHANGES, 1120);
assert.ok(basePort.bytes.length <= 3272);
assert.ok(!perm.subarray(8704 + 3160, 8704 + basePort.bytes.length).some(Boolean));
perm.set(basePort.bytes.subarray(3160), 8704 + 3160);
const startBase = 8704 + 3424;
assert.ok(basefile.length <= 4096 - 3428 && !perm.subarray(startBase, 8704 + 4096).some(Boolean));
perm.writeUInt32BE(basefile.length, startBase);
perm.set(basefile, startBase + 4);
file('#PERM', 0, perm, 33280);

const caller = compile918(`%begin
%dynamicroutinespec BCICALL(%string(255) argument)
BCICALL(string(2048))
%endofprogram`);
const raw = workspace(caller);
const record = caller.links.findIndex((l) => l.name === 'BCICALL' && l.kind === 13);
assert.ok(record >= 0);
const call = Buffer.alloc(8 + raw.length);
call.writeUInt32BE(raw.length, 0);
call.writeUInt32BE(raw.length - 24 * (caller.links.length - record) + 12, 4);
call.set(raw, 8);
file('#CALL', 1, call, 512);

const bci = residentImage(
  {
    ...compile918(bciSource),
    libraries: [fileCommands, prepareSource, packSource, unpackSource, buildSource].map((source) =>
      compile918(source),
    ),
  },
  origin,
  windowAt,
);
assert.ok(bci);
// Like guest BUILD, store the prefix up to the first placement address.
// The bootstrap copies its staged sections into the empty execution area.
const bciEnd = new DataView(bci.buffer, bci.byteOffset).getUint32(loader.symbols.get('INIT')) - origin;
assert.ok(bciEnd > 0 && !bci.subarray(bciEnd).some(Boolean));
file('#BCI', 2, bci.subarray(0, bciEnd), 180 * 256);
const recoveryEntry = (count + 3) * 24;
directory[recoveryEntry] = 7;
directory.write('#IMP918', recoveryEntry + 1);
directory.writeUInt16BE(index + recoveryEntry + 24, recoveryEntry + 10);
directory[recoveryEntry + 15] = 79;
directory.writeUInt32BE(32, recoveryEntry + 16);
directory.writeUInt32BE(28 * segment, recoveryEntry + 20);
directory[recoveryEntry + 24 + 9] = 1;
directory.writeUInt32BE(29 * segment, recoveryEntry + 44);
blocks.push([index, encode(directory)]);
// Supply the guest build with source members, separately from the first pack.
import { impiLoad } from './docs/impi-load.js';
for (const version of ['8d', '8e']) {
  const files = imp8Sources(version);
  const e = version === '8e';
  for (const name of ['sints', 'intsyss', 'intperms', 'intexts', 'neweds', 'pdiags', 'vagrens', 'utilits', 'i8exts', 'i8loads']) {
    const variant = ['sints', 'intsyss', 'i8exts', 'i8loads'].includes(name);
    if (!variant && e) continue;
    const member = name === 'sints' && e ? 'sints8e' : name === 'i8exts' ? (e ? 'impi8e' : 'external') : name;
    const source = name === 'i8loads' ? impiLoad(e, 8) : files.get(member);
    writeFileSync('docs/' + name + (e ? '-8e' : '') + '.txt', source);
  }
}
const library = Buffer.alloc(48);
library[0] = 8;
library.write('#IMPIOBJ', 1);
library.writeUInt16BE(index + directory.length + 24, 10);
library.writeUInt32BE(32, 16);
library.writeUInt32BE(impiAt, 20);
library[33] = 1;
library.writeUInt32BE(impiAt + segment, 44);
const impi = packImpi(loadImp8());
assert.ok(impi.length <= 2 * segment && impiAt + 2 * segment <= base);
blocks.push([index + directory.length, encode(library)], [impiAt, encode(impi)]);
// Prelink only the reconstructed P1 loader, never the POP2 interpreter.
const popSource = popLoader(support.symbols);
assert.ok(popSource.split('\n').every(line => line.length <= 72), 'IMP loader exceeds column 72');
const pop = compile918(popSource);
// The command file contains the P1 entry, loader, service code and MINPERM.
// Only this build knows their internal layout. P2 copies fixed-sized ranges.
assert.ok(symbols.POPEND <= 3000 && symbols.NAMESOUT + 9 === 1301);
assert.ok(popAt + popSize <= origin);
assert.equal(popSlot, index + directory.length + library.length);
const popDirectory = Buffer.alloc(24), module = Buffer.alloc(popSize);
popDirectory[0] = 8;
popDirectory.write('#POPBOOT',1);
popDirectory.copy(module,0,0,9);
popDirectory.writeUInt32BE(16,16);
popDirectory.writeUInt32BE(popAt,20);
module.writeUInt32BE(popSize - 16,12);
const entry = 0x3200, pc = entry + 32, globals = pc + 4096;
const launch = assemble(` BALR 1,0
 LM 10,13,14(1)
 BCR 15,10
 ORG 16
 DC F'${pc}'
 DC F'131072'
 DC F'${base}'
 DC F'${globals}'`);
assert.ok(pop.sections[0].length + pop.sections[3].length <= 4096);
assert.ok(pop.sections[1].length + pop.sections[4].length <= 480);
assert.ok(support.bytes.length <= 3328);
const image = start(pop,8388608).cpu;
linkObject(image,pop,new Map(),131072,pc,globals);
module.set(launch.bytes,256);
module.set(image.memory.subarray(pc,entry+4608),288);
module.set(support.bytes,4864);
module.writeUInt32BE(popAgency,4864+support.symbols.get('AGENT'));
module.set(bootstrapPages(impi),8192);
blocks.push([popSlot,encode(popDirectory)], [popAt,encode(module)]);
const volume = {
  rduFault: encode(rduFault.bytes),
  installBase: encode(installBase.bytes),
  publicBoot: encode(baseDirector.bytes.slice(0, symbols.SUPERV)),
  publicDirector: encode(baseDirector.bytes.slice(symbols.SUPERV)),
  publicNames: baseDirector.symbols.get('SYSNAMES') - symbols.SUPERV,
  consoleNumber: baseDirector.symbols.get('CONSOLENO') - symbols.SUPERV,
  publicClaim: baseDirector.symbols.get('CLAIM') - symbols.SUPERV,
  bciAt: directory.readUInt32BE((count + 2) * 24 + 20),
  blocks,
  impi85: encode(packImpi(buildMarch())),
  impi8e: encode(packImpi(loadImp8('8e'))),
  services: encode(code.bytes.slice(symbols.SUPERV)),
  symbols,
  runtime: Object.fromEntries(runtime.symbols),
};
writeFileSync(
  new URL('docs/terminal-volume.js', import.meta.url),
  '// Generated by make-terminal-volume.mjs\nexport const volume = ' +
    JSON.stringify(volume, null, 2) +
    ';\n',
);

// Format a fresh user volume through the system just built. Only serialise
// directory entries and backing segments. Never snapshot live process state.
const { Director } = await import('./docs/director.js');
const director = new Director();
for (const [name, text] of [
  ['SUM', images.examples.squares],
  ['HELLO', images.examples.hello],
  ['CHECK', images.examples.checksum],
])
  director.saveSource(name, text);
director.saveObject('IMP918', compilerSeed());
const factory = [];
function save(at, n) {
  const buffer = new Uint8Array(n);
  director.system.transfer(director.process, at, buffer);
  const len = buffer.findLastIndex(Boolean) + 1;
  if (len) factory.push([at, encode(buffer.subarray(0, len))]);
}
save(index, count * 24);
for (let i = 0; i < count; i++) save((48 + i) * segment, segment);
writeFileSync(
  new URL('docs/terminal-factory.js', import.meta.url),
  '// Generated by make-terminal-volume.mjs\nexport const factory = ' +
    JSON.stringify(factory, null, 2) +
    ';\n',
);

// Reuse the exact two factory backing segments as a read-only recovery
// compiler. The copies are independent when mounted in the guest.
const dir = Buffer.from(factory[0][1], 'base64');
let slot = dir.indexOf('IMP918') - 1;
assert.ok(slot >= 0 && slot % 24 === 0);
const recovery = [];
for (let i = 0; i < 2; i++) {
  const backing = dir.readUInt32BE(slot + 20);
  const block = factory.findIndex(([address]) => address === backing);
  assert.ok(block > 0);
  recovery.push('[' + (28 + i) * segment + ',factory[' + block + '][1]]');
  slot = dir.readUInt16BE(slot + 10) - index;
}
appendFileSync(
  new URL('docs/terminal-volume.js', import.meta.url),
  "import { factory } from './terminal-factory.js';\nvolume.blocks.push(" +
    recovery.join(',') +
    ');\n',
);
