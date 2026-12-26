import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { compile918 } from './docs/imp-self.js';
import { Residency } from './docs/residency.js';

const program = compile918(readFileSync(new URL('./docs/residencys.txt', import.meta.url), 'utf8'));
const job = (pages, fields = {}) => ({ image: new Uint8Array(4096 * pages), ...fields });
const ops = (r) => r.transfers.map((t) => t.op);

test('E9.1 and E8.1 differ at exact fit, while the idle requirement suppresses empty kicks', () => {
  const r = new Residency(program, { core: 2, drum: 2, jobs: [job(2), job(1)] });
  assert.equal(r.counts.requiredDrum, 32767);
  r.wake(1);
  assert.equal(r.cpu.state, 2);
  assert.equal(r.cpu.paged, false);
  assert.equal(r.state(1), 'core');
  assert.deepEqual(ops(r), ['TOACTIVE', 'TOACTIVE']);
  r.wake(2);
  assert.equal(r.state(2), 'active');
  assert.deepEqual(r.counts, { core: 2, drum: 0, requiredCore: 2, requiredDrum: 1 });
});

test('E8.5 and E9.4 dirty pages reach disc before confirmation, then survive a new load', () => {
  const j = job(3);
  j.image[4096 + 32] = 7;
  const confirms = [];
  const r = new Residency(program, {
    core: 4,
    drum: 3,
    jobs: [j],
    confirm: (id) => {
      assert.equal(j.image[1], 11);
      assert.equal(j.image[j.image.length - 1], 37);
      confirms.push(id);
    },
  });
  r.wake(1);
  assert.deepEqual(r.runQueue, [1]);
  assert.equal(r.read(1, 1)[32], 7);
  r.write(1, 0, Uint8Array.of(11), 1);
  r.write(1, 2, Uint8Array.of(37), 4095);
  r.sleep(1, true);
  assert.equal(r.state(1), 'asleep');
  assert.equal(j.image[1], 0);
  assert.deepEqual(confirms, []);
  assert.deepEqual(ops(r).slice(-2), ['FROMCORE', 'FROMCORE']);
  assert.equal(r.counts.core, 4);
  assert.equal(r.counts.drum, 0);
  r.wake(1);
  assert.equal(r.read(1, 0)[1], 11);
  r.sleep(1);
  assert.deepEqual(ops(r).slice(-3), ['FROMACTIVE', 'FROMACTIVE', 'CONFIRM']);
  assert.deepEqual(confirms, [1]);
  assert.equal(r.counts.drum, 3);
  r.wake(1);
  assert.equal(r.read(1, 2)[4095], 37);
});

test('E8.3 faults beyond claimed pages leave the process unchanged', () => {
  const r = new Residency(program, { core: 3, drum: 3, jobs: [job(2, { initial: [0] })] });
  r.wake(1);
  const before = r.counts;
  assert.throws(() => r.fault(1, 2), /Claimed Memory/);
  assert.deepEqual(r.counts, before);
  assert.deepEqual(r.runQueue, [1]);
  r.fault(1, 1);
  assert.equal(r.counts.core, 1);
  assert.equal(r.counts.drum, 1);
});

test('E8.1 Held Up precedes Core Priority even when a new job has higher priority', () => {
  const r = new Residency(program, {
    core: 5,
    drum: 10,
    jobs: [job(3, { initial: [0, 1], priority: 8 }), job(3, { initial: [0, 1] }), job(2)],
  });
  r.wake(1);
  r.wake(2);
  r.fault(2, 2);
  r.fault(1, 2);
  assert.equal(r.state(1), 'held');
  r.wake(3);
  assert.equal(r.state(3), 'core');
  assert.equal(r.counts.requiredCore, 1);
  r.sleep(2, true);
  assert.deepEqual(r.runQueue, [1]);
  assert.equal(r.state(3), 'core');
  assert.equal(r.counts.requiredCore, 2);
  r.sleep(1);
  assert.deepEqual(r.runQueue, [3]);
});

test('E8.6 and E9.5 prune the two levels separately, copying dirty data on short sleep', () => {
  const j = job(2, { coreMask: 1, activeMask: 3 });
  const r = new Residency(program, { core: 3, drum: 3, jobs: [j] });
  r.wake(1);
  r.write(1, 0, Uint8Array.of(31));
  r.strobe(1);
  assert.equal(r.sites(1, 0).history, 1);
  r.strobe(1);
  assert.equal(r.sites(1, 0).history, 2);
  assert.equal(r.sites(1, 0).core, 0);
  assert.ok(r.sites(1, 0).drum);
  r.sleep(1, true);
  assert.equal(j.image[0], 31);
  assert.ok(r.sites(1, 0).drum);
  assert.equal(r.sites(1, 1).drum, 0);
  r.wake(1);
  r.fault(1, 0);
  assert.equal(r.read(1, 0)[0], 31);
});

