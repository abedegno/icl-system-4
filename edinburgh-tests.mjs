import { popAt, popSize, popSlot } from './docs/terminal-layout.js';
import { TimeShare } from './docs/timeshare.js';
import { extentTable } from './docs/storage.js';
import { reconstruct } from './reconstruct-popset.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { edinburgh } from './edinburgh.mjs';
import { Machine } from './docs/machine.js';
import { assemble } from './docs/usercode.js';

test('AER and SER use only the high words and preserve the low destination', () => {
  const asm = assemble(' AER 6,4\n SER 6,4\n SER 6,4\n SER 6,4');
  assert.deepEqual([...asm.bytes], [0x3a,0x64,0x3b,0x64,0x3b,0x64,0x3b,0x64]);
  const cpu = new Machine(asm, 4096);
  cpu.fp[2] = 0x41100000ffffffffn;
  cpu.fp[3] = 0x41100000deadbeefn;
  for (const [high,cc] of [[0x41200000n,2],[0x41100000n,2],[0n,0],[0xc1100000n,1]]) {
    cpu.step();
    assert.equal(cpu.fp[3], (high << 32n) | 0xdeadbeefn);
    assert.equal(cpu.cc,cc);
    assert.equal(cpu.fp[2],0x41100000ffffffffn);
  }
});

test('ME and MER produce a long product and CER ignores low halves', () => {
  const asm = assemble(' ME 4,128\n MER 0,2\n CER 0,4\n CER 0,6');
  assert.deepEqual([...asm.bytes], [0x7c,0x40,0,128,0x3c,2,0x39,4,0x39,6]);
  const cpu = new Machine(asm, 4096);
  cpu.cc = 3;
  cpu.fp[0] = 0x41100001deadbeefn;
  cpu.fp[1] = 0x41100001ffffffffn;
  cpu.fp[2] = 0x4110000100000000n;
  cpu.fp[3] = 0x4120000000000000n;
  new DataView(cpu.memory.buffer).setUint32(128, 0x41100001);
  cpu.step();
  cpu.step();
  assert.equal(cpu.cc, 3);
  assert.equal(cpu.fp[0], 0x4110000200001000n);
  assert.equal(cpu.fp[2], cpu.fp[0]);
  cpu.fp[2] ^= 0xffffffffn;
  cpu.step();
  assert.equal(cpu.cc, 0);
  cpu.step();
  assert.equal(cpu.cc, 1);
});

test('OLDLOGOS loads OLDNAMES and retains a user procedure over successive lines', () => {
  const s = edinburgh('logo');
  assert.equal(s.statements, 4096);
  const first = s.run();
  assert.match(first.output, /LOGO - VERSION 2.7 \(8\/12\/75\)/);
  assert.equal(first.prompt, '1:');
  let out = '';
  for (const line of readFileSync('docs/ecmi05/ai2logo.in','ascii').trimEnd().split('\n')) {
    const result = s.run(line + '\n');
    assert.equal(result.status, 'input');
    out += result.output;
  }
  assert.equal(out, ' 5\n 42\nEDINBURGH\nDOUBLE DEFINED\n 42\n');
  assert.equal(s.run('PRINT DOUBLE 14\n').output, ' 28\n');
  assert.throws(() => s.run('£'), /ASCII/);
});

test('POP2V11S links its own EVENT and waits for the missing stream 15 dictionary', () => {
  const s = edinburgh('pop2');
  assert.equal(s.statements, 2210);
  const result = s.run();
  assert.equal(result.status, 'missing POPSET11');
  assert.equal(result.output, '\nEMAS POP2: V1.1  08/01/78\n');
  assert.deepEqual([...s.calls], ['S#IOCP', 'S#OUTFIL', 'DEFINE']);
});

test('Separate POP2 diagnostic build runs SAVE, EXECUTE multiply, add and RESUME', () => {
  const s = edinburgh('probe');
  const result = s.run();
  assert.equal(result.status, 'returned');
  assert.match(result.output, /\n 45\n$/);
});

