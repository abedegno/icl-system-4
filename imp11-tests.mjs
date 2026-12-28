import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { specimen, unpackPerm, verifyDisks } from './deimos-perm.mjs';
import { compile11, decodeTape } from './imp11.mjs';

const file = (name) => readFileSync(new URL('examples/imp11/' + name, import.meta.url));
const source = file('sum.imp').toString('ascii');
const tape = file('sum.bin');

test('GitHub Pages serves the verified IMP-11 files', () => {
  for (const name of ['sum.imp', 'sum.bin', 'sum.lst']) {
    assert.deepEqual(readFileSync(new URL('docs/imp11/' + name, import.meta.url)), file(name));
  }
});

test('IMP11S reproduces the absolute tape and 4/75 listing', () => {
  const job = compile11(source);
  assert.deepEqual(job.tape, tape);
  assert.equal(job.listing + job.octal + '\n', file('sum.lst').toString('ascii'));
  assert.match(job.listing, /ERCC IMP-11 COMPILER 7\.10/);
  assert.match(job.listing, /;STMTS FAULTS\n; +27 +0\n/);
  assert.equal(job.entry, 0o1110);
  assert.deepEqual(
    job.records.map((r) => [r.address, r.data.length]),
    [
      [0, 6],
      [0o34, 44],
      [0o1110, 70],
      [0o1216, 10],
    ],
  );
  const [header, , code, constants] = job.records;
  assert.equal(header.data.readUInt16LE(), job.entry);
  assert.equal(header.data.readUInt16LE(2), constants.address + constants.data.length + 2);
  assert.equal(code.data.readUInt16LE(), 0o12706); // MOV #SYSSTK,SP
  assert.equal(code.data.readUInt16LE(2), header.data.readUInt16LE(4));
  assert.equal(code.data.readUInt16LE(10), 0o104411); // TRAP 9 decimal
  assert.equal(code.data.readUInt16LE(12), 20); // bytes under the first display
  assert.equal(code.data.readUInt16LE(18), 0o104404); // TRAP 4
  assert.equal(code.data.readUInt16LE(66), 0o1363); // BNE back to store of I
  assert.equal(code.data.readUInt16LE(68), 0o104405); // TRAP 5
  assert.deepEqual(
    [0, 2, 4, 6, 8].map((i) => constants.data.readUInt16LE(i)),
    [65535, 0, 0, 42, job.entry],
  );
});

test('reject truncated, damaged and unterminated tapes', () => {
  const bad = Buffer.from(tape);
  bad[95] ^= 1;
  assert.throws(() => decodeTape(bad), /checksum/);
  assert.throws(() => decodeTape(tape.subarray(0, -1)), /extent/);
  assert.throws(() => decodeTape(tape.subarray(0, -7)), /Missing transfer/);
  assert.throws(() => decodeTape(Buffer.concat([tape, tape])), /after transfer/);
});

test('an undeclared K triggers the Edinburgh diagnostic and no result', () => {
  assert.throws(() => compile11(source.replace('J=J+I', 'J=J+K')), /25 FAULT +16/);
  assert.throws(() => compile11(source.split('%ENDOFPROGRAM')[0]), /Unexpected EOF/);
});

// Separate implementation of the target processor. Let the absolute loader
// set PC and inspect memory only after the test deck has stopped itself.
test(
  'SIMH PDP-11/45 executes compiler output without deposits or PC overrides',
  { skip: !process.env.PDP11 && 'Set PDP11 to the SIMH pdp11 executable' },
  (t) => {
    const cwd = mkdtempSync(join(tmpdir(), 'imp11-'));
    t.after(() => rmSync(cwd, { recursive: true, force: true }));
    writeFileSync(join(cwd, 'test.ini'), 'set cpu 11/45\nload job.bin\nex pc\nstep 5000\nex 176-200\nquit\n');
    for (const [deck, i, sum] of [
      [source, 10, 55],
      [source.replace('1,1,10', '1,1,5'), 5, 15],
      [source.replace('1,1,10', '1,1,100'), 100, 5050],
      [source.replace('1,1,10', '10,-1,1'), 1, 55],
      [source.replace('J=J+I', '%IF I>5 %THEN J=J+I'), 10, 40],
      [source.replace('CONTROL 4', 'CONTROL 5'), 10, 55],
    ]) {
      writeFileSync(join(cwd, 'job.bin'), compile11(deck).tape);
      const log = execFileSync(resolve(process.env.PDP11), ['test.ini'], {
        cwd,
        encoding: 'utf8',
        timeout: 15000,
      });
      assert.match(log, /^PC:\s+001110/m);
      assert.match(log, /HALT instruction, PC: 000110/);
      const words = [...log.matchAll(/^(176|200):\s+([0-7]+)/gm)].map((m) => parseInt(m[2], 8));
      assert.deepEqual(words, [i, sum], log);
    }
  },
);

