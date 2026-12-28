import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { loadImp8 } from './imp8.mjs';
import { imp8Session } from './docs/imp8.js';
import { Machine } from './docs/machine.js';
import { assemble } from './docs/usercode.js';

const build = loadImp8();
const { image } = build;
test('INTPERMS header, all 34 entry branches and executable boundary', () => {
  const view = new DataView(image.bytes.buffer);
  const header = [0, 4, 8, 12].map((i) => view.getUint32(i));
  assert.deepEqual(header, [1696, 16, 1544, 1632]);
  assert.equal(image.symbols.get('USERGLA'), header[0]);
  assert.equal(image.instructions.length, 382);
  for (let n = 0; n < 34; n++) {
    const p = 16 + n * 4;
    assert.equal(image.symbols.get('P' + n), p);
    assert.equal(view.getUint16(p), 0x47f0);
    assert.equal(view.getUint16(p + 2) >>> 12, 12);
    assert.ok(image.instructions.includes(16 + (view.getUint16(p + 2) & 4095)));
  }
  // Local regression fingerprint, not an original object checksum.
  assert.equal(
    createHash('sha256').update(image.bytes.subarray(0, header[0])).digest('hex'),
    '2636065b0b78049877a163086ee639d11bd3ae73ec813241413db3b59439623d',
  );
});

test('INTPERMS P12 runs real powers including DDR for negative exponents', () => {
  for (const [power, result] of [
    [-3, 0x4020000000000000n],
    [0, 0x4110000000000000n],
    [3, 0x4180000000000000n],
  ]) {
    const cpu = new Machine(image);
    cpu.pc = image.symbols.get('P12');
    cpu.regs[12] = 16;
    cpu.regs[13] = image.symbols.get('USERGLA');
    cpu.regs[15] = image.codeEnd;
    cpu.fp[1] = 0x4120000000000000n;
    cpu.regs[2] = power;
    while (!cpu.done && cpu.steps < 100) cpu.step();
    assert.ok(cpu.done);
    assert.equal(cpu.fp[1], result);
  }
});

test('CL is unsigned and ED rejects unimplemented patterns', () => {
  const cpu = new Machine(assemble(' CL 1,512\n ED 520(4),530'));
  cpu.regs[1] = -1;
  cpu.step();
  assert.equal(cpu.cc, 2);
  assert.throws(() => cpu.step(), /Unsupported ED pattern/);
});

test('original IMPI command runs SINTS, creates executable code and returns to #CLOSE', () => {
  const session = imp8Session(build);
  assert.deepEqual(session.run(), {
    output: '\x07\n\n   IMP Interpreter Version 8d\n\n',
    prompt: '   %BEGIN\r\n   :',
    done: false,
  });
  assert.equal(session.run('%INTEGER I\n').output, '');
  assert.equal(session.run('I=6\n').output, '');
  assert.equal(session.run('WRITE(I**2,2)\n').output, ' 36');
  assert.equal(session.run("NEWLINE\nPRINTSTRING('DONE')\n").output, '\nDONE');
  assert.deepEqual(session.run('%ENDOFPROGRAM\n'), { output: '#CLOSE\n', prompt: '', done: true });
  assert.ok(session.stats.generatedSteps > 0 && session.stats.permSteps > 0);
  for (const n of [0, 11, 23]) assert.ok(session.stats.vectors.has(n));
});

test('SINTS numbers stored statements and defers execution until %REPEAT', () => {
  const { run, stats } = imp8Session(build);
  run();
  assert.equal(run('%INTEGER I\n%CYCLE I=1,1,3\n').prompt, '  2:');
  assert.deepEqual(run('PRINTSYMBOL(64+I)\n'), { output: '', prompt: '  3:', done: false });
  assert.equal(run('%REPEAT\n').output, 'ABC');
  assert.ok(stats.vectors.has(10));
  assert.ok(run('%ENDOFPROGRAM\n').done);
});

test('runtime array, retained routine and recovery after a rejected statement', () => {
  const { run, stats } = imp8Session(build);
  run();
  assert.match(run('THIS IS NOT IMP\n').output, /NAME NOT DECLARED/);
  assert.equal(run('%INTEGERARRAY A(1:3)\nA(1)=7\nWRITE(A(1),1)\n').output, ' 7');
  for (const n of [1, 18, 27]) assert.ok(stats.vectors.has(n));
  assert.equal(run("%ROUTINE SAY\nPRINTSTRING('HELLO')\n%END\n").output, '\n');
  assert.equal(run('SAY\nSAY\n').output, 'HELLOHELLO');
  assert.ok(run('%ENDOFPROGRAM\n').done);
});

test('array and cycle storage leave the low MINPERM vectors intact', () => {
  const { read, run, stats } = imp8Session(build);
  run();
  const before = read(0, 64);
  const text = readFileSync(new URL('examples/imp8.in', import.meta.url), 'ascii');
  const result = run(text.split('%ENDOFPROGRAM')[0]);
  assert.equal(result.output, 'SQUARES  1  4  9\n');
  assert.deepEqual(read(0, 64), before);
  assert.ok(run('%ENDOFPROGRAM\n').done);
  assert.deepEqual(stats.fileRequests, [5, 162, 1, 3]);
});

test('short operands preserve the low half and the guard digit survives cancellation', () => {
  const cpu = new Machine(assemble(' LE 2,512\n AE 2,516\n CE 2,520\n STE 2,524'));
  const v = new DataView(cpu.memory.buffer);
  cpu.fp[1] = 0xdeadbeefn;
  cpu.cc = 3;
  v.setUint32(512, 0x41100000); // 1
  v.setUint32(516, 0xc0ffffff); // -(1 - 16**-6)
  v.setUint32(520, 0x3b100000); // 16**-6
  cpu.step();
  assert.equal(cpu.cc, 3);
  assert.equal(cpu.fp[1], 0x41100000deadbeefn);
  cpu.step();
  assert.equal(cpu.cc, 2);
  assert.equal(cpu.fp[1], 0x3b100000deadbeefn);
  cpu.step();
  assert.equal(cpu.cc, 0);
  cpu.step();
  assert.equal(v.getUint32(524), 0x3b100000);
  assert.equal(cpu.fp[1], 0x3b100000deadbeefn);
  assert.throws(() => new Machine(assemble(' LE 2,513')).step(), /Unaligned/);
});

test('both REAL and LONGREAL expressions reach INTPERMS P12', () => {
  for (const type of ['REAL', 'LONGREAL']) {
    const { run, stats } = imp8Session(build);
    const result = run('%' + type + ' R\nR=2.0\nWRITE(INT(R**3),2)\n%ENDOFPROGRAM\n');
    assert.ok(result.output.endsWith('  8#CLOSE\n'));
    assert.ok(stats.vectors.has(12));
  }
});

import { Terminal } from './docs/terminal.js';
import { impiAt } from './docs/terminal-layout.js';
import { openImpi, packImpi } from './docs/imp8.js';

async function login(sints = '8d') {
  const t = new Terminal(undefined, false, undefined, 'GUEST1', sints);
  await t.line('GUEST1');
  await t.line('DEMO');
  return t;
}