test('LCDR, LPER and short division respect sign, low register halves and CC', () => {
  const cpu = new Machine(assemble(' LCDR 0,2\n LPER 4,0\n DER 4,6\n DE 4,128\n LCDR 0,0'), 4096);
  cpu.fp[1] = 0x4160000012345678n;
  cpu.fp[2] = 0xdeadbeefn;
  cpu.fp[3] = 0x41200000ffffffffn;
  new DataView(cpu.memory.buffer).setUint32(128, 0x41300000);
  cpu.step();
  assert.equal(cpu.fp[0], 0xc160000012345678n);
  assert.equal(cpu.cc, 1);
  cpu.step();
  assert.equal(cpu.fp[2], 0x41600000deadbeefn);
  assert.equal(cpu.cc, 2);
  cpu.cc = 3;
  cpu.step();
  assert.equal(cpu.fp[2], 0x41300000deadbeefn);
  cpu.step();
  assert.equal(cpu.fp[2], 0x41100000deadbeefn);
  assert.equal(cpu.cc, 3);
  cpu.fp[0] = 0x4100000000000000n;
  cpu.step();
  assert.equal(cpu.fp[0], 0xc100000000000000n);
  assert.equal(cpu.cc, 0);
});

test('AI2LOG72 loads the 1979 LOGNAM72 dictionary and runs the same deck', () => {
  const s = edinburgh('logo72');
  assert.equal(s.statements, 7625);
  const result = s.run(readFileSync('docs/ecmi05/ai2logo.in', 'ascii'));
  assert.equal(result.status, 'input');
  assert.match(result.output, /LOGO - VERSION 7.2 \(16\/01\/79\)/);
  assert.match(result.output, / 5\n 42\nEDINBURGH\nDOUBLE DEFINED\n 42\n$/);
});

import { Terminal } from './docs/terminal.js';
import { impiDirector } from './docs/impi-runtime.js';

test('LOGO 7.2 patches the display, draws 24 squares and honours HIDE and PENUP', () => {
  const s = edinburgh('logo72');
  s.run();
  for (const line of readFileSync('docs/ecmi05/rosette.in','ascii').trimEnd().split('\n'))
    assert.equal(s.run(line + '\n').status, 'input');
  const d = s.display;
  assert.equal(d.lines.length, 96);
  assert.deepEqual(d.lines[0], [512,512,800,512]);
  for (const address of [0x1016, 0x145e]) assert.equal(d.store.get(address), 0x201a);
  assert.equal(d.store.get(0x3ff0), 0x9354);
  assert.ok(d.turtle.length);
  s.run('HIDE\n');
  assert.equal(d.turtle.length, 0);
  s.run('CLEAR\n');
  s.run('PENUP\n');
  s.run('FD 100\n');
  assert.equal(d.lines.length, 0);
  assert.notEqual(d.x, 512);
});

test('Both LOGOs read saved catalogue files and return control to the same paged login', async () => {
  const original = new Terminal();
  await original.line('GUEST1');
  await original.line('DEMO');
  original.importLogo(Object.fromEntries(['OLDLOGOS','OLDNAMES','AI2LOG72','LOGNAM72'].map(k =>
    [k, readFileSync('docs/ecmi05/' + k.toLowerCase() + '.txt','ascii')])));
  const t = new Terminal(original.snapshot());
  await t.line('GUEST1');
  await t.line('DEMO');
  const owner = t.director.process;
  for (const command of ['.OLDLOGO', '.AI2LOGO']) {
    assert.match(await t.line(command), /LOGO - VERSION/);
    assert.ok(t.last.memory === owner.memory);
    assert.equal(new DataView(t.last.terminal.buffer,t.last.terminal.byteOffset).getUint32(impiDirector.symbols.get('LEVELS')), 1);
    assert.match(await t.line('PRINT 6 * 7'), /42/);
    await t.line('.END');
    assert.match(await t.line('FILES'), /LOGNAM72/);
    assert.ok(t.director.process === owner);
  }
});


const companion = name => readFileSync(new URL('./docs/ecmi05/' + name, import.meta.url));
test('Reconstructed POPSET11 keeps the dispatch offsets and 40 SETUP addresses', () => {
  const text = companion('popset11-reconstructed.txt').toString();
  assert.equal(text, reconstruct(companion('pop2v11s.txt').toString('ascii')));
  const cells = text.trimEnd().split('\n');
  assert.equal(cells.length, 214);
  assert.equal(cells.filter(c => c === '_CP').length, 48);
  assert.equal(cells[0x96], '+!15_0S');
  assert.equal(cells[0x98], '*_14_0S');
  assert.equal(cells.filter(c => c.includes('!')).map(c => c.split('!')[0] || '_').join(' '),
    'NIL UNDEF TERMIN _ FALSE NONMAC ( [ " LAMBDA ] . -> ; : => FUNCTION MACRO OPERATION EXIT CLOSE ) END GOON COMPILE + - _ SYNTAX COMPOUND INTEGER STRIP IN OUT EDIT CUCHARIN CUCHAROUT PROGLIST DEBUG DEBSP');
});