test('DEIMOS disk chains and installed PERMs', { skip: !process.env.DEIMOS_RX02 }, () => {
  assert.deepEqual(verifyDisks(process.env.DEIMOS_RX02).map(disk => disk.files), [47, 52, 14, 52]);
});

for (const [name, hash, size, steps, getid, pon] of [
  ['PERM1Y', '64c5ca75097830e7c153b56d09d1dc4555e0e0f688967eba22da67bbb5b18680', 1662, 3, '020042', '022474'],
  ['PERM2Y', '6759e1d61c61da322026353352ca5cc28276c8ae38456467ec3adca552e8fa79', 1658, 2, '020044', '022500'],
]) {
  test(name + ' preserves the DEC records and DEIMOS entry instructions', () => {
    const bytes = specimen(name);
    assert.deepEqual(readFileSync(new URL('docs/imp11/' + name + '.bin', import.meta.url)), bytes);
    assert.equal(createHash('sha256').update(bytes).digest('hex'), hash);
    const image = unpackPerm(bytes);
    assert.equal(image.length, size);
    assert.equal(image.readUInt16LE(0), 0o12700); // MOV #-2,R0
    assert.equal(image.readInt16LE(2), -2);
    assert.equal(image.readUInt16LE(parseInt(getid, 8) - 0o20000), 0o104014);
    assert.equal(image.readUInt16LE(parseInt(pon, 8) - 0o20000), 0o104002);
    // Sixth pointer after the entry branches. SGETID in PERM2S is
    // EMT GETID / MOV R0,R1 / RTS PC.
    const routine = image.readUInt16LE(0o26) - 0o20000;
    assert.deepEqual([0, 2, 4].map(i => image.readUInt16LE(routine + i)), [0o104014, 0o10001, 0o207]);
    const time = image.readUInt16LE(0o36);
    const date = image.readUInt16LE(0o40);
    if (name === 'PERM2Y') {
      assert.equal(time, 0o20000 + size);
      assert.equal(date, time);
    } else {
      assert.equal(date, time + 4);
      assert.equal(date + 6, 0o20000 + size);
    }
    const damaged = Buffer.from(bytes);
    damaged[11] ^= 1;
    assert.throws(() => unpackPerm(damaged), /checksum/);
    assert.throws(() => unpackPerm(bytes.subarray(0, -7)), /missing record/);
  });

  test(name + ' normal and kill entries reach GETID and PON in SIMH', { skip: !process.env.PDP11 }, t => {
    const cwd = mkdtempSync(join(tmpdir(), 'deimos-'));
    t.after(() => rmSync(cwd, { recursive: true, force: true }));
    writeFileSync(join(cwd, 'perm.bin'), specimen(name));
    // Map virtual 160000 to scratch RAM at 40000 for the task's private data.
    // Stop before each EMT. No DEIMOS service is installed or intercepted.
    writeFileSync(join(cwd, 'test.ini'), `set cpu 11/45
load perm.bin
dep kipar0 0
dep kipar1 200
dep kipar7 400
dep kipdr0 77406
dep kipdr1 77406
dep kipdr7 77406
dep mmr0 1
dep sp 10000
dep 40030 12345
dep r0 1234
dep pc 20010
step ${steps}
ex r5
dep sp 10000
dep pc 20000
step 20
ex r0-r5
ex sp
quit
`);
    const log = execFileSync(resolve(process.env.PDP11), ['test.ini'], { cwd, encoding: 'utf8', timeout: 15000 });
    assert.ok(log.includes('PC: ' + getid + ' (EMT 14)'), log);
    assert.match(log, /^R5:\s+001234/m);
    assert.ok(log.includes('PC: ' + pon + ' (EMT 2)'), log);
    assert.match(log, /^R0:\s+162424/m); // byte-swapped task ID
    assert.match(log, /^R1:\s+000002/m);
    assert.match(log, /^R3:\s+177776/m);
    assert.match(log, /^SP:\s+010000/m);
  });
}