test('guest resolves IMPI and connects the installed system file read-only', async () => {
  const t = await login();
  const before = t.snapshot();
  const d = t.director;
  assert.notEqual(d.call(169, '#IMPIOBJ', '', 3), 0);
  assert.deepEqual(d.interpreterFile('#IMPIOBJ'), packImpi(build));
  assert.match(await t.line('impi()'), /IMP Interpreter Version 8d/);
  assert.deepEqual(d.calls.slice(-3), [242, 169, 170]);
  assert.match(t.prompt, /%BEGIN/);
  let result = '';
  for (const line of readFileSync('examples/imp8.in', 'ascii').trimEnd().split('\n'))
    result += await t.line(line);
  assert.match(result, /SQUARES  1  4  9\n#CLOSE/);
  assert.equal(t.prompt, ':');
  assert.equal(t.snapshot(), before);
  assert.doesNotMatch(await t.line('FILES'), /IMPIOBJ/);
  await assert.rejects(t.line('IMPI(12)'), /at most one character/);
  assert.match(await t.line('IMPI(9)'), /Version 8d/);
  assert.match(await t.line('%ENDOFPROGRAM'), /#CLOSE/);
});

test('original IMPI sets INTSIZE before IIGEN requests its work file', () => {
  const file = packImpi(build);
  for (const [argument, pages] of [
    ['', 40],
    ['1', 56],
    ['9', 184],
  ]) {
    const session = openImpi(file, argument);
    assert.match(session.run('WRITE(42,2)\n%ENDOFPROGRAM\n').output, /42#CLOSE/);
    assert.equal(session.stats.workPages, pages);
  }
});

test('guest export lookup and load depend on the mounted bytes', async () => {
  const t = await login();
  const d = t.director;
  const overwrite = (offset, bytes) =>
    t.system.transfer(d.process, impiAt + offset, Uint8Array.from(bytes), true);
  overwrite(5, [88]);
  await assert.rejects(t.line('IMPI'), /Unknown command/);
  overwrite(5, [73]);
  overwrite(0, [0, 0, 0, 1]);
  await assert.rejects(t.line('IMPI'), /Invalid IMPI file length/);
  assert.equal(t.phase, 'command');
  assert.match(await t.line('LIST SUM'), /INTEGER/i);
});

test('a user external takes precedence over the system library', async () => {
  const t = await login();
  for (const line of [
    'NEW LIB',
    '%externalroutine impi(%string(255) s)',
    'printstring(s)',
    '%end',
    '%endoffile',
    '.END',
    'IMP LIB,LIBOBJ',
  ])
    await t.line(line);
  assert.equal(await t.line('IMPI(local)'), 'local');
  await t.line('DESTROY LIBOBJ');
  assert.match(await t.line('IMPI'), /Version 8d/);
  assert.match(await t.line('%ENDOFPROGRAM'), /#CLOSE/);
});

import { TimeShare } from './docs/timeshare.js';
test('P1 reaches each Director section through its own relocation base and frame', async () => {
  const system = new TimeShare(256, 12, 16);
  const t = new Terminal(undefined, false, system);
  await t.line('GUEST1');
  await t.line('DEMO');
  const { cpu } = system;
  const { paging } = cpu;
  const touch = paging.touch;
  const sections = new Map();
  paging.touch = (address, write) => {
    touch(address, write);
    const frame = address >>> 12;
    if (cpu.state === 1 && (frame === 6 || frame === 8)) {
      const base = paging.relocation;
      if (sections.get(base) !== frame) sections.set(base, frame);
    }
  };
  await t.line('IMPI');
  assert.deepEqual([...sections], [[0x10000, 6], [0x810000, 8]]);
  await t.line('%ENDOFPROGRAM');
  sections.clear();
  await t.line('FILES');
  assert.deepEqual([...sections], [[0x10000, 6]]);
});

test('IMPI entry preserves the login page tables and cached console frames', async () => {
  const system = new TimeShare(256, 12, 16);
  const t = new Terminal(undefined, false, system);
  await t.line('GUEST1');
  await t.line('DEMO');
  const owner = t.director.process;
  const file = t.director.interpreterFile('#IMPIOBJ');
  const memory = owner.memory;
  const root = system.cpu.scratch[0];
  const before = system.frames.map(f => f?.page);
  assert.ok(before.some(p => p !== undefined));
  // Watch actual writes from the command subsystem through replacement.
  const dirty = system.frames.filter(f => f?.dirty).map(({ page }) => {
    const bytes = new Uint8Array(4096);
    system.transfer(owner, page * 4096, bytes);
    return { page, bytes };
  });
  const saved = owner.terminal.slice();
  const session = openImpi(file, '', system, owner);
  assert.deepEqual(system.frames.map(f => f?.page), before);
  assert.strictEqual(session.job.memory, memory);
  assert.strictEqual(owner.terminal.buffer, memory.buffer);
  assert.strictEqual(session.job.terminal.buffer, memory.buffer);
  assert.equal(owner.terminal.byteOffset, 0x10000);
  assert.equal(session.job.terminal.byteOffset, 0x810000);
  session.run();
  assert.deepEqual(owner.terminal, saved);
  const evicted = dirty.filter(({ page }) =>
    !system.frames.some(f => f?.job === owner && f.page === page));
  assert.ok(evicted.length > 0);
  for (const { page, bytes } of evicted) {
    const at = page * 4096;
    assert.deepEqual(system.storage.portPage(owner, at, false) ?? memory.subarray(at, at + 4096), bytes);
  }
  assert.equal(system.cpu.scratch[0], root);
  assert.ok(session.run('%ENDOFPROGRAM\n').done);
  assert.strictEqual(owner.memory, memory);
  assert.equal(system.cpu.scratch[0], root);
});

test('paged IMPI sleeps on the guest queue and survives pressure on twelve frames', async () => {
  const system = new TimeShare(256, 12, 16);
  const terminal = new Terminal(undefined, false, system);
  await terminal.line('GUEST1');
  await terminal.line('DEMO');
  const owner = terminal.director.process;
  const { record, id } = owner;
  const count = system.jobs.length;
  const relocation = () => new DataView(system.cpu.memory.buffer).getUint32(record + 12) & 0xfff000;
  assert.equal(relocation(), 0x10000);
  await terminal.line('IMPI');
  const activity = terminal.last;
  assert.strictEqual(system.jobs[id - 1], owner);
  assert.equal(relocation(), 0x810000);
  assert.equal(activity.parent, undefined);
  assert.equal(activity.activityOwner, owner);
  assert.equal(activity.id, id);
  assert.equal(activity.record, record);
  assert.equal(system.jobs.length, count);
  assert.equal(activity.status, 'input');
  assert.equal(owner.status, 'activity');
  assert.equal(system.cpu.memory[record + 125], 3);
  assert.equal(activity.calls, 7);
  assert.deepEqual(system.runQueue, []);
  await assert.rejects(terminal.line('£'), /ASCII/);
  assert.equal(terminal.phase, 'impi');
  let out = '';
  for (const line of readFileSync('examples/imp8.in', 'ascii').trimEnd().split('\n')) {
    out += await terminal.line(line);
    if (activity.status === 'input') assert.equal(activity.record, record);
  }
  assert.match(out, /SQUARES  1  4  9\n#CLOSE/);
  assert.ok(activity.clock > 0 && activity.waits > 0 && activity.evictions > 0 && activity.writebacks > 0);
  assert.ok(activity.inputWaits > 10);
  assert.equal(activity.status, 'finished');
  assert.equal(activity.record, 0);
  assert.equal(owner.status, 'input');
  assert.equal(owner.record, record);
  assert.equal(relocation(), 0x10000);
  assert.equal(system.jobs[id - 1], owner);
  assert.equal(system.frames.some(f => f?.job === activity), false);
  assert.equal(system.storage.pending, 0);
  assert.match(await terminal.line('JOBS'), /IMPI\s+finished/);
});

test('operator cancellation returns from IMPI to the login process', async () => {
  const t = await login();
  for (const line of ['IMPI', '%INTEGER I', 'I=0', '%CYCLE', 'I=I+1']) await t.line(line);
  const job = t.last;
  const memory = t.director.process.memory;
  const pending = t.line('%REPEAT');
  t.stop();
  await assert.rejects(pending, /Process stopped/);
  assert.strictEqual(t.director.process.memory, memory);
  assert.equal(job.status, 'cancelled');
  assert.equal(job.temporary.allocated, 0);
  assert.equal(t.director.process.status, 'input');
  assert.equal(t.prompt, ':');
  assert.match(await t.line('IMPI'), /Version 8d/);
  assert.match(await t.line('%ENDOFPROGRAM'), /#CLOSE/);
});

import { impiFile, impiEntry } from './docs/impi-load.js';
import { impiRuntime, impiStackEnd } from './docs/impi-runtime.js';
import { loader } from './docs/linkage.js';

test('P1 reads the original records and binds RUN through DYNAMIC on first call', () => {
  const file = packImpi(build),
    s = openImpi(file);
  const trace = s.job.trace;
  const seen = new Set();
  s.job.trace = (pc) => {
    trace(pc);
    if (pc === impiEntry || pc === impiEntry + loader.symbols.get('BIND')) seen.add(pc);
  };
  assert.ok(!s.job.memory.subarray(0x200000, 0x210000).some(Boolean));
  assert.ok(!s.job.memory.subarray(0x180000, 0x180600).some(Boolean));
  assert.match(s.run().output, /Version 8d/);
  assert.equal(seen.size, 2);
  assert.deepEqual(s.read(impiFile, impiEntry - impiFile), file.slice(0, impiEntry - impiFile));
  const word = (at) => new DataView(s.read(at, 4).buffer).getUint32(0);
  const link = (module, kind, name) =>
    build.objects[module].object.links.find((l) => l.kind === kind && l.name === name).offset;
  assert.equal(word(0x52000 + link(1, 13, 'RUN') + 8), 0x60000 + impiRuntime.symbols.get('RUN'));
  assert.equal(word(0x50000 + link(0, 15, 'INTSIZE')), 0x52000 + link(1, 14, 'INTSIZE'));
  assert.equal(word(0x180000 + 1544 + 24 + 12), 0x220000 + link(1, 11, 'S#I8IOCP'));
  assert.ok(s.run('%ENDOFPROGRAM\n').done);
});

test('P1 rejects an invalid LPUT kind and a cyclic PERM chain before entry', () => {
  for (const broken of ['kind', 'loop']) {
    const file = packImpi(build),
      v = new DataView(file.buffer);
    const perm = 4376 + v.getUint32(4368);
    if (broken === 'kind') {
      const first =
        perm + 1696 + 24 + build.objects[0].object.sections.reduce((n, a) => n + a.length, 0);
      v.setUint32(first, 99);
    } else v.setUint32(perm + 1544 + 24, 24);
    const s = openImpi(file);
    assert.throws(() => s.run(), /Supervisor request rejected/);
    assert.equal(s.job.status, 'failed');
    assert.equal(s.job.calls, 0);
    assert.equal(s.job.temporary.allocated, 0);
  }
});

test('Director maps the exact II#CODE extent through synchronous and drum-backed page turns', () => {
  for (const drum of [0, 3]) {
    const system = new TimeShare(512, 12, drum);
    const s = imp8Session(build, '', system);
    s.run();
    const disk = s.job.temporary;
    const dir = new DataView(s.job.terminal.buffer);
    const head = 2048 + 48;
    assert.equal(Buffer.from(s.job.terminal.subarray(head + 1, head + 8)).toString(), 'II#CODE');
    assert.equal(dir.getUint32(head + 16), 40);
    assert.equal(dir.getUint8(head + 15), 3);
    assert.equal(dir.getUint16(head + 10), 2048 + 24);
    assert.equal(dir.getUint16(2048 + 24 + 10), 2048);
    assert.equal(disk.offset(0x400000), 3 * 65536);
    assert.equal(disk.offset(0x420000), 65536);
    assert.throws(() => s.read(0x400000 + 40 * 4096, 1), /Outside connected file/);
    const at = 0x400000 + 40 * 4096 - 4;
    const data = Uint8Array.of(1, 2, 3, 4);
    system.transfer(s.job, at, data, true);
    assert.deepEqual(s.read(at, 4), data);
    assert.equal(new DataView(s.job.memory.buffer).getUint32(at), 0);
    assert.equal(s.run('%INTEGER I\nI=19\nWRITE(I,1)\n').output, ' 19');
    assert.ok(disk.allocated > 0 && disk.writes > 0 && disk.reads > 0);
    assert.ok(s.run('%ENDOFPROGRAM\n').done);
    assert.equal(s.job.calls, 12); // Includes connection, growth and release of the stack.
    assert.equal(disk.pages, 0);
    assert.equal(disk.allocated, 0);
    assert.deepEqual(s.stats.fileRequests, [5, 162, 1, 3]);
    for (let i = 2048; i < 2048 + 12 * 24; i += 24) assert.equal(dir.getUint8(i + 9), 0);
  }
});

import { compileArchive } from './docs/imp-self.js';

// Exercise the preserved FDP and IIGEN routines with extra calls before RUN.
// Only the test copy of IMPI's entry routine changes.
// Leave the optional routine's space for the extra INTSYSS instructions.
let fileCallBuild;
function withFileCalls(calls) {
  const build = fileCallBuild ??= loadImp8('8d', { external: null });
  const [, off, n] = readFileSync('impi-members.tsv', 'utf8')
    .split('\n')
    .find((l) => l.includes('/intsyss.txt'))
    .split('\t');
  const original = readFileSync('archive/impis.txt')
    .subarray(+off, +off + +n)
    .toString('latin1');
  const marker = '          RUN(INT OWNER.DOT.OBJECT)';
  assert.ok(original.includes(marker));
  const object = compileArchive(Buffer.from(original.replace(marker, calls + marker), 'latin1'));
  return {
    ...build,
    objects: build.objects.map((o) => (o.name === 'intsyss' ? { ...o, object } : o)),
  };
}

test('IIGEN reconnects and promotes a resized work file without losing dirty pages', () => {
  const probe = withFileCalls(`
 MON HEX ADDR=1
 IIGEN('II#DATA',MON HEX ADDR,FLAG)
 INTEGER(MON HEX ADDR)=12345
 MON HEX ADDR=33
 IIGEN('II#DATA',MON HEX ADDR,FLAG)
 INTEGER(MON HEX ADDR+131072)=9876
 FDP(171,'II#DATA',2,0,FLAG)
 MON HEX ADDR=33
 IIGEN('II#DATA',MON HEX ADDR,FLAG)
 INTEGER(MON HEX ADDR)=INTEGER(MON HEX ADDR)+1
 FDP(6,'II#DATA',-32,ADDR(MON HEX ADDR),FLAG)
 FDP(6,'II#DATA',32,ADDR(MON HEX ADDR),FLAG)
 FDP(171,'II#DATA',2,0,FLAG)
`);
  for (const drum of [0, 3]) {
    const s = imp8Session(probe, '', new TimeShare(512, 12, drum));
    s.run();
    const word = (at) => new DataView(s.read(at, 4).buffer).getUint32(0);
    assert.deepEqual(
      s.stats.fileRequests,
      [5, 162, 1, 5, 2, 6, 1, 171, 5, 171, 6, 6, 171, 5, 162, 1],
    );
    assert.equal(word(0x400000), 12346);
    assert.equal(word(0x420000), 0);
    assert.throws(() => s.system.transfer(s.job, 0x400000, Uint8Array.of(1), true), /Read-only/);
    assert.equal(s.job.temporary.pages, 73);
    assert.equal(s.run('WRITE(19,1)\n').output, ' 19');
    assert.ok(s.run('%ENDOFPROGRAM\n').done);
    assert.equal(s.job.temporary.allocated, 0);
  }
});

test('connected growth requires a gap and shared read refuses promotion', () => {
  const s = imp8Session(
    withFileCalls(`
 MON HEX ADDR=16
 IIGEN('A',MON HEX ADDR,FLAG)
 MON HEX ADDR=1
 IIGEN('AB',MON HEX ADDR,FLAG)
 FDP(6,'A',1,ADDR(MON HEX ADDR),FLAG)
 INTEGER(5000000)=FLAG
 FDP(2,'A',0,0,FLAG)
 FDP(7,'A',0,ADDR(MON HEX ADDR),FLAG)
 FDP(171,'A',3,0,FLAG)
 INTEGER(5000004)=FLAG
 FDP(5,'A',5000008,0,FLAG)
 FDP(2,'AB',0,0,FLAG)
 FDP(6,'AB',191,ADDR(MON HEX ADDR),FLAG)
 INTEGER(5000024)=FLAG
`),
  );
  s.run();
  const v = new DataView(s.read(5000000, 28).buffer);
  assert.deepEqual(
    Array.from({ length: 7 }, (_, i) => v.getUint32(i * 4)),
    [7, 3, 64, 16, 6, 1, 2],
  );
  assert.equal(s.job.temporary.pages, 56);
  assert.ok(s.run('%ENDOFPROGRAM\n').done);
});

test('P1 cannot store through an existing read-only mapping', () => {
  const s = imp8Session(
    withFileCalls(`
 MON HEX ADDR=1
 IIGEN('TEST',MON HEX ADDR,FLAG)
 INTEGER(MON HEX ADDR)=1234
 FDP(171,'TEST',2,0,FLAG)
 INTEGER(MON HEX ADDR)=4321
`),
  );
  assert.throws(() => s.run(), /Read-only/);
  assert.equal(s.job.status, 'failed');
  assert.equal(s.job.temporary.allocated, 0);
});

test('a different file can reuse a segment while the disconnected file retains its bytes', () => {
  const probe = withFileCalls(`
 MON HEX ADDR=1
 IIGEN('FIRST',MON HEX ADDR,FLAG)
 INTEGER(MON HEX ADDR)=4444
 FDP(2,'FIRST',0,0,FLAG)
 MON HEX ADDR=1
 IIGEN('SECOND',MON HEX ADDR,FLAG)
 INTEGER(5000000)=INTEGER(MON HEX ADDR)
 INTEGER(MON HEX ADDR)=5555
 MON HEX ADDR=1
 IIGEN('FIRST',MON HEX ADDR,FLAG)
 MON HEX ADDR=0
 FDP(1,'FIRST',3,ADDR(MON HEX ADDR),FLAG)
 INTEGER(5000004)=FLAG
 INTEGER(5000008)=MON HEX ADDR
`);
  for (const drum of [0, 3]) {
    const s = imp8Session(probe, '', new TimeShare(512, 12, drum));
    s.run();
    const word = (at) => new DataView(s.read(at, 4).buffer).getUint32(0);
    assert.equal(word(5000000), 0);
    assert.equal(word(5000004), 5);
    assert.equal(word(5000008), 0x410000);
    assert.equal(word(0x400000), 5555);
    assert.equal(word(0x410000), 4444);
    assert.ok(s.run('%ENDOFPROGRAM\n').done);
  }
});

test('unmodified SINTS opens II#DATA and writes the trace directory beside II#CODE', () => {
  const s = imp8Session(build);
  s.run();
  for (const line of ['$TRACE ON', '%ROUTINE ADD', 'WRITE(3,1)', '%END', '$TRACE OFF'])
    assert.equal(s.run(line + '\n').output.trim(), '');
  assert.deepEqual(s.stats.fileRequests, [5, 162, 1, 5, 162, 1]);
  assert.equal(s.job.temporary.pages, 40 + 64);
  const slot = 2048 + 6 * 24;
  const dir = new DataView(s.job.terminal.buffer);
  assert.equal(Buffer.from(s.job.terminal.slice(slot + 1, slot + 8)).toString(), 'II#DATA');
  const at = dir.getUint8(slot + 14) << 16;
  const file = Buffer.from(s.read(at, 16 + 128 * 9));
  assert.equal(file.readUInt32BE(0), file.length);
  assert.equal(file.readUInt32BE(12), file.length);
  assert.equal(file.subarray(16 + 9, 16 + 13).toString(), '\x03ADD');
  assert.ok(s.run('%ENDOFPROGRAM\n').done);
  assert.equal(s.job.temporary.allocated, 0);
});

import { impiDirector } from './docs/impi-runtime.js';
import { instructionNs, meterAt } from './docs/meter.js';

test('4/75 METER clock reproduces the published transfer samples', () => {
  assert.equal(instructionNs(0x90, 0x4b), 6130);
  assert.equal(instructionNs(0xd2, 15), 12090);
  assert.equal(instructionNs(0x18, 0), 800);
  assert.equal(impiDirector.symbols.get('MSECS'), meterAt);
  assert.equal(impiDirector.symbols.get('TURNS') % 8, 0);
});

test('INTPERMS P33 writes nested entry and exit records from Director METER replies', () => {
  for (const drum of [0, 3]) {
    const system = new TimeShare(512, 12, drum);
    const s = imp8Session(build, '', system);
    s.run();
    const replies = [];
    const trace = s.job.trace;
    const ret = 65536 + impiDirector.symbols.get('RETURN');
    s.job.trace = (pc) => {
      trace(pc);
      const fp = system.cpu.fp;
      if (pc === ret && fp[0] === 0x00d6000000000000n)
        replies.push([
          Number(fp[1] & 0xffffffffn),
          Number(fp[2] >> 32n),
          Number(fp[2] & 0xffffffffn),
          Number(fp[3] & 0xffffffffn),
        ]);
    };
    for (const line of [
      '$TRACE ON',
      '%ROUTINE ADD',
      'WRITE(3,1)',
      '%END',
      '%ROUTINE OUTER',
      'ADD',
      '%END',
    ])
      assert.equal(s.run(line + '\n').output.trim(), '');
    assert.equal(s.run('OUTER\n').output, ' 3');
    assert.ok(s.stats.vectors.has(33));
    assert.equal(replies.length, 4);
    const paused = s.job.cpuNs;
    const other = imp8Session(build, '', system);
    other.run();
    assert.ok(other.run('%ENDOFPROGRAM\n').done);
    assert.equal(s.job.cpuNs, paused);
    s.run('$TRACE OFF\n');
    const at = s.job.terminal[2048 + 6 * 24 + 14] << 16;
    const file = Buffer.from(s.read(at, 1200));
    assert.equal(file.readUInt32BE(0), 1200);
    assert.equal(file.readUInt32BE(12), 1168);
    assert.equal(file.subarray(25, 29).toString(), '\x03ADD');
    assert.equal(file.subarray(34, 40).toString(), '\x05OUTER');
    for (const [i, [ms, turns, pages, mirror]] of replies.entries()) {
      const offset = 1168 + i * 8;
      assert.equal(pages, 112 + 54);
      assert.equal(mirror, turns);
      assert.ok(ms > 0 && turns > 0);
      if (i) assert.ok(ms >= replies[i - 1][0] && turns >= replies[i - 1][1]);
      assert.equal(file.readUInt32BE(offset), ms + (i < 2 ? 0x80000000 : 0));
      assert.equal(file[offset + 4], [2, 1, 1, 2][i]);
      assert.equal(file.readUIntBE(offset + 5, 3), turns & 0xffffff);
    }
    assert.ok(s.run('%ENDOFPROGRAM\n').done);
  }
});

test('RTMON preserves integer and real function results across the exit SVC', () => {
  const s = imp8Session(build);
  s.run();
  s.run('$TRACE ON\n%INTEGERFN ANSWER\n%RESULT=42\n%END\n');
  assert.equal(s.run('WRITE(ANSWER,1)\n').output, ' 42');
  s.run('%REALFN HALF\n%RESULT=0.5\n%END\n');
  assert.equal(s.run('WRITE(7,1)%IF HALF=0.5\n').output, ' 7');
  assert.ok(s.stats.vectors.has(33));
  s.run('$TRACE OFF\n');
  assert.ok(s.run('%ENDOFPROGRAM\n').done);
});

const traceLines = readFileSync(new URL('examples/imp8-trace.in', import.meta.url), 'ascii')
  .trimEnd()
  .split('\n');

test('VAGRENS runs in a new P1 against the detached II#DATA chain', () => {
  const file = packImpi(build);
  const analyser = build.objects[5];
  assert.equal(analyser.name, 'vagrens');
  assert.equal(analyser.statements, 124);
  for (const drum of [0, 3]) {
    const system = new TimeShare(512, 12, drum);
    const s = openImpi(file, '', system);
    s.run();
    for (const line of traceLines.slice(0, -1)) s.run(line + '\n');
    const bytes = Buffer.from(s.read(0x430000, 1200));
    const turns = bytes.readUIntBE(1189, 3) - bytes.readUIntBE(1181, 3);
    const ms = Math.max(
      0,
      bytes.readUInt32BE(1184) - (bytes.readUInt32BE(1176) & 0x7fffffff) - turns * 2 - 4,
    );
    assert.ok(s.run('%ENDOFPROGRAM\n').done);
    assert.equal(s.job.status, 'finished');
    assert.equal(s.job.memory.length, 0);
    assert.equal(s.job.temporary.allocated, 0);
    const v = openImpi(file, '', system, undefined, 'VAGRANCY');
    let entered = false;
    const entry = 0x2a0000 + analyser.object.links.find((l) => l.name === 'VAGRANCY').offset;
    v.job.trace = (pc) => {
      if (pc === entry) entered = true;
    };
    const result = v.run();
    assert.ok(entered && result.done);
    assert.deepEqual(v.stats.fileRequests, [1]);
    assert.match(result.output, /ANTI-VAGRANCY AIDS FOR USERS MK.1/);
    const fields = result.output
      .split('\n')
      .find((line) => line.startsWith('ADD '))
      .split(/ +/);
    assert.deepEqual(fields.slice(0, 7), [
      'ADD',
      '1',
      '1',
      String(ms),
      String(turns),
      ms.toFixed(3),
      turns.toFixed(3),
    ]);
    assert.match(result.output, /OUTER +1 +1 /);
    assert.equal(v.job.temporary.allocated, 0);
    const named = openImpi(file, 'R', system, undefined, 'VAGRANCY');
    const written = named.run();
    assert.equal(written.output, '');
    assert.deepEqual(written.report, { name: 'R', text: result.output });
    assert.deepEqual(named.stats.fileRequests, [1, 162, 1]);
  }
});

test('guest VAGRANCY resolves from the mounted library and reopens only its own trace', async () => {
  const t = await login();
  assert.match(await t.line('VAGRANCY'), /CONNECT FAIL +II#DATA +3/);
  for (const line of ['IMPI', ...traceLines]) await t.line(line);
  const report = await t.line('VAGRANCY');
  assert.match(report, /ADD +1 +1 /);
  assert.equal(t.last.name, 'VAGRANCY');
  assert.equal(t.last.status, 'finished');
  assert.equal(await t.line('VAGRANCY'), report);
  assert.equal(await t.line('VAGRANCY(.TT)'), report);
  await assert.rejects(t.line('VAGRANCY(TOOLONG12)'), /one to eight/);
  assert.match(await (await login()).line('VAGRANCY'), /CONNECT FAIL +II#DATA +3/);
  for (const line of ['IMPI', '$TRACE ON', '%INTEGER I', 'I=0', '%CYCLE', 'I=I+1'])
    await t.line(line);
  const pending = t.line('%REPEAT');
  t.stop();
  await assert.rejects(pending, /Process stopped/);
  assert.equal(await t.line('VAGRANCY'), report);
});

test('VAGRANCY stream 9 produces the same text in a new catalogue file after reload', async () => {
  const t = await login();
  assert.match(await t.line('VAGRANCY(MISSING)'), /CONNECT FAIL +II#DATA +3/);
  assert.ok(!t.director.files().includes('MISSING'));
  for (const line of ['IMPI', ...traceLines]) await t.line(line);
  const output = await t.line('VAGRANCY');
  const before = t.revision;
  assert.match(await t.line('VAGRANCY(profile1)'), /PROFILE1 saved/i);
  assert.equal(t.revision, before + 1);
  assert.equal(t.director.read('PROFILE1'), 'S' + output);
  const saved = t.snapshot();
  await assert.rejects(t.line('VAGRANCY(PROFILE1)'), /already exists/);
  await assert.rejects(t.line('VAGRANCY(IMP918)'), /already exists/);
  assert.equal(t.snapshot(), saved);
  const again = new Terminal(saved);
  await again.line('GUEST1');
  await again.line('DEMO');
  assert.equal(again.director.read('PROFILE1'), 'S' + output);
  assert.match(await again.line('LIST PROFILE1'), /OUTER +1 +1/);
  assert.match(await again.line('VAGRANCY'), /CONNECT FAIL +II#DATA +3/);
});

test('UTILITS reads shared text on ST01 and returns from printer ST02 to the console', () => {
  const file = packImpi(build);
  assert.equal(build.objects[6].name, 'utilits');
  assert.equal(build.objects[6].statements, 135);
  const source = 'FIRST\n* ERROR\n* DETAIL\nGOOD\nLAST\n* AGAIN';
  const faults = openImpi(file, 'LOG', undefined, undefined, 'FAULTS', source);
  const result = faults.run();
  assert.ok(result.done);
  assert.equal(result.output, 'FIRST\n* ERROR\n* DETAIL\nLAST\n* AGAIN\n\x07\n');
  assert.deepEqual(faults.stats.fileRequests, [7]);
  const text = 'TEST\n'.repeat(61);
  const page = openImpi(file, 'LOG', undefined, undefined, 'PAGE', text);
  const printed = page.run();
  assert.equal(printed.output, 'LOG PAGINATED\n');
  assert.equal(printed.printer, '\f\n' + 'TEST\n'.repeat(60) + '\f\nTEST\n');
  assert.deepEqual(page.stats.fileRequests, [7]);

  // PAGE issues NEWPAGE before the READCH that discovers EOF on an exact boundary.
  const full = 'TEST\n'.repeat(60);
  const boundary = openImpi(file, 'LOG', undefined, undefined, 'PAGE', full);
  assert.equal(boundary.run().printer, '\f\n' + full + '\f\n');
});

test('IMPIP resolves the optional parameter and closes ST78 at ENDOFFILE', () => {
  const file = packImpi(build);
  const s = openImpi(
    file,
    'DEMO,1',
    new TimeShare(512, 12, 3),
    undefined,
    'IMPIP',
    'WRITE(42,1)\n%ENDOFFILE\n',
  );
  const seen = new Set(),
    trace = s.job.trace;
  s.job.trace = (pc) => {
    trace(pc);
    if (pc === 1750112 || pc === 1750116) seen.add(pc);
  };
  const loaded = s.run();
  assert.match(loaded.output, / 42/);
  assert.equal(loaded.done, false);
  assert.equal(s.stats.workPages, 56);
  assert.equal(seen.size, 2);
  assert.deepEqual(s.stats.fileRequests, [7, 5, 162, 1, 2]);
  assert.equal(s.job.temporary.pages, 56);
  assert.equal(s.run('WRITE(7,1)\n').output, ' 7');
  assert.ok(s.run('%ENDOFPROGRAM\n').done);
});

test('mounted FAULTS, PAGE and IMPIP commands consume terminal text without modifying it', async () => {
  const t = await login();
  for (const line of [
    'NEW SAMPLE',
    'ABC',
    '* ERROR',
    '* DETAILS',
    'NEXT',
    '.END',
    'NEW PROG',
    'WRITE(42,1)',
    '%ENDOFPROGRAM',
    '.END',
  ])
    await t.line(line);
  const before = t.snapshot();
  assert.equal(await t.line('FAULTS(SAMPLE)'), 'ABC\n* ERROR\n* DETAILS\n\x07\n');
  assert.match(await t.line('PAGE SAMPLE'), /^\f\nABC[\s\S]*SAMPLE PAGINATED/);
  assert.match(await t.line('IMPIP(PROG,1)'), / 42[\s\S]*#CLOSE/);
  await assert.rejects(t.line('PAGE IMP918'), /text file/);
  await assert.rejects(t.line('FAULTS(NOTHERE)'), /not found/i);
  assert.equal(t.snapshot(), before);
});

test('PAGE faults in a fragmented catalogue file without copying text into the child', async () => {
  const t = new Terminal(undefined, false, new TimeShare(2048, 12, 8));
  await t.line('GUEST1');
  await t.line('DEMO');
  const d = t.director;
  d.saveSource('LOG', 'initial');
  d.saveSource('GAP', 'not part of LOG');
  const source = 'A'.repeat(65531) + 'SECOND';
  d.saveSource('LOG', source);
  const { extents } = d.streamInput('LOG');
  assert.equal(extents.length, 2);
  assert.ok(Math.abs(extents[0] - extents[1]) > 65536);
  const read = d.read;
  d.read = () => assert.fail('unexpected text transfer');
  const output = await t.line('PAGE(LOG)');
  d.read = read;
  assert.ok(output === '\f\n' + source + '\n\nLOG PAGINATED\n', output.slice(-50));
  assert.ok(t.last.temporary.catalogueReads >= 17);
  assert.deepEqual(d.calls.slice(-4), [242, 172, 169, 170]);
  assert.equal(d.read('LOG'), 'S' + source);
  assert.equal(d.read('GAP'), 'Snot part of LOG');
});

test('child input refuses a cyclic catalogue chain before creating a process', async () => {
  const t = await login();
  const d = t.director;
  d.saveSource('CYCLE', 'N'.repeat(65536));
  const { extents } = d.streamInput('CYCLE');
  const slot = 8192 + (extents[0] / 65536 - 48) * 24;
  const link = new Uint8Array(2);
  new DataView(link.buffer).setUint16(0, slot);
  t.system.transfer(d.process, slot + 10, link, true);
  const jobs = t.system.jobs.length;
  await assert.rejects(t.line('PAGE(CYCLE)'), /Invalid continuation/);
  assert.equal(t.system.jobs.length, jobs);
  assert.equal(d.process.status, 'input');
});

test('early ENDOFFILE reads only the first and last catalogue pages, both read-only', async () => {
  const t = await login();
  t.director.saveSource('EARLY', 'WRITE(81,1)\n%ENDOFFILE\n' + 'X'.repeat(100000) + '\n');
  const [first, second] = t.director.streamInput('EARLY').extents;
  const page = t.system.cataloguePage.bind(t.system);
  const seen = new Set();
  t.system.cataloguePage = (child, at) => {
    seen.add(at);
    assert.throws(() => child.temporary.offset(0x400000, true), /Read-only/);
    assert.throws(() => child.temporary.page(0x400000, true), /Read-only/);
    return page(child, at);
  };
  assert.match(await t.line('IMPIP(EARLY)'), / 81/);
  assert.deepEqual(seen, new Set([first, second + 8 * 4096]));
  assert.match(await t.line('%ENDOFPROGRAM'), /#CLOSE/);
});

test('VAGRANCY creates and replaces text through the guest without terminal save or readback', async () => {
  const t = await login();
  for (const line of ['IMPI', ...traceLines]) await t.line(line);
  const report = await t.line('VAGRANCY');
  const d = t.director;
  d.saveSource('STALE', 'old\n');
  const read = d.read.bind(d);
  d.saveSource = d.write = d.read = () => assert.fail('host text transfer');
  for (const [command, name] of [
    ['VAGRANCY(NEWLOG)', 'NEWLOG'],
    ['VAGRANCY(STALE,REPLACE)', 'STALE'],
  ]) {
    assert.equal(await t.line(command), name + ' saved');
    assert.ok(t.last.temporary.catalogueWrites > 0);
    assert.equal(read(name), 'S' + report);
    assert.equal(d.fileInfo(name).segment, 0);
  }
  await assert.rejects(t.line('VAGRANCY(IMP918,REPLACE)'), /text file/);
});

test('a file-fed IMP program writes multiple pages on stream 9 under paging pressure', async () => {
  for (const drum of [0, 8]) {
    const t = new Terminal(undefined, false, new TimeShare(2048, 12, drum));
    await t.line('GUEST1');
    await t.line('DEMO');
    const deck = [
      '%INTEGER I',
      'SELECTOUTPUT(9)',
      '%CYCLE I=1,1,500',
      "PRINTSTRING('ABCDEFGHIJ')",
      'NEWLINE',
      '%REPEAT',
      'SELECTOUTPUT(0)',
      '%ENDOFPROGRAM',
      '',
    ].join('\n');
    t.director.saveSource('DECK', deck);
    assert.match(await t.line('IMPIP(DECK/OUT)'), /OUT saved/);
    assert.ok(t.last.temporary.catalogueWrites >= 2);
    assert.equal(t.director.read('OUT'), 'S' + 'ABCDEFGHIJ\n'.repeat(500));
    assert.equal(t.director.read('DECK'), 'S' + deck);
    await assert.rejects(t.line('IMPIP(DECK/DECK,REPLACE)'), /must differ/);
  }
});

test('unused output, invalid launch and cancellation release the parent mode-3 connection', async () => {
  const t = await login();
  t.director.saveSource('KEEP', 'original\n');
  const before = t.snapshot();
  await assert.rejects(t.line('IMPI(12/TEMP)'), /at most one/);
  assert.equal(t.snapshot(), before);
  assert.match(await t.line('VAGRANCY(KEEP,REPLACE)'), /CONNECT FAIL/);
  assert.equal(t.snapshot(), before);
  for (const name of ['TEMP', 'KEEP,REPLACE']) {
    for (const line of [
      'IMPI(/' + name + ')',
      '%INTEGER I',
      'SELECTOUTPUT(9)',
      'WRITE(22,1)',
      '%CYCLE I=1,1,100000',
      'WRITE(I,1)',
    ])
      await t.line(line);
    const running = t.line('%REPEAT');
    t.stop();
    await assert.rejects(running, /Process stopped/);
    assert.equal(t.snapshot(), before);
  }
});

test('overflow after dirty page eviction leaves the previous catalogue file intact', async () => {
  const t = new Terminal(undefined, false, new TimeShare(2048, 12, 3));
  await t.line('GUEST1');
  await t.line('DEMO');
  t.director.saveSource('KEEP', 'old\n');
  const deck = [
    '%INTEGER I',
    'SELECTOUTPUT(9)',
    '%CYCLE I=1,1,700',
    "PRINTSTRING('" + 'X'.repeat(100) + "')",
    '%REPEAT',
    'SELECTOUTPUT(0)',
    '%ENDOFPROGRAM',
    '',
  ];
  t.director.saveSource('BIG', deck.join('\n'));
  await assert.rejects(t.line('IMPIP(BIG/KEEP,REPLACE)'), /Supervisor request rejected/);
  assert.ok(t.last.temporary.catalogueWrites > 1);
  assert.equal(t.director.read('KEEP'), 'Sold\n');
  assert.equal(t.director.fileInfo('KEEP').segment, 0);
});

test('plain SINTS reproduces the truncated ST7 name before CLEAR', () => {
  const s = openImpi(packImpi(build));
  s.run();
  const cpu = s.system.cpu;
  const trace = s.job.trace;
  let stream, scratch;
  s.job.trace = (pc) => {
    trace(pc);
    if (pc !== 393216 + impiRuntime.symbols.get('CLEAR')) return;
    const bytes = (at) => Array.from({ length: 5 }, (_, i) => cpu.paging.read(at + i));
    stream = bytes(cpu.regs[11] + 64);
    scratch = bytes(cpu.regs[8] + 76);
  };
  assert.throws(() => s.run('$SENDTO DECLS\n'), /Supervisor request rejected/);
  assert.deepEqual(scratch, [4, 83, 84, 55, 57]);
  assert.deepEqual(stream, [4, 83, 84, 55, 0]);
});

test('8e SENDTO reloads after cold start with every SINTS instruction intact', async () => {
  const t = await login('8e');
  const before = t.director.interpreterFile('#IMPIOBJ');
  const emitted = loadImp8('8e').objects[0].object.sections[0];
  assert.equal(emitted.length, 64200);
  function verifyCode() {
    const bytes = new Uint8Array(emitted.length);
    t.system.transfer(t.last, 0x200000, bytes);
    assert.deepEqual(bytes, emitted);
  }
  assert.match(await t.line('IMPI'), /Version 8e/);
  verifyCode();
  await assert.rejects(t.line('$SENDTO DECLS'), /Reserve the file/);
  await t.line('%ENDOFPROGRAM');
  await t.line('IMPI(/DECLS)');
  verifyCode();
  await assert.rejects(t.line('$SENDTO WRONG'), /reserved DECLS/);
  const deck = readFileSync('examples/imp8-sendto.in', 'ascii').trimEnd().split('\n');
  for (const line of deck.slice(0, -2)) await t.line(line);
  assert.match(await t.line(deck.at(-2)), /2 procedures output to file DECLS/);
  verifyCode();
  assert.ok(t.last.temporary.catalogueWrites > 0);
  assert.match(await t.line(deck.at(-1)), /DECLS saved/);
  assert.deepEqual(t.director.interpreterFile('#IMPIOBJ'), before);
  const saved = t.snapshot();
  const again = new Terminal(saved, false, undefined, 'GUEST1', '8e');
  await again.line('GUEST1');
  await again.line('DEMO');
  const raw = await again.line('LIST DECLS');
  assert.match(
    raw,
    /^\n%INTEGER N\n\n%ROUTINE ADD\nN=N\+1\n%END\n\x00\n+%ROUTINE TWICE\nADD\nADD\n%END\n\x00\n+%ENDOFFILE\n\n$/,
  );
  assert.ok((await again.line('PAGE DECLS')).includes(raw));
  const loaded = await again.line('IMPIP(DECLS)');
  assert.match(loaded, /RT\/FN\/MAP ADD[\s\S]+RT\/FN\/MAP TWICE/);
  assert.doesNotMatch(loaded, /SYNTAX|FAULT/);
  await again.line('N=20');
  await again.line('TWICE');
  assert.equal(await again.line('WRITE(N,1)'), ' 22');
  await again.line('%ENDOFPROGRAM');
});

test('8d retains its short move even with a reserved output', async () => {
  const t = await login();
  await t.line('IMPI(/DECLS)');
  const length = new Uint8Array(1);
  t.system.transfer(t.last, 0x20e1fb, length);
  assert.equal(length[0], 3);
  await assert.rejects(t.line('$SENDTO DECLS'), /8e volume/);
  await t.line('%ENDOFPROGRAM');
  assert.ok(!t.director.files().includes('DECLS'));
});

test('8e links the guest services, reaches the archived IIGEN and stacks signals via AGENCY', () => {
  const eightE = loadImp8('8e');
  const file = packImpi(eightE);
  const s = openImpi(file, '1');
  const entries = new Map();
  for (const m of [1, 7]) {
    for (const link of eightE.objects[m].object.links) {
      if (link.kind === 11) entries.set(0x200000 + m * 131072 + link.offset, link.name);
    }
  }
  const trace = s.job.trace;
  const calls = [];
  const signals = [];
  s.job.trace = (pc) => {
    trace(pc);
    if (entries.has(pc)) calls.push(entries.get(pc));
    if (pc === 393216 + impiRuntime.symbols.get('SIGNAL')) {
      const cpu = s.system.cpu;
      signals.push(cpu.paging.read(cpu.regs[1] + 3));
    }
  };
  assert.match(s.run().output, /Version 8e/);
  assert.equal(s.stats.workPages, 56);
  assert.deepEqual(s.stats.fileRequests, [5, 162, 1]);
  assert.deepEqual(calls.slice(0, 3), ['IMPI', 'S#IGBYTE', 'S#IIGEN']);
  assert.ok(calls.includes('S#LOAD'));
  assert.ok(calls.includes('S#SIGNAL'));
  assert.deepEqual(signals, [1]);
  assert.equal(s.run('%EXTRINSICINTEGER INTSIZE\nWRITE(INTSIZE,1)\n').output, ' 32');
  assert.equal(s.run('%EXTERNALROUTINESPEC HEX(%INTEGER N)\nHEX(45)\n').output, '0000002D');
  assert.match(s.run('%EXTERNALROUTINESPEC REG9\n').output, /cannot load REG9/);
  assert.match(s.run('%EXTRINSICINTEGER BRIEF\n').output, /cannot load BRIEF/);
  assert.match(s.run('%EXTERNALROUTINESPEC ABSENT\n').output, /cannot load ABSENT/);
  assert.match(s.run('WRITE(8,1)\n%ENDOFPROGRAM\n').output, / 8#CLOSE/);
  // DCONT and SET ERROR each install a handler. STOP removes one.
  assert.deepEqual(signals, [1, 0, 0, 1]);
  assert.deepEqual(s.stats.fileRequests, [5, 162, 1, 3]);
  for (const [arg, pages] of [['', 40], ['9', 184]]) {
    const session = openImpi(file, arg);
    assert.ok(session.run('WRITE(42,1)\n%ENDOFPROGRAM\n').done);
    assert.equal(session.stats.workPages, pages);
  }
});

test('Director 218 copies eight 48-byte environments and reports overflow and underflow', () => {
  const probe = withFileCalls(`
 SIGNAL(1,0,0,FLAG)
 %CYCLE MON HEX ADDR=1,1,9
 INTEGER(499712)=MON HEX ADDR
 INTEGER(499756)=100+MON HEX ADDR
 SIGNAL(0,499712,0,FLAG)
 %REPEAT
 SIGNAL(6,0,0,FLAG)
 SIGNAL(1,0,0,FLAG)
 SIGNAL(1,1,0,FLAG)
 SIGNAL(1,0,0,FLAG)
`);
  const s = imp8Session(probe);
  const replies = [];
  const trace = s.job.trace;
  const ret = 65536 + impiDirector.symbols.get('RETURN');
  s.job.trace = (pc) => {
    trace(pc);
    const fp = s.system.cpu.fp;
    if (pc === ret && fp[0] === 0x00da000000000000n)
      replies.push([Number(fp[2] >> 32n), Number(fp[3] & 0xffffffffn)]);
  };
  assert.match(s.run().output, /Version 8d/);
  const dir = new DataView(s.job.terminal.buffer, s.job.terminal.byteOffset);
  const base = impiDirector.symbols.get('ENVS');
  for (let i = 0; i < 8; i++) {
    assert.equal(dir.getInt32(base + 48*i), i+1);
    assert.equal(dir.getInt32(base + 48*i + 44), i+101);
  }
  assert.deepEqual(replies.slice(0,14), [
    [0,1], ...Array.from({length:8}, (_, i) => [i+1,0]),
    [8,1], [8,0], [7,0], [0,0], [0,1],
  ]);
});

test('8e LOAD consults the current index before children, depth first before BASE', () => {
  const build = loadImp8('8e');
  const root = 3407872, user = root + 4096, base = user + 8192;
  for (const page of [base, user, root]) {
    const s = imp8Session(build);
    assert.match(s.run().output, /Version 8e/);
    // Add a conflicting file association for HEX. BASE comes after the
    // nested interpreter index. USER and the dummy head precede it.
    const bytes = s.read(page, 4096);
    const view = new DataView(bytes.buffer, bytes.byteOffset);
    const n = view.getUint32(0);
    assert.ok(n < 126);
    view.setUint32(0, n + 1);
    bytes.set(Buffer.from('\x03HEX'), 64 + n*32);
    bytes.set(Buffer.from('\x08BASEFILE'), 76 + n*32);
    s.system.transfer(s.job, page, bytes, true);
    const result = s.run('%EXTERNALROUTINESPEC HEX(%INTEGER N)\n').output;
    if (page === base) assert.equal(s.run('HEX(45)\n').output, '0000002D');
    else assert.match(result, /cannot load HEX/);
  }
});

// Drive service 218 from paged P1. The first instruction at each handler
// records the delivered GPRs before the test can disturb any of them.
function signalProbe(ep, stacked = true, instruction = '') {
  const system = new TimeShare(64, 12, 3);
  const program = new Uint8Array(8388608);
  const view = new DataView(program.buffer);
  const put = (at, words) => words.forEach((x, i) => view.setUint32(at + 4*i, x));
  const registers = Array.from({ length: 16 }, (_, i) => 0x23000000 + i);
  put(512, registers);
  const environment = n => [...registers.slice(4, 15).map(x => x + 100*n), 0x3400 + n*256];
  put(640, environment(0));
  put(704, environment(1));
  const request = (at, op, parm, extra, dump) => {
    put(at, [0xda0000, 0, 0, op, parm, extra, dump, 0]);
    return ` LD 0,${at}
 LD 2,${at+8}
 LD 4,${at+16}
 LD 6,${at+24}
 LM 0,15,512
 SPM 0
 SVC 254
`;
  };
  const push = request(128, 0, 640, 0, 2048) + request(160, 0, 704, 0, 2304);
  const call = instruction || request(192, ep, ep === 5 ? 640 : 240, 123, 0);
  const start = assemble((stacked ? push : '') + call + ' SVC 2');
  program.set(start.bytes, 0x3200);
  for (let n = 0; n < 2; n++) {
    const at = 1024 + n*128;
    const save = ` STM 0,15,${at}
 STD 0,${at+64}
 STD 2,${at+72}
 STD 4,${at+80}
 STD 6,${at+88}
 SVC 253
`;
    program.set(assemble(save + request(224, 4, 0, 0, 0) + ' SVC 2').bytes, environment(n)[11]);
  }
  const job = system.interactive('SIGNAL', { program, director: impiDirector.bytes });
  const drain = () => {
    while (job.status === 'ready') assert.ok(system.runSlice());
    return job.status;
  };
  const words = (at, count) => {
    const b = new Uint8Array(4*count);
    system.transfer(job, at, b);
    return Array.from({length: count}, (_, i) => new DataView(b.buffer).getUint32(i*4));
  };
  const levels = () => new DataView(job.terminal.buffer).getUint32(impiDirector.symbols.get('LEVELS'));
  return { job, system, drain, words, levels, registers, environment, pc: 0x3200 + start.bytes.length - 2 };
}

test('218 EP 2 delivers the top frame and EP 4 repeats at the next level', () => {
  const p = signalProbe(2);
  assert.equal(p.drain(), 'input');
  assert.equal(p.levels(), 1);
  const clear = Array(8).fill(0);
  assert.deepEqual(p.words(1152, 24), [0,2304,240,123,...p.environment(1),...clear]);
  assert.deepEqual(p.words(2304, 26), [240,0x63000000+p.pc,...p.registers,...p.words(192,8)]);
  p.system.resumeTerminal(p.job);
  assert.equal(p.drain(), 'input');
  assert.equal(p.levels(), 0);
  assert.deepEqual(p.words(1024, 24), [0,2304,240,123,...p.environment(0),...clear]);
  assert.deepEqual(p.words(2048,26), Array(26).fill(0));
  p.system.resumeTerminal(p.job);
  assert.equal(p.drain(), 'finished');
});

test('218 EP 3 goes directly to level one, EP 5 switches without popping', () => {
  for (const ep of [3,5]) {
    const p = signalProbe(ep);
    assert.equal(p.drain(), 'input');
    assert.equal(p.levels(), ep === 3 ? 0 : 2);
    const args = ep === 3 ? [0,2304,240,123] : [0,0,0,0];
    assert.deepEqual(p.words(1024,24), [...args,...p.environment(0),...Array(8).fill(0)]);
    assert.deepEqual(p.words(1152,24), Array(24).fill(0));
    if (ep === 5) assert.deepEqual(p.words(2304,26), Array(26).fill(0));
  }
  for (const ep of [2,3,4]) assert.equal(signalProbe(ep, false).drain(), 'finished');
});

test('archived 8d and 8e recover from $CANCEL and $RESTART via Director 218', () => {
  for (const version of ['8d', '8e']) {
    const s = imp8Session(version === '8d' ? build : loadImp8(version));
    const trace = s.job.trace;
    const delivered = [];
    s.job.trace = pc => {
      trace(pc);
      if (pc === 65536 + impiDirector.symbols.get('RESTORE'))
        delivered.push(s.system.cpu.paging.read(65536 + impiDirector.symbols.get('LASTWT') + 3));
    };
    const banner = new RegExp('Interpreter Version ' + version);
    assert.match(s.run().output, banner);
    s.run('%INTEGER N\nN=20\n');
    assert.match(s.run('$CANCEL\n').output, /\*\* CANCEL \*\*/);
    assert.equal(s.run('WRITE(42,1)\n').output, ' 42');
    assert.match(s.run('$RESTART\n').output, banner);
    assert.equal(s.run('WRITE(6*7,1)\n').output, ' 42');
    assert.deepEqual(delivered, [244, 240]);
    assert.ok(s.run('%ENDOFPROGRAM\n').done);
  }
});

test('processor division traps recover via archived IMP monitors on both versions', () => {
  for (const version of ['8d', '8e']) {
    const image = version === '8d' ? build : loadImp8(version);
    const s = imp8Session(image);
    const trace = s.job.trace;
    const hits = [];
    const monitor = new Map();
    image.objects.forEach(({object}, m) => {
      for (const l of object.links) if (l.kind === 11 && ['S#I8DIAG','S#ERMESS','S#MDIAG'].includes(l.name))
        // ERMESS calls the local I8DIAG body after its external entry instruction.
        monitor.set(0x200000 + m*131072 + l.offset + (l.name === 'S#I8DIAG' ? 4 : 0), l.name);
    });
    s.job.trace = pc => {
      trace(pc);
      if (s.system.cpu.interruptWeight === 104) hits.push('divide');
      if (monitor.has(pc)) hits.push(monitor.get(pc));
    };
    s.run('%INTEGER N\nN=0\n');
    for (const expr of ['WRITE(42//N,1)', 'PRINT(42/N,1,1)']) {
      hits.length = 0;
      const out = s.run(expr + '\n').output;
      assert.match(out, /DIVIDE ERROR[\s\S]+MONITOR ENTERED FROM BASIC LEVEL/);
      assert.match(out, /LOCAL VARIABLES\s+N = 0/);
      assert.deepEqual(hits, version === '8d' ? ['divide','S#I8DIAG'] :
        ['divide','S#MDIAG','S#ERMESS','S#I8DIAG']);
      const dump = 393216 + impiRuntime.symbols.get('SIGDUMP');
      const v = new DataView(s.read(dump, 104).buffer);
      assert.equal(v.getUint32(0), 104);
      const pc = v.getUint32(4);
      const op = s.read((pc & 0xffffff) - (pc >>> 30)*2, 1)[0];
      assert.ok([0x1d,0x5d,0x2d,0x3d,0x6d,0x7d].includes(op), op.toString(16));
      assert.equal(new DataView(s.job.terminal.buffer).getUint32(impiDirector.symbols.get('LEVELS')), 2);
    }
    assert.equal(s.run('WRITE(42,1)\n').output, ' 42');
    assert.ok(s.run('%ENDOFPROGRAM\n').done);
  }
});

test('operator Q, H and A enter the guest during a running loop', async () => {
  for (const key of ['Q','H','A']) {
    const s = imp8Session(build);
    s.run('%INTEGER N\nN=0\n%CYCLE\nN=N+1\n');
    const levels = [];
    const trace = s.job.trace;
    s.job.trace = pc => {
      trace(pc);
      if (pc === 65536 + impiDirector.symbols.get('RESTORE'))
        levels.push(s.system.cpu.paging.read(65536 + impiDirector.symbols.get('LEVELS') + 3));
    };
    let issued = false;
    const result = await s.exchange('%REPEAT\n', async job => {
      while (job.status === 'ready') {
        assert.ok(s.system.runSlice());
        if (!issued && s.stats.generatedSteps > 1000) issued = s.interrupt(key);
        assert.ok(job.slices < 5000);
      }
    });
    assert.ok(issued);
    assert.deepEqual(levels, key === 'A' ? [0] : [1]);
    if (key === 'Q') assert.match(result.output, /OPERATOR TERMINATION[\s\S]+LOCAL VARIABLES/);
    else assert.equal(result.output.trim(), '');
    assert.equal(s.run('WRITE(42,1)\n').output, ' 42');
    assert.ok(s.run('%ENDOFPROGRAM\n').done);
  }
});

test('console interrupt flags and service 220 persist per process until polled', () => {
  const s = imp8Session(loadImp8('8e'));
  s.run("%EXTERNALINTEGERFNSPEC TESTINT(%INTEGER C,%STRING(15) S)\n");
  const poll = (name, consoleNo = 0) => Number(s.run(`WRITE(TESTINT(${consoleNo},'${name}'),1)\n`).output);
  for (const name of ['NO','NO','OTHER','AB','CD','EF','GH','IJ','KL','OVER']) s.interrupt(name);
  assert.equal(poll('NO',2), 0);
  assert.equal(poll('NO'), 1);
  assert.equal(poll('NO'), 0);
  assert.equal(poll('KL'), 1);
  assert.equal(poll('OVER'), 0);
  assert.equal(poll('',2), -1);
  assert.equal(poll('AB',1), 1);
  assert.equal(poll(''), -1);
  assert.equal(poll('OTHER'), 0);
  assert.equal(s.interrupt('Q'), true);
  assert.match(s.run().output, /INT:Q ignored/);
  assert.equal(poll('OTHER'), 0);
  assert.ok(s.run('%ENDOFPROGRAM\n').done);
});

test('P3 preserves the interrupted PC for privilege, address and enabled fixed overflow faults', () => {
  for (const [weight, instruction] of [
    [84, ' IDL 0,0\n'],
    [92, ' LA 5,1\n SLL 5,23\n L 4,0(5)\n'],
    [120, ' L 0,512\n SLL 0,3\n SPM 0\n L 4,512\n AR 4,4\n AR 4,4\n'],
  ]) {
    const p = signalProbe(0, true, instruction);
    assert.equal(p.drain(), 'input');
    assert.deepEqual(p.words(1152,4), [0,2304,weight,0]);
    const [w,pc] = p.words(2304,2);
    assert.equal(w, weight);
    assert.equal(pc & 0xffffff, p.pc);
  }
});

test('8e I8INIT depth binding restores scoped locals without changing SINTS or output streams', () => {
  const original = loadImp8('8e', { archivedInit: true });
  const restored = loadImp8('8e');
  for (const [i, unit] of original.objects.entries()) {
    if (unit.name === 'intsyss') {
      assert.deepEqual(unit.object.sections, build.objects[i].object.sections);
      assert.deepEqual(unit.object.linkRecords, build.objects[i].object.linkRecords);
      continue;
    }
    assert.deepEqual(unit.object.sections, restored.objects[i].object.sections);
    assert.deepEqual(unit.object.linkRecords, restored.objects[i].object.linkRecords);
  }
  const deck = "%INTEGER N,UNSET\n%STRING(12) S\nS='EDINBURGH'\nN=42\n" +
    '%ROUTINE F(%INTEGER X)\nWRITE(N//X,1)\n%END\nF(0)\n';
  const control = imp8Session(original);
  const before = control.run(deck).output;
  assert.match(before, /MONITOR ENTERED FROM LINE 2 OF RT\/FN\/MAP F/);
  assert.doesNotMatch(before, /LOCAL VARIABLES/);
  assert.ok(control.run('%ENDOFPROGRAM\n').done);
  const s = imp8Session(restored);
  for (const input of [deck, 'F(0)\n']) {
    const report = s.run(input).output;
    assert.match(report, /LINE 2 OF RT\/FN\/MAP F\s+LOCAL VARIABLES\s+X = 0/);
    assert.match(report, /ENTERED FROM BASIC LEVEL\s+LOCAL VARIABLES\s+S = 'EDINBURGH'\s+UNSET = NOT ASSIGNED\s+N = 42/);
    assert.equal(s.run('WRITE(N,1)\n').output, ' 42');
  }
  assert.match(s.run('$RESTART\n').output, /Version 8e/);
  const again = s.run('%INTEGER Z\nZ=0\nWRITE(1//Z,1)\n').output;
  assert.match(again, /LOCAL VARIABLES\s+Z = 0/);
  assert.doesNotMatch(again, /EDINBURGH|UNSET|N = 42/);
  assert.ok(s.run('%ENDOFPROGRAM\n').done);
});

test('the archived monitor follows resident integer, byte and string references in 8d and 8e', () => {
  for (const image of [build, loadImp8('8e')]) {
    const s = imp8Session(image, '1');
    const word = at => new DataView(s.read(at, 4).buffer).getUint32(0);
    const declarations = '%EXTRINSICINTEGER INTSIZE\n%EXTRINSICBYTEINTEGER INIMPI\n' +
      '%EXTRINSICSTRING(8) OBJECT\n%INTEGER N\nN=0\n';
    for (const name of ['INTSIZ', 'HEX'])
      assert.match(s.run('%EXTRINSICINTEGER ' + name + '\n').output, new RegExp('cannot load ' + name, 'i'));
    assert.equal(s.run(declarations + 'WRITE(INTSIZE,1)\n').output, ' 32');
    let previous = 0;
    for (const [m, { object }] of image.objects.entries()) {
      for (const link of object.links.filter(l => l.kind === 16)) {
        const pair = 0x50000 + m * 8192 + link.offset;
        assert.equal(word(pair), previous);
        assert.equal(word(pair + 4), impiStackEnd);
        previous = pair;
      }
    }
    assert.ok(previous > 0x50000 + 64);
    const values = /LOCAL VARIABLES\s+N = 0\s+OBJECT = 'IMPIOBJ'\s+INIMPI = 1\s+INTSIZE = 32/;
    assert.match(s.run('WRITE(1//N,1)\n').output, values);
    const gla = word(0x60000 + impiRuntime.symbols.get('SIGDUMP') + 60) & 0xffffff;
    const slot = gla + (image.eightE ? 2160 : 2172);
    const target = 0x52000 + image.objects[1].object.links.find(
      l => l.kind === 14 && l.name === 'INTSIZE').offset;
    assert.ok(slot >= 0x100000 && slot < word(0x50000 + 68));
    assert.ok(target < 0x100000);
    // SINTS puts FMLEN in the high byte. Only the low 24 bits
    // participate in the System 4 memory reference.
    assert.equal(word(slot) & 0xffffff, target);
    assert.equal(word(target), 32);
    const nested = s.run('%ROUTINE F(%INTEGER X)\nWRITE(42//X,1)\n%END\nF(0)\n').output;
    assert.match(nested, /DIVIDE ERROR[\s\S]+LINE 2 OF RT\/FN\/MAP F\s+LOCAL VARIABLES\s+X = 0/);
    assert.match(nested, values);
    assert.ok(s.run('%ENDOFPROGRAM\n').done);
  }
});

test('INTPERMS explicit monitors walk shadowed and recursive frames and omit aggregates', () => {
  for (const image of [build, loadImp8('8e')]) {
    const s = imp8Session(image);
    const block = s.run('%INTEGER N,UNSET\nN=23\n%BEGIN\n%INTEGER N\nN=34\n%MONITOR\n%END\n').output;
    assert.match(block, /OF BLOCK\s+LOCAL VARIABLES\s+N = 34\s+ENTERED FROM BASIC LEVEL\s+LOCAL VARIABLES\s+UNSET = NOT ASSIGNED\s+N = 23/);
    const nested = s.run('%ROUTINE R(%INTEGER X)\n%IF X>0 %THEN R(X-1) %ELSE %MONITOR\n%END\nR(2)\n').output;
    assert.deepEqual(nested.match(/X = \d/g), ['X = 0','X = 1','X = 2']);
    assert.equal(s.run('WRITE(N,1)\n').output, ' 23');
    assert.match(s.run('%MONITOR 1\n').output, /INTEGER OVERFLOW[\s\S]*N = 23/);
    assert.ok(s.run('%ENDOFPROGRAM\n').done);
    const a = imp8Session(image);
    const report = a.run('%INTEGERARRAY A(1:3)\nA(1)=42\n%RECORDFORMAT RF(%INTEGER X)\n%RECORD B(RF)\nB_X=5\n%MONITORSTOP\n').output;
    assert.match(report, /BASIC LEVEL\s+NO LOCAL VARIABLES/);
    assert.equal(a.run('WRITE(A(1)+B_X,1)\n').output, ' 47');
    assert.ok(a.run('%ENDOFPROGRAM\n').done);
  }
});

test('8e MDIAG checks the language tag and returns through RECOVER even after a second divide', () => {
  const image = loadImp8('8e');
  const s = imp8Session(image);
  const word = at => new DataView(s.read(at,4).buffer).getUint32(0);
  s.run('%INTEGER N\nN=0\n');
  const gla = word(0x52000 + image.objects[1].object.links.find(l=>l.kind===14 && l.name==='INTGLA').offset);
  const tag = s.read(gla+4,4);
  assert.equal(tag[0], 0x60);
  s.system.transfer(s.job,gla+4,Uint8Array.of(0x50),true);
  assert.match(s.run('WRITE(1//N,1)\n').output,/DIAGS FAILURE/);
  s.system.transfer(s.job,gla+4,tag,true);
  assert.match(s.run('WRITE(1//N,1)\n').output,/DIVIDE ERROR[\s\S]+N = 0/);
  assert.ok(s.run('%ENDOFPROGRAM\n').done);

  // Only the test adapter faults, after its own contingency has been stacked.
  const src = readFileSync('src/impi8e.imp','latin1').replace('          FRAME=INFO_R9',
    '          *SR_2,2; *DR_0,2\n          FRAME=INFO_R9');
  image.objects.at(-1).object = compileArchive(Buffer.from(src,'latin1'));
  const fault = imp8Session(image);
  let divides = 0;
  const trace = fault.job.trace;
  fault.job.trace = pc => {
    trace(pc);
    if (fault.system.cpu.interruptWeight === 104) divides++;
  };
  assert.match(fault.run('%INTEGER N\nN=0\nWRITE(1//N,1)\n').output, /DIAGS FAILURE/);
  assert.equal(divides,2);
  assert.equal(fault.run('WRITE(42,1)\n').output,' 42');
  assert.ok(fault.run('%ENDOFPROGRAM\n').done);
});

test('COMREG common data controls both interpreter lookups and lists retain dynamic and unresolved names', () => {
  for (const image of [build, loadImp8('8e')]) {
    const s = imp8Session(image);
    s.run('');
    const word = at => new DataView(s.read(at,4).buffer).getUint32(0);
    const list = i => {
      const entries = [];
      for (let p=word(401408+4*i); p; p=word(p)) {
        assert.ok(933888<=p && p<950272 && p%32===0 && entries.length<512);
        const name = Buffer.from(s.read(p+20,9));
        entries.push([name.subarray(1,1+name[0]).toString(),word(p+4),word(p+8),p]);
      }
      return entries;
    };
    const exports = list(5);
    const [,address,length,p] = exports.find(([n])=>n==='INTSIZE');
    assert.equal(length,4);
    assert.equal(word(address),16);
    assert.ok(list(8).some(([name])=>name==='RUN'));
    if (image.eightE) assert.ok(list(7).some(([name,addr])=>name==='I#SIN' && !addr));
    for (const i of [6,9,10]) assert.deepEqual(list(i),[]);
    // Remove the name from the common list only. The flat export is intact.
    s.system.transfer(s.job,p+21,Uint8Array.of(90),true);
    assert.match(s.run('%EXTRINSICINTEGER INTSIZE\n').output,/cannot load INTSIZE/i);
    assert.ok(s.run('%ENDOFPROGRAM\n').done);
  }
});

test('Director opens a private stack then grows its file and updates the limit chain at RUN', () => {
  for (const drum of [0,3]) {
    const s = imp8Session(build,'',new TimeShare(512,12,drum));
    const {job,system}=s, disk=job.temporary, trace=job.trace;
    const changes=[];
    job.trace = pc => {
      trace(pc);
      if (disk.stackPages && changes.at(-1)?.[0]!==disk.stackPages) {
        const bytes=Uint8Array.from({length:4},(_,i)=>system.cpu.paging.read(0x50000+68+i));
        changes.push([disk.stackPages,new DataView(bytes.buffer).getUint32(0)]);
      }
    };
    s.run('');
    assert.deepEqual(changes,[[16,0x110000],[54,impiStackEnd]]);
    assert.equal(disk.offset(0x100000),13*65536);
    assert.throws(()=>s.read(impiStackEnd,1),/Outside activity stack/);
    const addr=impiStackEnd-4;
    system.transfer(job,addr,Uint8Array.of(1,2,3,4),true);
    s.run('%INTEGER N\nN=73\n%MONITOR\n');
    system.retainFile(job,'II#DATA');
    assert.equal(new DataView(job.memory.buffer).getUint32(addr),0);
    assert.deepEqual(s.read(addr,4),Uint8Array.of(1,2,3,4));
    assert.ok(s.run('%ENDOFPROGRAM\n').done);
    assert.equal(disk.stackPages,0);
    assert.equal(disk.allocated,0);
  }
});

test('the guest refuses conflicting, unresolved and oversized common data before IMPI starts', () => {
  for (const problem of ['duplicate','absent','length']) {
    const file=packImpi(build), view=new DataView(file.buffer);
    const body=4376+view.getUint32(4368)+1696;
    const module=build.objects[0].object;
    const records=body+24+module.sections.reduce((n,x)=>n+x.length,0);
    const i=module.links.findIndex(l=>l.name===(problem==='duplicate'?'INSTREAM':'INTSIZE'));
    assert.ok(i>=0);
    const record=records+24*i;
    assert.equal(view.getUint32(record),problem==='duplicate'?14:15);
    if (problem==='length') view.setUint32(record+4,8);
    else file.set(Buffer.from(problem==='absent'?'\x07MISSING':'\x07INTSIZE'),record+12);
    const s=openImpi(file);
    assert.throws(()=>s.run(),/Supervisor request rejected/);
    assert.equal(s.job.calls,0);
    assert.equal(s.job.temporary.stackPages,0);
  }
});

test('8e SINTS omits arrays and records before the monitor reads the diagnostic table', () => {
  const image = loadImp8('8e');
  const s = imp8Session(image);
  const read = (at, size) => Buffer.from(s.read(at, size));
  const word = at => read(at, 4).readUInt32BE();
  const declare = text => assert.equal(s.run(text + '\n').output.trim(), '');
  s.run('');
  const intgla = image.objects[1].object.links.find(l => l.kind === 14 && l.name === 'INTGLA');
  const gla = word(0x52000 + intgla.offset);
  const info = word(gla + 4) & 0xffffff;
  const dict = word(info), pointer = word(info + 8), end = word(pointer);
  const table = () => {
    const p = word(pointer);
    return read(p, end + 2 - p);
  };
  const name = (bytes, offset) => {
    const addr = word(dict + bytes.readUInt16BE(offset + 2));
    return read(addr + 1, read(addr, 1)[0]).toString('ascii');
  };
  declare('%RECORDFORMAT RF(%INTEGER X)\n%INTEGER FIRST');
  const first = table();
  assert.equal(first.length, 8); // one six-byte entry and a two-byte terminator
  assert.equal(name(first, 0), 'FIRST');
  declare('%INTEGERARRAY AA(1:3)');
  assert.deepEqual(table(), first);
  declare('%RECORD RR(RF)');
  assert.deepEqual(table(), first);
  declare('%INTEGER LAST');
  const globals = table();
  assert.deepEqual(globals.subarray(6), first);
  assert.equal(name(globals, 0), 'LAST');
  declare('AA(2)=42\nRR_X=5\nFIRST=11\nLAST=22');

  // Before %END the working table holds V, the routine header and a link.
  declare('%ROUTINE CHECK(%INTEGER V,%INTEGERARRAYNAME ARR,%RECORDNAME REC)');
  declare('%RECORDSPEC REC(RF)');
  const header = table();
  assert.equal(header.length, globals.length + 14);
  assert.equal(name(header, 0), 'V');
  assert.equal(name(header, 6), 'CHECK');
  declare('%INTEGERARRAY LOCAL(1:3)\n%RECORD ITEM(RF)');
  assert.deepEqual(table(), header);
  declare('%MONITOR\nWRITE(ARR(2)+REC_X,1)\n%END');
  assert.deepEqual(table(), globals);
  // C END copies the header first, then the name list and a zero halfword.
  const compiled = Buffer.concat([header.subarray(6, 12), header.subarray(0, 6), Buffer.alloc(2)]);
  assert.ok(read(0x400000, 4096).includes(compiled));
  const report = s.run('CHECK(3,AA,RR)\n').output;
  assert.match(report, /LOCAL VARIABLES\s+V = 3\s+ENTERED FROM BASIC LEVEL\s+LOCAL VARIABLES\s+LAST = 22\s+FIRST = 11\s+47/);
  assert.match(s.run('WRITE(AA(4),1)\n').output, /ARRAY BOUNDS EXCEEDED\s+4[\s\S]+LAST = 22\s+FIRST = 11/);
  assert.ok(s.run('%ENDOFPROGRAM\n').done);
});

test('8d MON edits a suspended compiled local before line 5 in the installed guest', async () => {
  const t = await login();
  assert.match(await t.line('IMPI'), /Version 8d/);
  const output = [];
  for (const line of readFileSync('examples/imp8-mon.in', 'ascii').trimEnd().split('\n'))
    output.push(await t.line(line));
  assert.match(output[2], /break: FRED \( 1 \) line 5/);
  assert.equal(output[3], '  17');
  assert.match(output[6], /LINE 5 OF RT\/FN\/MAP FRED STARTING AT LINE 1\nX = 42/);
  assert.equal(output[7], ' 43\n');
  assert.equal(output[9], ' 18\n');
  assert.match(output[10], /#CLOSE/);
  assert.equal(t.prompt, ':');
});

test('8d S#IMPMON honours the block qualifier and releases the suspended frame', () => {
  const s = imp8Session(build);
  const trace = s.job.trace;
  const entry = (m, name) => 0x200000 + m * 131072 +
    build.objects[m].object.links.find(l => l.kind === 11 && l.name === name).offset;
  const mon = entry(2, 'S#IMPMON');
  let visits = 0;
  s.job.trace = pc => {
    trace(pc);
    if (pc === mon) visits++;
  };
  s.run('%EXTERNALROUTINESPEC FRED\n$TRAP 5,2\n');
  assert.equal(s.run('FRED\n').output, ' 18\n');
  assert.equal(visits, 1);
  assert.match(s.run('$TRAP 5,1\nFRED\n').output, /break: FRED/);
  assert.equal(visits, 2);
  assert.equal(s.run('MON_X=96\n$RESUME\n').output, ' 97\n');
  assert.match(s.run('WRITE(MON_X,1)\n').output, /NO ACTIVE BREAK/);
  assert.ok(s.run('%ENDOFPROGRAM\n').done);
});

test('8d $UP and $DOWN edit a caller integer and a callee string independently', () => {
  const external = readFileSync('examples/imp8-frames.imp');
  const s = imp8Session(loadImp8('8d', { external }));
  const result = s.run(readFileSync('examples/imp8-frames.in', 'ascii'));
  assert.match(result.output, /break: INNER \( 3 \) line 7\nBLUE\nbreak: OUTER \( 1 \) line 11\n 11\nbreak: INNER/);
  assert.match(result.output, /B = 'GREEN'[\s\S]*A = 88[\s\S]*GREEN 88\n#CLOSE/);
  assert.equal(result.done, true);
});

test('8d loads a renamed catalogue object without the source or packaged FRED', async () => {
  const t = await login();
  const source = readFileSync('examples/imp8-mon.imp', 'ascii')
    .replace('X=17', 'X=31').replace('X=X+1', 'X=X+7');
  for (const line of ['NEW TRIAL', ...source.trimEnd().split('\n'), '.END'])
    await t.line(line);
  await assert.rejects(t.line('IMP(TRIAL,MOD,TRIAL)'), /Invalid arguments/);
  assert.match(await t.line('imp(trial,mod,mon)'), /COMPILED SUCCESSFULLY/);
  const monitored = t.director.library('MOD');
  assert.ok(monitored.links.some(l => l.name === 'S#IMPMON'));
  await t.line('IMP(TRIAL,PLAIN)');
  assert.ok(!t.director.library('PLAIN').links.some(l => l.name === 'S#IMPMON'));
  await t.line('RENAME(MOD,SAVED)');
  await t.line('DESTROY(TRIAL)');
  const saved = t.snapshot();
  const r = new Terminal(saved);
  for (const line of ['GUEST1', 'DEMO']) await r.line(line);
  await assert.rejects(r.line('IMPI(,MOD)'), /File not found/);
  assert.match(await r.line('IMPI(1,SAVED)'), /Version 8d/);
  await r.line('%EXTERNALROUTINESPEC FRED');
  await r.line('$TRAP 5');
  assert.match(await r.line('FRED'), /break: FRED/);
  assert.equal(await r.line('WRITE(MON_X,1)'), ' 31');
  await r.line('MON_X=100');
  assert.match(await r.line('$MONITOR'), /X = 100/);
  assert.equal(await r.line('$RESUME'), ' 107\n');
  await r.line('%ENDOFPROGRAM');
  assert.equal(r.snapshot(), saved);
  await r.line('IMPI');
  await r.line('%EXTERNALROUTINESPEC FRED');
  assert.equal(await r.line('FRED'), ' 18\n');
  await r.line('%ENDOFPROGRAM');
});

test('IMPI rejects source and main programs in the external slot before starting', async () => {
  const t = await login();
  await t.line('IMP(SUM,SUMO)');
  const count = t.system.jobs.length;
  await assert.rejects(t.line('IMPI(,SUM)'), /object file/);
  await assert.rejects(t.line('IMPI(,SUMO)'), /external routine/);
  await assert.rejects(t.line('IMPI(,SUMO,EXTRA)'), /Use IMPI/);
  assert.equal(t.system.jobs.length, count);
  assert.equal(await t.line('RUN(SUMO)'), 'Sum of squares = 385');
});

const plusSource = readFileSync('examples/imp8-plus.imp', 'ascii');
const callerSource = readFileSync('examples/imp8-caller.imp', 'ascii');
async function compileUnit(t, name, source) {
  for (const l of ['NEW ' + name, ...source.trimEnd().split('\n'), '.END'])
    await t.line(l);
  assert.match(await t.line('IMP(' + name + ',' + name + 'O,MON)'), /COMPILED SUCCESSFULLY/);
}
function guestBytes(t, at, size) {
  const bytes = Buffer.alloc(size);
  t.system.transfer(t.last, at, bytes);
  return bytes;
}

for (const mode of ['DYNAMIC', 'EXTERNAL']) {
  test('8d catalogue ' + mode + ' calls preserve arguments, patch the GLA and share OWN data', async () => {
    const t = await login();
    await compileUnit(t, 'ADD', plusSource);
    await compileUnit(t, 'CALL', callerSource.replace('DYNAMIC', mode));
    const link = t.director.library('CALLO').links.find(l => l.name === 'PLUS');
    const dynamic = mode === 'DYNAMIC';
    assert.equal(link.kind, dynamic ? 13 : 12);
    await t.line('RENAME(ADDO,TOOLS)');
    const saved = t.snapshot();
    await t.line('IMPI(,CALLO)');
    const slot = 0x5e000 + link.offset;
    const words = () => [0,4,8,12].map(i => guestBytes(t, slot+i, 4).readUInt32BE());
    const target = [0x340000, 0x4e000, 0x340000];
    assert.deepEqual(words(), [0,0,0,0]);
    await t.line('%EXTERNALROUTINESPEC DOIT');
    const before = words();
    const entries = [];
    const trace = t.last.trace;
    t.last.trace = pc => {
      trace(pc);
      if (pc === 0x200bee || pc === target[2]) entries.push(pc);
    };
    if (dynamic) {
      assert.equal(before[0], slot);
      assert.ok(before[1] >= 0x50000 && before[1] < 0x52000);
      // DYNAMIC LOAD in the unmodified 8d SINTS build.
      assert.equal(before[2], 0x200bee);
      assert.equal(guestBytes(t, before[3], 5).toString(), '\x04PLUS');
      assert.equal(guestBytes(t, target[0], 32).some(Boolean), false);
    } else assert.deepEqual(before.slice(0,3), target);
    await t.line('$TRAP 5');
    assert.match(await t.line('DOIT'), /break: PLUS/);
    assert.deepEqual(words(), [...target, before[3]]);
    assert.match(await t.line('$MONITOR'), /MAP PLUS[\s\S]*N = 30[\s\S]*MAP DOIT/);
    await t.line('MON_N=90');
    await t.line('$IGNORE');
    assert.equal(await t.line('$RESUME'), ' 91 62');
    assert.equal(await t.line('DOIT'), ' 33 64');
    assert.deepEqual(entries, [...(dynamic ? [0x200bee] : []), ...Array(4).fill(target[2])]);
    assert.match(await t.line('%ENDOFPROGRAM'), /#CLOSE/);
    assert.equal(t.snapshot(), saved);
  });

  test('8d ' + mode + ' unresolved call returns through the archived forced interrupt', async () => {
    const t = await login();
    await compileUnit(t, 'CALL', callerSource.replace('DYNAMIC', mode));
    await t.line('IMPI(,CALLO)');
    await t.line('%EXTERNALROUTINESPEC DOIT');
    assert.match(await t.line('DOIT'), mode === 'DYNAMIC'
      ? /dynamic loading of PLUS fails/ : /invalid call on PLUS/);
    assert.equal(await t.line('WRITE(42,1)'), ' 42');
    await t.line('%ENDOFPROGRAM');
  });
}

test('8d user index precedes resident HEX and follows a static reference inside a dynamic file', async () => {
  const t = await login();
  await compileUnit(t, 'VALUE', plusSource.replace('PLUS', 'HEX'));
  await compileUnit(t, 'WRAP', `%EXTERNALROUTINE PLUS(%INTEGER ARG)
%EXTERNALROUTINESPEC HEX(%INTEGER N)
HEX(ARG)
%END
%ENDOFFILE`);
  await compileUnit(t, 'CALL', callerSource);
  await t.line('IMPI(,CALLO)');
  const index = 0x380004;
  const count = guestBytes(t, index, 4).readUInt32BE();
  const readName = a => {
    const b = guestBytes(t, a, 9);
    return b.toString('ascii', 1, 1 + b[0]);
  };
  assert.deepEqual(Array.from({length: count}, (_,i) => {
    const a = index + 64 + 32*i;
    return [readName(a), readName(a+12)];
  }), [['DOIT','CALLO'], ['PLUS','WRAPO'], ['HEX','VALUEO']]);
  await t.line('%EXTERNALROUTINESPEC DOIT');
  assert.equal(await t.line('DOIT'), ' 31 62');
  assert.equal(await t.line('DOIT'), ' 33 64');
  await t.line('%ENDOFPROGRAM');
});

test('8d USERLIB survives reload and opens objects only as their entries are resolved', async () => {
  const t = await login();
  await compileUnit(t, 'ADD', plusSource);
  await compileUnit(t, 'CALL', callerSource);
  await compileUnit(t, 'ALT', plusSource.replace('N+COUNT', '100+COUNT'));
  for (const line of ['USERLIB(TOOLS)', 'INSERTFILE(ADDO)', 'USERLIB(MID)', 'APPENDLIB(TOOLS)',
    'USERLIB(LAST)', 'INSERTFILE(ALTO)', 'USERLIB(MYLIB)', 'INSERTFILE(CALLO)',
    'APPENDLIB(MID)', 'APPENDLIB(LAST)']) await t.line(line);
  const saved = t.snapshot();
  await assert.rejects(t.line('APPENDLIB(MID)'), /Already in library/);
  await t.line('USERLIB(TOOLS)');
  await assert.rejects(t.line('INSERTFILE(ALTO)'), /Duplicate entry PLUS/);
  assert.equal(t.snapshot(), saved);

  const r = new Terminal(saved);
  const d = r.director, cpu = d.cpu, opened = [];
  d.system.catalogueRequest = d.interpreterObject = () => assert.fail('Host object relay');
  const transfer = d.system.transfer.bind(d.system);
  d.system.transfer = (job, ...args) => {
    if (job === d.process) assert.notEqual(job.status, 'activity', 'Host access to suspended console');
    else assert.ok(args[0] < 0x380000 || args[0] >= 0x400000, 'Host access to library staging');
    return transfer(job, ...args);
  };
  // Observe Director entry in the emulated processor without servicing the call.
  const step = cpu.step.bind(cpu);
  cpu.step = () => {
    const gate = cpu.state === 1 && cpu.pc === 0x10000;
    step();
    if (!gate || cpu.pageFault || d.process.status !== 'activity') return;
    const args = Buffer.alloc(16);
    args.writeBigUInt64BE(BigInt.asUintN(64, cpu.fp[1]));
    args.writeBigUInt64BE(BigInt.asUintN(64, cpu.fp[2]), 8);
    const name = args.toString('ascii', 5, 5 + args[4]);
    const service = Number(cpu.fp[0] >> 48n);
    if (service === 169 && ['CALLO', 'ADDO'].includes(name)) opened.push([name, service]);
    if (service === 170 && opened.at(-1)?.length === 2) opened.at(-1).push(service);
  };
  for (const line of ['GUEST1','DEMO','USERLIB(MYLIB)','IMPI(/OUT)','SELECTOUTPUT(9)']) await r.line(line);
  assert.deepEqual(opened, []);
  await r.line('%EXTERNALROUTINESPEC DOIT');
  assert.deepEqual(opened, [['CALLO',169,170]]);
  await r.line('DOIT');
  assert.deepEqual(opened, [['CALLO',169,170], ['ADDO',169,170]]);
  await r.line('DOIT');
  assert.equal(opened.length, 2);
  await r.line('SELECTOUTPUT(0)');
  await r.line('%ENDOFPROGRAM');
  assert.match(await r.line('LIST OUT'), /31 62 33 64/);
  // Leave the association in TOOLS but remove its target. Director must
  // reject the missing file and return to the archived error path.
  await r.line('DESTROY(ADDO)');
  await r.line('IMPI');
  await r.line('%EXTERNALROUTINESPEC DOIT');
  assert.match(await r.line('DOIT'), /dynamic loading of PLUS fails/);
  assert.equal(await r.line('WRITE(42,1)'), ' 42');
  await r.line('%ENDOFPROGRAM');
  for (const line of ['REMOVELIB(MID)','REMOVELIB(LAST)','IMPI','%EXTERNALROUTINESPEC DOIT']) await r.line(line);
  assert.match(await r.line('DOIT'), /dynamic loading of PLUS fails/);
  await r.line('%ENDOFPROGRAM');
  await r.line('USERLIB()');
  assert.equal(d.userLibrary, '');
});

test('simultaneous IMPI activities map the same filename from separate catalogues', async () => {
  const system = new TimeShare(256, 12, 8);
  const owners = [];
  for (const value of [41, 73]) {
    const t = new Terminal('[]', false, system);
    await t.line('GUEST1');
    await t.line('DEMO');
    const d = t.director;
    await compileUnit(t, 'ADD', plusSource.replace('N+COUNT', value + '+COUNT')
      .replace('%OWNINTEGER COUNT=0', '%OWNINTEGER COUNT=0\n%OWNINTEGERARRAY PAD(1:1100)'));
    d.prepareInterpreterLibrary('ADDO');
    owners.push(d);
  }
  const files = owners.map(d => d.interpreterFile('#IMPIOBJ'));
  const start = (d, i) => openImpi(files[i], '', system, d.process,
    'IMPI', undefined, undefined, true);
  const sessions = owners.map(start);
  // Both applications post their input before running the first slice.
  async function both(text) {
    return Promise.all(sessions.map(s => s.exchange(text, async job => {
      await Promise.resolve();
      while (job.status === 'ready') assert.ok(system.runSlice());
    })));
  }
  await both('');
  await both('%EXTERNALROUTINESPEC PLUS(%INTEGER N)\n');
  const replies = await both('PLUS(0)\n');
  assert.deepEqual(replies.map(r => r.output.trim()), ['42', '74']);
  // The large OWN array forces a section across a page boundary.
  for (const s of sessions) {
    const header = Buffer.from(s.read(0x380004 + 4096, 24));
    const dataLength = header.readUInt32BE(4) + header.readUInt32BE(16);
    assert.ok(dataLength > 4096, 'expected a multi-page GLA, got ' + dataLength + ' bytes');
  }
  await both('%ENDOFPROGRAM\n');
  while (system.runSlice()) {}
  for (const d of owners) assert.equal(d.process.status, 'input');

  // Cancel during a fresh activation, before the first prompt.
  const d = owners[0];
  d.prepareInterpreterLibrary('ADDO');
  const { job } = start(d, 0);
  const record = job.record;
  assert.ok(system.runSlice());
  assert.notEqual(system.cpu.memory[record + 125], 6);
  system.control(job, 'cancel');
  while (system.runSlice()) {}
  assert.equal(job.status, 'cancelled');
  assert.equal(d.process.record, record);
  assert.equal(d.process.status, 'input');
  d.prepareInterpreterLibrary('ADDO');
  const retry = start(d, 0);
  retry.run();
  retry.run('%EXTERNALROUTINESPEC PLUS(%INTEGER N)\n');
  assert.equal(retry.run('PLUS(0)\n').output.trim(), '42');
  retry.run('%ENDOFPROGRAM\n');
});

test('IMPI maps two program segments read-shared and disconnects by name', async () => {
  const t = await login();
  const d = t.director, cpu = d.cpu;
  const module = compileArchive(Buffer.from(plusSource, 'ascii'));
  // Push the linkage area past the first segment without changing entry offsets.
  const padded = new Uint8Array(65536);
  padded.set(module.sections[0]);
  module.sections[0] = padded;
  d.saveObject('TWOSEG', module);
  await t.line('IMPI(,TWOSEG)');
  const events = [], step = cpu.step.bind(cpu);
  let service = 0;
  cpu.step = () => {
    const entry = cpu.state === 1 && cpu.pc === 0x10000;
    const before = cpu.state;
    step();
    if (cpu.pageFault) return;
    if (entry) {
      const call = Number(cpu.fp[0] >> 48n);
      if (call === 169 || call === 170) {
        service = call;
        if (call === 169) assert.equal(Number(cpu.fp[3] & 0xffffffffn), (81 << 16) | 6);
      }
    }
    if (service && before === 1 && cpu.state === 3) {
      events.push([service, Number(cpu.fp[1] & 0xffffffffn),
        Number(cpu.fp[2] >> 32n), Number(cpu.fp[2] & 0xffffffffn)]);
      service = 0;
    }
  };
  await t.line('%EXTERNALROUTINESPEC PLUS(%INTEGER N)');
  assert.deepEqual(events, [[169, 0, 2, 0], [170, 0, 81, 2]]);
  assert.throws(() => t.last.temporary.offset(0x510000), /Outside object connection/);
  assert.equal(await t.line('PLUS(41)'), ' 42');
  await t.line('%ENDOFPROGRAM');
});
