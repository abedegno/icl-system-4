import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { tapeBytes, tapeRecords } from './docs/tape.js';
import { System729 } from './docs/emas729.js';
import { recover, recoveryRecords } from './729-tape.mjs';

const disc = readFileSync(new URL('./docs/emas729.rdu', import.meta.url));
const count = disc.length / 4096;
for (const old of [false, true]) {
  const size = old ? 4120 : 4096;
  test('MAGIPLS to local P2 recovery and 729 disc IPL, ' + size + ' bytes', () => {
    const records = tapeRecords(tapeBytes(recoveryRecords(disc, old)));
    assert.equal(records.length, count + (old ? 32 : 31));
    // Leave nonzero identification bytes in each old-format data record.
    if (old) for (const block of records.slice(-count)) block.fill(0xa5, 0, 24);
    const { cpu, tape, volume } = recover(records, disc.length);
    assert.equal(cpu.state, 2);
    assert.equal(cpu.regs[12], 0x3040);
    assert.equal(cpu.regs[13], 0x4000);
    assert.equal(tape.position, records.length);
    assert.equal(tape.unloaded, true);
    assert.equal(tape.polls, 2 * count);
    assert.equal(tape.log.filter(x => x.flags === 128).length, old ? count + 2 : 0);
    assert.equal(disc.compare(volume), 0);
    const m = new System729(volume);
    assert.ok(m.run('', 'GUEST1', 'EMAS').includes('EDINBURGH MULTI-ACCESS SYSTEM'));
    assert.ok(m.run('WORK').includes('WORK COMPLETE'));
  });
}

test('Short final tape record leaves a partially written RDU without an IPL', () => {
  const records = recoveryRecords(disc);
  records[records.length - 1] = records.at(-1).subarray(0, 4000);
  const { cpu, tape, volume } = recover(records, disc.length);
  assert.equal(cpu.state, 2);
  assert.equal(tape.unloaded, false);
  assert.equal(cpu.store.view.getUint32(92), 0x48410060);
  assert.equal(disc.compare(volume, 4096, disc.length - 4096, 4096, disc.length - 4096), 0);
  assert.deepEqual(volume.slice(0, 4096), new Uint8Array(4096));
  assert.deepEqual(volume.slice(-4096), new Uint8Array(4096));
});

test('Reject an invalid IPL before touching disc', () => {
  const records = recoveryRecords(disc, true);
  records.at(-count)[24] ^= 1;
  const { tape, volume } = recover(records, disc.length);
  assert.equal(tape.unloaded, false);
  assert.equal(tape.position, records.length - count + 1);
  assert.ok(volume.every(x => x === 0));
});

test('Unmodified MAGIPLS enters LOOP even for a zero additional-page count', () => {
  const records = recoveryRecords(disc).slice(0, -count);
  const first = records.at(-2);
  new DataView(first.buffer).setUint32(0, 4095);
  // A payload that only idles rules out a read issued by recovery itself.
  first.set([0x80, 0, 0, 0], 64);
  // The second page is still consumed, then BCT decrements zero to -1.
  // The adapter detects the next read at end of tape before any P2 entry.
  assert.throws(() => recover(records, disc.length), /End of tape/);
});