test('Unmodified POP2V11S reads through EOF, returns via SETPOP and compiles both 1968 factorials', () => {
  for (const program of [companion('factorial.in').toString(),
    'function fact n; vars p; 1 -> p;\nloop: if n=0 then p else n*p -> p; n-1 -> n; goto loop close\nend;\nfact(fact(3)) =>']) {
    const s = edinburgh('pop2', companion('popset11-reconstructed.txt'));
    assert.equal(s.statements, 2210);
    const start = s.run();
    assert.equal(start.status, 'input');
    assert.equal(start.output, '\nEMAS POP2: V1.1  08/01/78\n\nSETPOP\n');
    let out = '';
    for (const line of program.trimEnd().split('\n')) {
      const r = s.run(line + '\n');
      assert.equal(r.status, 'input');
      out += r.output;
    }
    assert.equal(out, '** 720\n');
    assert.equal(s.run('fact(5) =>\n').output, '** 120\n');
  }
});

test('POP2 compiler handles priority, real output, lists and a syntax error in one session', () => {
  const s = edinburgh('pop2', companion('popset11-reconstructed.txt'));
  s.run();
  for (const [expression, value] of [
    ['2+3*4','14'], ['2*(3+4)','14'], ['17//5','2, 3'], ['1/2','0.500'], ['2^3','8.000'],
    ['identprops("+")','5'], ['1 :: [2 3]','[1 2 3]'], ['[1 2] <> [3 4]','[1 2 3 4]'],
    ['rev([1 2 3])','[3 2 1]']
  ]) assert.equal(s.run(expression + ' =>\n').output, '** ' + value + '\n');
  assert.match(s.run('1 /= 2 =>\n').output, /ERROR 2/);
  for (let i = 0; i < 55; i++) assert.equal(s.run('2+2 =>\n').output, '** 4\n');
  assert(s.calls.has('TESTINT'));
});

async function popLogin(system, snapshot) {
  const t = new Terminal(snapshot, false, system);
  await t.line('GUEST1');
  await t.line('DEMO');
  if (!snapshot) t.importPop2({
    POP2V11S: companion('pop2v11s.txt').toString('ascii'),
    POPSET11: companion('popset11-reconstructed.txt').toString('ascii'),
  });
  return t;
}

// Build once through the login's IMP command. No packaged object fixture.
let compiled;
function popVolume() {
  return compiled ??= (async () => {
    const t = await popLogin();
    await assert.rejects(t.line('POP2'), /Compile with IMP/);
    assert.match(await t.line('IMP POP2V11S,POP2OBJ'), /^2210 STATEMENTS COMPILED SUCCESSFULLY/);
    assert.ok(t.last.guestCompiler && t.last.faults > 0);
    // Remove the only source and rename the object to test actual export lookup.
    assert.equal(t.director.call(163,'POP2V11S'),0);
    await t.line('RENAME POP2OBJ,DEWAR');
    const result = t.director.interpret('POP2');
    assert.equal(result.job,249);
    assert.equal(result.target,'DEWAR');
    return t.snapshot();
  })();
}

test('Paged POP2 opens POPSET11 from a saved login and allocates a private four-segment POPTEMP', async () => {
  const saved = await popVolume();
  const t = await popLogin(undefined, saved);
  const owner = t.director.process;
  // No host source, loader workspace, IMPI bootstrap or dictionary hand-off.
  const restore = [];
  for (const key of ['streamInput','interpreterFile','library','read']) {
    const original = t.director[key];
    t.director[key] = () => assert.fail('Unexpected startup call ' + key);
    restore.push(() => { t.director[key] = original; });
  }
  assert.equal(await t.line('POP2'), '\nEMAS POP2: V1.1  08/01/78\n\nSETPOP\n');
  for (const fn of restore) fn();
  const job = t.last;
  assert.ok(job.memory === owner.memory && job.activityOwner === owner);
  assert.ok(job.faults > 0 && job.slices > 1 && job.temporary.catalogueReads > 0);
  const dir = job.terminal;
  const entries = Array.from({length: 12}, (_,i) => dir.slice(extentTable+i*24,extentTable+(i+1)*24));
  const find = name => entries.find(e => new TextDecoder().decode(e.slice(1,1+e[0])) === name);
  const key = impiDirector.symbols.get('OBJKEY');
  assert.equal(new TextDecoder().decode(dir.slice(key+1,key+1+dir[key])), 'POPSET11');
  const scratch = find('POPTEMP');
  assert.equal(new DataView(scratch.buffer).getUint32(16), 64);
  assert.deepEqual(entries.filter(e => e[15] === 3).map(e => e[14]).sort((a,b)=>a-b), [64,65,66,67]);
  let out = '';
  for (const line of companion('factorial.in').toString().trimEnd().split('\n')) out += await t.line(line);
  assert.equal(out, '** 720\n');
  assert.equal(await t.line('1/2 =>'), '** 0.500\n');
  assert.equal(await t.line('2^3 =>'), '** 8.000\n');
  assert.match(await t.line('1 /= 2 =>'), /ERROR 2/);
  assert.equal(await t.line('fact(4) =>'), '** 24\n');
  await t.line('.END');
  assert.equal(t.phase,'command');
  assert.ok(t.director.process === owner);
  assert.doesNotMatch(await t.line('FILES'), /POPTEMP/);
  assert.equal(t.snapshot(),saved);
  await t.line('USERLIB(MYLIB)');
  await t.line('INSERTFILE(DEWAR)');
  assert.match(await t.line('POP2'), /SETPOP/);
  assert.equal(await t.line('2+3 =>'), '** 5\n');
  await t.line('.END');
  await t.line('USERLIB()');
  await t.line('DESTROY POPSET11');
  await assert.rejects(t.line('POP2'), /Supervisor request rejected/);
  assert.equal(t.phase,'command');
  assert.match(await t.line('FILES'), /DEWAR/);
});

