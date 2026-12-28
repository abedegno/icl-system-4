import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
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
