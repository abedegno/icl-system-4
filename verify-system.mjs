// Exercise the published terminal with the same host shortcuts trapped as cold boot.
await import('./verify-terminal-boot.mjs');
import assert from 'node:assert/strict';
import { checkDisc } from './verify-system-disc.mjs';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const { Terminal, interpreterCommands, systemCommands, systemSources, systemFile, buildCommands } = await import(
  './docs/terminal.js'
);
const { volume } = await import('./docs/terminal-volume.js');
const sources = Object.fromEntries(
  systemSources.map((name) => [
    name,
    readFileSync(new URL('./docs/' + name.toLowerCase() + '.txt', import.meta.url), 'utf8'),
  ]),
);
assert.equal(
  createHash('sha256').update(sources.MINPERMS).digest('hex'),
  'fa81a78b807779c619c1d6295c22930e7ccd920ec4a3b90b05145f6e6d961f9c',
);
async function login(t) {
  await t.line('GUEST1');
  await t.line('DEMO');
}
function read(t, at, n) {
  const b = Buffer.alloc(n);
  t.system.transfer(t.director.process, at, b);
  return b;
}
// Start with the bootstrap subsystem, compiler and user examples only.
const originalBlocks = volume.blocks;
volume.blocks = originalBlocks.filter(([at]) => ![10232, 10280, 1617920, 1966080].includes(at));
const t = new Terminal();
volume.blocks = originalBlocks;
await login(t);
t.importInterpreterSources();
// A private alias distinguishes the candidate from the running interpreter.
t.director.saveSource('BCIS', t.director.read('BCIS').slice(1).replace('word="DIR"', 'word="CAT"'));
await t.importSystemSources(sources);
const seed = t.director.read('IMP918', true);
for (const cmd of systemCommands) console.log(cmd, await t.line(cmd));
assert.equal(
  createHash('sha256').update(sources.ASSS).digest('hex'),
  'ac41bed927fefff6286522339dbea8e6d022966a41375b1e1de729edd126d3da',
);
const old = t.system;
assert.equal(t.customInterpreter, false);
assert.equal(t.director.command('DIR'), 'FILES');
assert.ok(t.director.read('SYS918', true) === seed, 'Self-compiled file differs from seed');
assert.ok(t.director.read('IMP918', true) === seed, 'User compiler changed');
await t.line('DESTROY IMP918');
const files = t.snapshot(false);
// Remove both old recovery slots and the entire object before assembly.
t.system.transfer(t.director.process, 10184, Buffer.alloc(48), true);
t.system.transfer(t.director.process, 1835008, Buffer.alloc(131072, 0xa5), true);
// Damage only this disposable machine. Neither the old directory entry
// nor any previous POP-2 code may be needed to regenerate the module.
t.system.transfer(t.director.process, 10280, Buffer.alloc(24), true);
t.system.transfer(t.director.process, 1966080, Buffer.alloc(16384, 0xa5), true);
// The running compiler needs its installed environment through the last
// ASSEMBLE. Once SYSGEN is linked, erase the backing file, leaving the
// command's already mapped execution pages alone.
function eraseImpi(machine) {
  machine.system.transfer(machine.director.process, 10232, Buffer.alloc(48), true);
  machine.system.transfer(machine.director.process, 1617920, Buffer.alloc(131072, 0xa5), true);
}
eraseImpi(t);
const runCommand = old.runCommand.bind(old);
let erased = false;
old.runCommand = async (...args) => {
  old.transfer(t.director.process, 1754112, Buffer.alloc(33296, 0xa5), true);
  old.transfer(t.director.process, volume.bciAt, Buffer.alloc(46096, 0xa5), true);
  old.transfer(t.director.process, 1787648, Buffer.alloc(368, 0xa5), true);
  erased = true;
  return runCommand(...args);
};
console.log(await t.bootSystem());
assert.ok(erased);
assert.notEqual(old, t.system);
// The assembler leaves the unpatched image in the terminal staging area.
const assembled = Buffer.alloc(2936);
old.transfer(old.jobs[0], 229376, assembled);
assert.equal(
  createHash('sha256').update(assembled).digest('hex'),
  '5fb40930ffcdd4e8d0a51790947b44bea43b975401fb94b97a6891c750d2a405',
);
assert.ok(t.guestVolume && t.snapshot(false) === files);
assert.equal(t.director.command('CAT'), 'FILES');
const staged = Buffer.alloc(46096);
old.transfer(old.jobs[0],1179648,staged);
const size = staged.readUInt32BE(12) + 16;
assert.ok(size > 16 && size <= staged.length);
assert.ok(read(t,volume.bciAt,size).equals(staged.subarray(0,size)));
assert.ok(t.system.systemPages);
const resident = Buffer.alloc(4096);
old.transfer(old.jobs[0],1100016,resident);
assert.ok(Buffer.from(t.system.systemPages.subarray(0,4096)).equals(resident));
assert.ok(Buffer.from(t.system.systemPages.subarray(4096,4096+Buffer.from(volume.services,'base64').length)).equals(Buffer.from(volume.services,'base64')));
for (const [at, raw] of volume.blocks) {
  if (at === 0 || at === volume.bciAt) continue;
  const expected = Buffer.from(raw, 'base64');
  if (at === 8192) {
    assert.ok(read(t, 10112, 120).equals(expected.subarray(1920)));
    continue;
  }
  // The last unused byte after the counted I#PERM name in the
  // offline compiler record is stale. The generated record is zero padded.
  if (at === 1787648) expected[339] = 0;
  if (at === 1754112) {
    // PACKOBJ discards trailing scratch bytes after counted BASEFILE names.
    const links = 16 + 8704 + 3428 + 464;
    for (const i of [0, 1, 2, 6]) {
      const name = links + 24 * i + 12;
      expected.fill(0, name + 1 + expected[name], name + 9);
    }
  }
  assert.ok(read(t, at, expected.length).equals(expected), 'different system block at ' + at);
}
console.log('Rebuilt all six system files with the old backing files erased. All volume blocks checked.');
const image = t.snapshot();
checkDisc(Terminal, image);
const { impiDirector } = await import('./docs/impi-runtime.js');
assert.deepEqual(t.system.activityDirector, impiDirector.bytes);
// The second generation has no access to any initial system file.
volume.blocks = [];
const second = new Terminal(image);
await login(second);
// Only the generated recovery compiler can now supply the next generation.
for (const cmd of systemCommands) await second.line('DESTROY ' + cmd.split(',')[1]);
for (const cmd of systemCommands) {
  const result = await second.line(cmd);
  assert.match(result, /STATEMENTS COMPILED SUCCESSFULLY/);
  if (cmd.includes('IMP918S')) assert.match(result, /9024 STATEMENTS/);
  console.log('Second build', cmd, result);
}
assert.ok(second.director.read('SYS918', true) === seed, 'Recovery self-build changed');
console.log(await second.bootSystem());
assert.ok(second.snapshot() === image, 'second generation changed');
console.log('Second generation reproduced the entire volume after reload');
// Release the seven source segments before loading unrelated test programs.
await second.line('DESTROY IMP918S');
second.importPop2({
  POP2V11S: readFileSync(new URL('./docs/ecmi05/pop2v11s.txt',import.meta.url),'ascii'),
  POPSET11: readFileSync(new URL('./docs/ecmi05/popset11-reconstructed.txt',import.meta.url),'ascii')
});
assert.match(await second.line('IMP POP2V11S,POP2OBJ'), /2210 STATEMENTS/);
assert.match(await second.line('POP2'), /SETPOP/);
assert.equal(await second.line('rev([1 2 3]) =>'), '** [3 2 1]\n');
await second.line('.END');
console.log('Second-generation #POPBOOT loaded the guest-compiled POP2 object');
assert.ok(read(second, 1617920, 131072).equals(read(t, 1617920, 131072)));
assert.match(await second.line('IMPI'), /IMP Interpreter Version 8d/);
assert.equal(await second.line('WRITE(21*2,2)'), ' 42');
assert.match(await second.line('%ENDOFPROGRAM'), /#CLOSE/);
const caller = readFileSync(new URL('./examples/basefile-call.imp', import.meta.url), 'ascii');
second.system.catalogueRequest = second.director.interpreterObject = () => assert.fail('Host object relay');
for (const [name, example] of [['ADD', 'plus'], ['DOIT', 'caller']]) {
  second.director.saveSource(name, readFileSync(new URL('./examples/imp8-' + example + '.imp', import.meta.url), 'ascii'));
  await second.line('IMP(' + name + ',' + name + 'O,MON)');
}
const loginSlot = second.director.process.record;
await second.line('IMPI(,DOITO)');
assert.equal(second.last.record, loginSlot);
assert.equal(second.last.parent, undefined);
await second.line('%EXTERNALROUTINESPEC DOIT');
assert.equal(await second.line('DOIT'), ' 31 62');
assert.equal(await second.line('DOIT'), ' 33 64');
await second.line('%ENDOFPROGRAM');
assert.equal(second.director.process.record, loginSlot);
console.log('Second-generation IMPI loaded DOITO and ADDO in the login process');
second.director.saveSource('NOTE', 'Edinburgh\n');
second.director.saveSource('SHOWSRC', caller);
await second.line('IMP(SHOWSRC,SHOWOBJ)');
assert.equal(await second.line('RUN SHOWOBJ'), 'First copy\nEdinburgh\nSecond copy\nEdinburgh\n');
console.log('Rebuilt volume ran two compiled calls to BASEFILE LIST');
const trace = readFileSync(new URL('./examples/imp8-trace.in', import.meta.url), 'ascii');
await second.line('IMPI');
for (const line of trace.trimEnd().split('\n')) await second.line(line);
const report = await second.line('VAGRANCY');
assert.match(report, /OUTER +1 +1/);
assert.match(await second.line('VAGRANCY(PROFILE)'), /PROFILE saved/);
assert.equal(second.director.read('PROFILE'), 'S' + report);
assert.ok(second.last.temporary.catalogueWrites > 0);
second.director.saveSource('WRITER', 'SELECTOUTPUT(9)\nWRITE(42,1)\nNEWLINE\nSELECTOUTPUT(0)\n%ENDOFPROGRAM\n');
assert.match(await second.line('IMPIP(WRITER/PROFILE,REPLACE)'), /PROFILE saved/);
assert.equal(await second.line('LIST PROFILE'), ' 42\n');
console.log('Guest VAGRANCY created PROFILE and interpreted IMP replaced it through stream 9');
second.director.saveSource('NOTES', 'LINE 1\n* DIAGNOSTIC\nNEXT\n');
assert.match(await second.line('FAULTS NOTES'), /LINE 1\n\* DIAGNOSTIC/);
assert.match(await second.line('PAGE NOTES'), /NOTES PAGINATED/);
second.director.saveSource('DECK', 'WRITE(42,1)\n%ENDOFPROGRAM\n');
assert.match(await second.line('IMPIP(DECK,1)'), /42[\s\S]*#CLOSE/);
console.log('Rebuilt volume ran FAULTS, PAGE and IMPIP');
// Recompile the four variant units and regenerate the 8e library.
volume.blocks = originalBlocks;
const eightE = new Terminal(files, false, undefined, 'GUEST1', '8e');
await login(eightE);

for (const name of ['SINTS', 'INTSYSS', 'I8EXTS', 'I8LOADS']) {
  const source = readFileSync(new URL('./docs/' + systemFile(name, '8e'), import.meta.url), 'utf8');
  eightE.director.write(name, 'S' + source);
  const cmd = buildCommands('8e').find(c => c.includes(name + ','));
  console.log(cmd, await eightE.line(cmd));
}
eraseImpi(eightE);
await eightE.bootSystem();
assert.equal(Buffer.from(eightE.director.interpreterFile('#IMPIOBJ')).toString('base64'), volume.impi8e);
const sendTo = readFileSync(new URL('./examples/imp8-sendto.in', import.meta.url), 'ascii');
assert.match(await eightE.line('IMPI(/DECLS)'), /Version 8e/);
for (const line of sendTo.trimEnd().split('\n')) await eightE.line(line);
const loaded = await eightE.line('IMPIP(DECLS)');
assert.doesNotMatch(loaded, /FAULT|SYNTAX/);
assert.match(loaded, /RT\/FN\/MAP TWICE/);
await eightE.line('N=20');
await eightE.line('TWICE');
assert.equal(await eightE.line('WRITE(N,1)'), ' 22');
await eightE.line('%ENDOFPROGRAM');
console.log('Rebuilt SINTS 8e volume saved and reloaded two procedures with $SENDTO and IMPIP');
await second.line('DESTROY SYS918');
assert.match(await second.line('IMP SUM,OBJ'), /9 STATEMENTS/);
assert.equal(await second.line('RUN OBJ'), 'Sum of squares = 385');
console.log('Recovery compiler produced a working SUM');
const bad = new Terminal(image);
await login(bad);
await bad.line('RENAME SYS918,SAVED918');
const noRecovery = bad.snapshot();
await assert.rejects(bad.bootSystem(), /Need MINPERMS, CALLO and SYS918/);
assert.ok(bad.snapshot() === noRecovery);
await bad.line('RENAME SAVED918,SYS918');
bad.director.saveSource('UTILITR', 'LPUTbad');
const brokenLibrary = bad.snapshot();
await assert.rejects(bad.bootSystem(), /Check INTPERMS/);
assert.equal(bad.snapshot(), brokenLibrary);
bad.director.saveSource('UTILITR', t.director.read('UTILITR').slice(1));
bad.director.saveSource('PERMRTS', sources.PERMRTS.replace('AD0      L ', 'AD0      BROKEN '));
const brokenPerm = bad.snapshot();
await assert.rejects(bad.bootSystem(), /ASSEMBLY FAILS/);
assert.equal(bad.snapshot(), brokenPerm);
bad.director.saveSource('PERMRTS', sources.PERMRTS);
bad.director.saveSource('POPRTS', sources.POPRTS.replace('ENTRY BALR', 'ENTRY BROKEN'));
const broken = bad.snapshot();
await assert.rejects(bad.bootSystem(), /ASSEMBLY FAILS/);
assert.equal(bad.snapshot(), broken);
bad.director.saveSource('POPRTS', sources.POPRTS);
await bad.line('DESTROY POPLDO');
const missingLoader = bad.snapshot();
await assert.rejects(bad.bootSystem(), /Missing or incompatible POPLDO/);
assert.equal(bad.snapshot(), missingLoader);
bad.director.saveSource('MINPERMS', sources.MINPERMS.replace('B     CPLRERR', 'BROKEN CPLRERR'));
const before = bad.snapshot();
await assert.rejects(
  bad.bootSystem(),
  /ASSEMBLY FAILS/,
);
assert.ok(bad.snapshot() === before);
bad.restoreInterpreter();
assert.ok(!bad.guestVolume && bad.snapshot() === bad.snapshot(false));
console.log('Assembly failure left the mounted volume intact. Packaged system restored.');
