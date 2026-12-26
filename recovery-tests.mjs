import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildRecovery, newVolume, Recovery } from './docs/recovery.js';
const source = (name) => readFileSync(new URL('./docs/' + name + '.txt', import.meta.url), 'utf8');
const code = buildRecovery(source('mains'), source('directors'), source('prioritys'));
function run(image, options = {}, stop = 4) {
  const r = new Recovery(code, image, options);
  let stage;
  do stage = r.advance();
  while (stage < stop);
  assert.equal(stage, stop);
  return r;
}
const file = 4096,
  receiver = 8192,
  index = 512;
const values = [31, 58];
function check(r) {
  const d = r.disc;
  assert.equal(d.getInt32(8), 0);
  assert.equal(d.getInt32(12), 1);
  assert.equal(d.getInt32(receiver + 16), 2);
  assert.equal(d.getInt32(receiver + file), 89);
  assert.deepEqual([d.getInt32(file), d.getInt32(file + 4)], [31, 89]);
  for (const base of [0, receiver]) {
    assert.equal(d.getInt32(base + index + 12), 0);
    assert.equal(d.getInt32(base + index + 28), 0);
  }
  assert.deepEqual(
    r.system.jobs.map((j) => j.status),
    Array(2).fill('finished'),
  );
}
test('EMAP MAIN wakes the receiver and separates CONFIRM 93 from both replies', () => {
  const r = new Recovery(code, newVolume(), { values });
  assert.equal(r.advance(), 1);
  assert.equal(r.word(56), 2);
  // INHIBIT removes the priority entry, retaining the queued WAKE.
  const v = new DataView(r.system.cpu.memory.buffer, 0x40000);
  const wake = 32768 + 16 * 92;
  assert.equal(v.getUint8(wake + 13), 0);
  assert.equal(v.getUint8(wake + 14), 0);
  const slot = v.getInt32(wake);
  assert.ok(slot > 0);
  assert.equal(v.getInt32(40960 + 32 * (slot - 1) + 12), 202);
  assert.equal(v.getInt32(38308), 3);
  assert.equal(r.disc.getInt32(8), 2);
  assert.equal(r.advance(), 2);
  assert.equal(v.getUint8(wake + 13), 1);
  assert.equal(v.getInt32(wake), 0);
  assert.equal(v.getInt32(38308), 2);
  assert.ok(v.getInt32(48400));
  assert.equal(v.getInt32(38240 + 12), 202);
  assert.equal(r.word(12288 + 12), 89);
  assert.equal(r.disc.getInt32(receiver + file), 0);
  assert.equal(r.advance(), 3);
  assert.equal(r.disc.getInt32(receiver + file), 89);
  assert.equal(r.word(24), 0);
  assert.equal(r.advance(), 4);
  assert.equal(v.getInt32(38240 + 12), 201);
  assert.equal(v.getInt32(38308), 0);
  assert.equal(v.getInt32(48400), 0);
  assert.deepEqual(r.writes, [1, 2, 1]);
  assert.deepEqual(
    r.system.jobs.map((j) => j.calls),
    [2, 2],
  );
  assert.deepEqual([r.word(48), r.word(52), r.word(60)], [2, 2, 2]);
  for (let i = 0; i < 2; i++) {
    const receipt = 2048 + 32 * i,
      reply = 2176 + 32 * i;
    assert.equal(r.word(receipt + 4), 93);
    assert.equal(r.word(reply + 4), 202);
    assert.equal(r.ram.getUint8(receipt + 11), i + 1);
    assert.equal(r.ram.getUint8(reply + 11), i + 1);
  }
  check(r);
});
for (const cut of [1, 2, 3])
  test('EMAP DISCSTART restores just the disc after barrier ' + cut, () => {
    const first = run(newVolume(), { values }, cut);
    const image = first.image.slice();
    first.system.cpu.memory.fill(0);
    first.image.fill(0);
    const r = run(image, { values: [3, 4], quantum: cut === 3 ? 1 : 47 });
    assert.deepEqual([r.word(40), r.word(44)], [2, cut === 3 ? 2 : 0]);
    check(r);
    const clean = run(r.image.slice());
    assert.deepEqual(clean.writes, []);
    assert.equal(clean.word(40), 0);
    check(clean);
  });