test('E9.3 active-store pressure moves the process back to disc and admits the waiting job', () => {
  const first = job(3, { initial: [0, 1] });
  const r = new Residency(program, { core: 5, drum: 3, jobs: [first, job(2)] });
  r.wake(1);
  r.wake(2);
  assert.equal(r.state(2), 'active');
  r.write(1, 0, Uint8Array.of(51));
  r.withdraw(1);
  assert.deepEqual(r.runQueue, [2]);
  assert.equal(first.image[0], 51);
  assert.equal(r.state(1), 'active');
  r.sleep(2);
  assert.deepEqual(r.runQueue, [1]);
});

test('1973 Table 4 optionally supplies NCY2, NCY3, NCY4 and admission allowances', () => {
  const r = new Residency(program, {
    table4: true,
    core: 52,
    drum: 1016,
    jobs: [job(2), job(1, { demon: true })],
  });
  r.wake(1);
  r.wake(2);
  assert.equal(r.state(2), 'core');
  assert.equal(r.category(2).number, 2);
  assert.equal(r.counts.requiredCore, 13);
  assert.deepEqual(r.category(1), { number: 1, priority: 1, core: 44, restMs: 1000, lookMs: 125 });
  r.expire(1);
  assert.deepEqual(r.category(1), { number: 13, priority: 4, core: 39, restMs: 7500, lookMs: 750 });
  assert.equal(r.state(2), 'run');
  r.underused(1);
  assert.equal(r.category(1).number, 10);
  r.sleep(1, true);
  assert.equal(r.category(1).number, 8);
});

test('1973 NCY1 reduces an overflowing core working set to its master page', () => {
  const j = job(14, { demon: true, initial: Array.from({ length: 13 }, (_, i) => i) });
  const r = new Residency(program, { table4: true, core: 52, drum: 40, jobs: [j] });
  r.wake(1);
  assert.equal(r.counts.core, 39);
  r.fault(1, 13);
  assert.equal(r.category(1).number, 3);
  assert.equal(r.counts.core, 51);
  assert.ok(r.sites(1, 0).core);
  assert.equal(r.sites(1, 13).core, 0);
  r.fault(1, 13);
  assert.ok(r.sites(1, 13).core);
});

test('1973 profile loads only the master through drum and retains a clean page on withdrawal from core', () => {
  const j = job(2);
  j.image[4096] = 79;
  const r = new Residency(program, { table4: true, core: 52, drum: 1016, jobs: [j] });
  r.wake(1);
  assert.deepEqual(ops(r), ['TOACTIVE', 'TOCORE', 'DISC TO CORE']);
  assert.equal(r.read(1, 1)[0], 79);
  r.sleep(1, true);
  assert.deepEqual(ops(r).slice(-1), ['FROMCORE']);
  r.wake(1);
  assert.equal(r.read(1, 1)[0], 79);
  assert.deepEqual(ops(r).slice(-2), ['TOCORE', 'TOCORE']);
  r.sleep(1, false);
  assert.ok(!ops(r).includes('FROMACTIVE'));
});

test('E8.3 short job exits core instead of entering the Held Up queue', () => {
  const r = new Residency(program, {
    core: 4,
    drum: 8,
    jobs: [job(2, { initial: [0], shortJob: true }), job(3, { initial: [0, 1] })],
  });
  r.wake(1);
  r.wake(2);
  r.fault(2, 2);
  r.fault(1, 1);
  assert.equal(r.state(1), 'core');
  assert.equal(r.sites(1, 0).core, 0);
  r.sleep(2, true);
  assert.deepEqual(r.runQueue, [1]);
});

test('E8.5 incomplete DRUM output cannot release a dirty frame or signal CONFIRM', () => {
  const j = job(1);
  const completed = [];
  const r = new Residency(program, {
    core: 2,
    drum: 1,
    jobs: [j],
    confirm: (id) => completed.push(id),
  });
  r.wake(1);
  r.write(1, 0, Uint8Array.of(43));
  const firstFrame = 65536;
  r.cpu.store.injectParity(firstFrame);
  assert.throws(() => r.sleep(1), /Incomplete storage transfer/);
  assert.deepEqual(completed, []);
  assert.equal(r.sites(1, 0).core, 1);
  assert.equal(r.counts.core, 1);
  assert.equal(j.image[0], 0);
});

test('E9.4 copy without withdrawal confirms, retains drum sites and avoids duplicate disc writes', () => {
  const j = job(2);
  const r = new Residency(program, { core: 3, drum: 2, jobs: [j] });
  r.wake(1);
  r.write(1, 1, Uint8Array.of(96));
  r.checkpoint(1);
  assert.equal(j.image[4096], 96);
  assert.deepEqual(r.runQueue, [1]);
  assert.equal(r.counts.drum, 0);
  r.checkpoint(1);
  assert.equal(ops(r).filter((op) => op === 'FROMACTIVE').length, 1);
  assert.equal(ops(r).filter((op) => op === 'CONFIRM').length, 2);
});