test('Concurrent POP2 logins interleave and keep separate definitions', async () => {
  const system = new TimeShare(512,24,16);
  // A deliberate test-only spelling distinguishes the two stream 15 files.
  const changed = companion('popset11-reconstructed.txt').toString('ascii').replace('REV_', 'MYREV_');
  const saved = await popVolume();
  const other = JSON.parse(saved);
  other.find(([name]) => name === 'POPSET11')[1] = 'S' + changed;
  const a = await popLogin(system,saved), b = await popLogin(system, JSON.stringify(other));
  const run = system.runSlice.bind(system), turns = [];
  system.runSlice = () => {
    const job = run();
    if (job?.name === 'POP2' && turns.at(-1) !== job.id) turns.push(job.id);
    return job;
  };
  const both = (x,y=x) => Promise.all([a.line(x), b.line(y)]);
  await both('.POP2');
  assert.ok(turns.length >= 3);
  assert.notEqual(a.last.id,b.last.id);
  assert.deepEqual(await both('rev([1 2]) =>', 'myrev([3 4]) =>'), ['** [2 1]\n','** [4 3]\n']);
  await both('vars foo; 47 -> foo;', 'vars foo; 75 -> foo;');
  assert.deepEqual(await both('foo =>'), ['** 47\n','** 75\n']);
  await a.line('.END');
  assert.equal(await b.line('foo + 1 =>'), '** 76\n');
  await b.line('.END');
});

test('P2 loads POP-2 from the mounted system file and refuses a missing or damaged bootstrap', async () => {
  const t = await popLogin(undefined,await popVolume());
  const owner = t.director.process;
  const transfer = t.system.transfer.bind(t.system);
  const read = (at,n) => {
    const bytes = new Uint8Array(n);
    transfer(owner,at,bytes);
    return bytes;
  };
  assert.notEqual(t.director.call(169,'#POPBOOT','',3),0);
  const slot = read(popSlot,24);
  assert.equal(new TextDecoder().decode(slot.slice(1,9)), '#POPBOOT');
  assert.equal(new DataView(slot.buffer).getUint32(20),popAt);
  const header = read(popAt,16);
  for (const [at, good] of [[popSlot,slot],[popAt,header]]) {
    transfer(owner,at,Uint8Array.of(0),true);
    await assert.rejects(t.line('POP2'),/Missing or invalid #POPBOOT/);
    assert.equal(t.phase,'command');
    transfer(owner,at,good,true);
  }
  const reads = [];
  t.system.transfer = (job,at,bytes,write) => {
    if (job === owner && !write && at >= popAt && at < popAt+popSize)
      reads.push([at-popAt,bytes.length]);
    return transfer(job,at,bytes,write);
  };
  assert.match(await t.line('POP2'), /SETPOP/);
  assert.deepEqual(reads,[[256,4096],[4352,512],[4864,3328],[8192,4096],[12288,4096]]);
  assert.equal(await t.line('1/2 =>'), '** 0.500\n');
  await t.line('.END');
  assert.match(await t.line('IMP SUM,SUMO'), /9 STATEMENTS/);
  assert.equal(await t.line('RUN SUMO'),'Sum of squares = 385');
});