test('EMAP repeated failure preserves serials, then returns identical files', () => {
  let image = newVolume();
  for (const stop of [1, 2, 3, 3]) image = run(image.slice(), { values, quantum: 999 }, stop).image;
  const replay = run(image.slice());
  assert.equal(replay.word(44), 2);
  assert.deepEqual(replay.image, run(newVolume(), { values }).image);
});
test('EMAP service mask survives a restart and rejects both file changes', () => {
  const first = run(newVolume(), { permit: false }, 2);
  const r = run(first.image.slice());
  assert.equal(r.word(88), 2);
  assert.equal(r.disc.getInt32(receiver + 16), 0);
  assert.deepEqual([r.disc.getInt32(file), r.disc.getInt32(file + 4)], [-1, -1]);
});
test('EMAP INDEXDESTROY releases one index and clears only its file', () => {
  const image = run(newVolume(), { values }).image;
  for (const id of [1, 2]) {
    const r = run(image.slice(), { removeUser: id });
    const start = (id - 1) * receiver;
    assert.equal(r.disc.getInt32(start + index), 0);
    assert.equal(r.disc.getInt32(start + index + 4), 1);
    assert.ok(r.image.slice(start + file, start + receiver).every((x) => x === 0));
    const other = receiver - start;
    assert.deepEqual(r.image.slice(other, other + receiver), image.slice(other, other + receiver));
    assert.deepEqual(r.writes, [id]);
  }
});
test('EMAP rejects a wrong volume, inconsistent checkpoint or altered replay', () => {
  const first = run(newVolume(), { values }, 3);
  for (const [offset, reason] of [
    [0, 11],
    [receiver + 4, 12],
    [receiver + file, 54],
    [76, 58],
    [index + 20, 45],
    [receiver + index + 4, 33],
    [receiver + file + 20, 57],
  ]) {
    const image = first.image.slice();
    new DataView(image.buffer).setInt32(offset, 0);
    assert.throws(() => run(image), new RegExp('PROTECT ' + reason));
  }
});
test('EMAP sender and receiver both leave the run queue until the guest signals them', () => {
  const r = run(newVolume(), { quantum: 19 }, 1);
  assert.deepEqual(r.system.runQueue, []);
  for (const job of r.system.jobs) assert.equal(r.system.cpu.memory[job.record + 125], 5);
  assert.equal(r.advance(), 2);
  assert.equal(r.system.cpu.memory[r.system.jobs[0].record + 125], 5);
  assert.equal(r.advance(), 3);
  assert.equal(r.advance(), 4);
  assert.deepEqual(r.system.runQueue, []);
});
test('recovery MAIN is non-paged P2 code with no third process record', () => {
  const r = new Recovery(code, newVolume());
  const cpu = r.system.cpu,
    step = cpu.step.bind(cpu);
  let instructions = 0;
  cpu.step = () => {
    if (cpu.pc >= 0x2a000 && cpu.pc < 0x2a000 + code.main.sections[0].length) {
      assert.equal(cpu.state, 2);
      assert.equal(cpu.paged, false);
      assert.equal(cpu.paging.key, 2);
      instructions++;
    }
    step();
  };
  assert.deepEqual(
    r.system.jobs.map((j) => j.name),
    ['Sender', 'Receiver'],
  );
  while (r.advance() < 4) {}
  assert.ok(instructions > 500);
});

test('E2.3 CONFIRM preserves both halves of the old source service on replay', () => {
  const image = run(newVolume(), { values }, 1).image.slice();
  image.set([0xab, 0xcd], 64 + 8);
  const r = run(image);
  assert.equal(r.ram.getUint32(2048 + 2), 201 * 65536 + 0xabcd);
  assert.equal(r.ram.getUint32(2048 + 6), 93 * 65536);
  assert.equal(r.ram.getUint16(2048 + 10), 0x101);
});
