import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { assemble, emasOperations } from './docs/usercode.js';
import {
  diagnosticPages,
  dumpRecords,
  supervisorRecords,
  runTape,
  tapeBytes,
  tapeRecords,
  Tape4,
} from './docs/tape.js';
import { StateMachine } from './docs/states.js';
const ops = emasOperations(readFileSync('docs/asss.txt', 'utf8'));
function listing(name, sha) {
  const text = readFileSync('docs/' + name + '.txt', 'utf8');
  assert.equal(createHash('sha256').update(text).digest('hex'), sha);
  return assemble(text, ops);
}
const mag = listing('magipls', '66f7f9ffb59324a0a652c207dab64178a8e0c0c04d9b76bdef55ddc34f214010');
const dump = listing(
  'dumpsrce',
  '4dcca2478bf7d59b1c15034c3c9a3393e99ea1f2b151847aa0020610e81a0fef',
);
test('ERCC07 originals assemble with the opcode table from ASSS', () => {
  assert.equal(mag.instructions.length, 99);
  assert.equal(dump.instructions.length, 55);
  assert.deepEqual(
    [...new Uint8Array(mag.bytes.buffer, 0, 16)],
    [0, 0, 4, 40, 0, 0, 0, 16, 0, 0, 3, 80, 0, 0, 4, 8],
  );
  assert.equal(new DataView(mag.bytes.buffer).getUint32(mag.symbols.get('SUPTOP')), 0x3fffc);
  assert.equal(
    new DataView(mag.bytes.buffer).getUint32(mag.symbols.get('SENSCCW')),
    0x01040000 + mag.symbols.get('SENSDAT'),
  );
  assert.deepEqual(
    dumpRecords(dump).map((x) => x.length),
    [24, 44, 2896],
  );
  assert.equal(dump.symbols.get('FBLKL'), 2592);
  assert.equal(
    Buffer.from(dumpRecords(dump)[0]).toString('hex'),
    '0000100000000000050000184000002c0500100070000000',
  );
  assert.deepEqual(Buffer.from(tapeBytes(dumpRecords(dump))), readFileSync('docs/dump-ipl.tap'));
});
for (const old of [true, false])
  test(
    'MAGIPLS reads ' + (old ? '4120-byte' : '4096-byte') + ' blocks and runs a diagnostic in P2',
    () => {
      const pages = diagnosticPages();
      const input = tapeRecords(tapeBytes(supervisorRecords(mag, old, pages)));
      const { cpu, tape, completions, states } = runTape(input, 1024);
      assert.equal(cpu.state, 2);
      assert.deepEqual([...states], [3, 2]);
      assert.equal(cpu.pc, 0x3048);
      assert.equal(cpu.store.view.getUint32(0x4010), 75);
      assert.equal(cpu.scratch[36], 0xf00003);
      assert.equal(cpu.scratch[37] & 0xffff, 0x900);
      assert.deepEqual([...cpu.regs.slice(11, 15)], [0x4800, 0x3040, 0x4010, 0x3040]);
      assert.equal(completions, old ? 32 : 31);
      assert.equal(tape.log.filter((c) => c.command === 1).length, 2);
      assert.equal(tape.log.filter((c) => c.flags === 128).length, old ? 2 : 0);
      assert.equal(tape.position, input.length);
      assert.deepEqual(cpu.memory.slice(0x3000, 0x4000), pages[0]);
      assert.deepEqual(
        cpu.memory.slice(0x1600, 0x1780),
        mag.bytes.slice(mag.symbols.get('EOIPL'), mag.symbols.get('EOIPL') + 384),
      );
    },
  );
for (const kib of [768, 1024])
  test('DUMPSRCE preserves pages before overwrite, saves P3 R7 and detects ' + kib + ' KiB', () => {
    const boot = tapeRecords(readFileSync('docs/dump-ipl.tap'));
    const n = kib / 4;
    const { cpu, tape, addressErrors } = runTape(boot, kib, (c) => {
      c.regs[7] = 0x12345678;
      for (let i = 0; i < c.memory.length; i++) c.memory[i] = ((i >> 12) + i * 17) & 255;
      c.store.storageKey(0x64000, false, 0x30);
    });
    assert.equal(cpu.state, 3);
    assert.ok(tape.unloaded);
    assert.equal(tape.position, 0);
    assert.equal(tape.records.length, 3 + n + 1);
    assert.equal(tape.polls, 2 * (n + 1));
    assert.equal(addressErrors, 1 + (256 - n) * 8);
    assert.equal(cpu.regs[15], 92);
    assert.deepEqual(
      tape.log.slice(0, 8).map((x) => x.command),
      [5, 5, 5, 3, 3, 2, 2, 2],
    );
    const saved = tape.records.slice(3, -1);
    for (const [page, b] of saved.entries()) {
      assert.equal(b.length, 4096);
      const expected = Uint8Array.from({ length: 4096 }, (_, i) => (page + i * 17) & 255);
      // The IPL chain and CAW occupy these bytes before core is written.
      if (page === 0) {
        expected.set(boot[0]);
        expected.set(boot[1], 24);
        expected.fill(0, 72, 76);
      }
      assert.deepEqual(b, expected);
    }
    const trailer = tape.records.at(-1);
    assert.equal(trailer.length, 2592);
    assert.equal(new DataView(trailer.buffer).getUint32(156), 0x12345678);
    assert.equal(trailer[544 + 0x64000 / 512] & 0xf0, 0x30);
  });
test('truncated supervisor transfer stops in the original P3 error path', () => {
  const input = supervisorRecords(mag, false, diagnosticPages());
  input[input.length - 1] = new Uint8Array(4000);
  const { cpu } = runTape(input, 1024);
  assert.equal(cpu.state, 3);
  assert.equal(cpu.pc, mag.origin + mag.symbols.get('IDLE'));
  assert.equal(cpu.store.view.getUint32(mag.origin + mag.symbols.get('CSWS') + 4), 0x48410060);
});
test('tape image rejects damaged trailers and incomplete bootstrap', () => {
  const image = tapeBytes([null, new Uint8Array([1, 2, 3])]);
  assert.deepEqual(tapeRecords(image), [null, new Uint8Array([1, 2, 3])]);
  image[12] = 4;
  assert.throws(() => tapeRecords(image), /framing/);
  assert.throws(
    () => new Tape4(new StateMachine({ bytes: [], codeEnd: -1 }), [new Uint8Array(8)]).load(),
    /length/,
  );
});

test('MAGIPLS reads the load switches and tolerates a record longer than the 26-byte probe', () => {
  const records = supervisorRecords(mag, false, diagnosticPages());
  const cpu = new StateMachine({ bytes: [], codeEnd: -1 }, 1024 * 1024);
  const tape = new Tape4(cpu, records, 0x315);
  tape.load();
  assert.equal(cpu.store.view.getUint16(2), 0x315);
  for (let i = 0; tape.log.length < 5 && i < 540000; i++) tape.step();
  assert.equal(tape.log.at(-1)?.length, 26);
  assert.equal(cpu.store.view.getUint32(92), 0x48010000);
  assert.equal(cpu.startDevice(0x315), 2);
  assert.equal(cpu.testDevice(0x316), 3);
  assert.equal(tape.position, 4);
});
test('MAGIPLS uses its original skip-to-mark path, rejecting truncated tapes', () => {
  const records = supervisorRecords(mag, true, diagnosticPages());
  records.splice(2, 1);
  assert.throws(() => runTape(records, 1024), /Missing tape mark/);
});
