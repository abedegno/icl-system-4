import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { compileJobs, JobsExecutive } from './docs/jobs.js';
import { TimeShare } from './docs/timeshare.js';
const code = compileJobs(readFileSync(new URL('./docs/jobs.txt', import.meta.url), 'utf8'));
const short = compileJobs("%begin\n%printtext 'OK'\n%endofprogram\n");
const long = compileJobs(`%begin
%integer i,k
k=0
%printtext 'START'
%cycle i=1,1,40000
 k=k+1
%repeat
write(k,0)
%endofprogram
`);
const config = {
  users: [
    { name: 'GUEST1', password: 'ONE' },
    { name: 'GUEST2', password: 'TWO' },
  ],
  problems: [
    { name: 'PRIVATE', users: ['GUEST2'], program: short },
    { name: 'HELLO', users: ['GUEST1', 'GUEST2'], program: short },
    { name: 'LONG', users: ['GUEST1', 'GUEST2'], program: long },
  ],
  maxOnline: 2,
  maxBatch: 1,
};
function setup(maxOnline = 2, maxBatch = 1) {
  return new JobsExecutive(code, { ...config, maxOnline, maxBatch }, new TimeShare(1024, 24));
}
function trace(jobs) {
  return jobs.events.map((e) => e.action + ' ' + e.id);
}
test('G1.1, G1.2, G1.5 and G1.6 check credentials and Problem access in the paged Executive', () => {
  const x = setup();
  const before = x.process.userInstructions;
  assert.equal(x.login(1, 'GUEST1', 'WRONG', 'HELLO').reason, 'Credentials');
  assert.equal(x.batch('UNKNOWN', 'WRONG').reason, 'Credentials');
  assert.equal(x.login(1, 'GUEST1', 'ONE', 'PRIVATE').reason, 'Problem unavailable');
  assert.equal(x.batch('GUEST1', 'ONE', 'PRIVATE').reason, 'Problem unavailable');
  assert.equal(x.batch('GUEST1', 'ONE', 'UNKNOWN').reason, 'Problem unavailable');
  assert.deepEqual(x.batch('GUEST1', 'ONE'), { ok: true, id: 0, reason: '' });
  assert.equal(x.process.status, 'input');
  assert.ok(x.process.userInstructions > before);
  assert.ok(x.process.faults > 0);
  assert.deepEqual(trace(x), []);
  assert.deepEqual(x.system.runQueue, []);
  assert.equal(x.login(1, 'GUEST2', 'TWO', 'PRIVATE').id, 1);
  assert.equal(x.login(1, 'GUEST1', 'ONE', 'HELLO').reason, 'Console busy');
  assert.equal(x.read(86528 + 4, 4).getUint32(0), 1);
  assert.deepEqual(x.run(), [{ id: 1, output: 'OK' }]);
  assert.equal(x.read(86528 + 4, 4).getUint32(0), 0);
  assert.equal(x.login(1, 'GUEST1', 'ONE', 'HELLO').id, 2);
  assert.deepEqual(x.run(), [{ id: 2, output: 'OK' }]);
});
test('G1.7 and G1.8 create a master before admission and release it without removing the Problem', () => {
  const x = setup(0);
  assert.equal(x.batch('GUEST1', 'ONE', 'HELLO').id, 1);
  assert.equal(x.login(1, 'GUEST1', 'ONE', 'HELLO').reason, 'No capacity');
  assert.deepEqual(x.online, []);
  assert.deepEqual(x.offline, [1]);
  assert.equal(x.system.jobs.length, 1);
  assert.deepEqual(trace(x), ['CREATOR1 1']);
  const m = x.read(86016 + 20, 4).getUint32(0),
    master = x.read(m, 4096);
  const pointer = (i) => master.getUint32(i * 8) - m;
  for (let i = 0; i < 17; i++) {
    const size = master.getUint32(i * 8 + 4);
    assert.ok(size > 0 && pointer(i) + size <= 4096);
    if (i > 0) assert.equal(pointer(i), pointer(i - 1) + master.getUint32((i - 1) * 8 + 4));
  }
  assert.equal(master.getUint32(136) + master.getUint32(140), m + 4096);
  assert.equal(master.getUint32(pointer(1) + 40), 2000000);
  assert.equal(master.getUint32(pointer(10)), 2000000);
  for (const i of [2, 3, 4, 11, 12, 14, 15, 16]) assert.equal(master.getUint32(pointer(i)), 0);
  assert.equal(master.getUint32(pointer(6) + 64), m + pointer(6) + 128);
  assert.equal(master.getUint32(pointer(7) + 64), m + pointer(7) + 80);
  assert.equal(master.getUint32(pointer(8)), m + 12288);
  assert.equal(master.getUint32(pointer(9)), m + pointer(9) + 4);
  assert.equal(master.getUint32(pointer(13)), m + pointer(13) + 4);
  assert.equal(x.terminate(1).ok, false);
  x.reschedule(1);
  assert.deepEqual(x.run(), [{ id: 1, output: 'OK' }]);
  assert.equal(new Uint8Array(x.read(m, 16384).buffer).some(Boolean), false);
  assert.equal(x.batch('GUEST1', 'ONE', 'HELLO').id, 2);
  assert.deepEqual(x.run(), [{ id: 2, output: 'OK' }]);
});
test('G1.3 and G1.9 hand over a batch slot in termination order and enforce separate batch capacity', () => {
  const x = setup();
  for (let i = 0; i < 3; i++) assert.equal(x.batch('GUEST1', 'ONE', 'HELLO').id, i + 1);
  assert.deepEqual(x.online, [1]);
  assert.deepEqual(x.offline, [2, 3]);
  assert.deepEqual(
    x.run(),
    [1, 2, 3].map((id) => ({ id, output: 'OK' })),
  );
  assert.deepEqual(trace(x), [
    'CREATOR1 1',
    'CREATOR2 1',
    'CREATOR1 2',
    'CREATOR1 3',
    'DESTROYER2 1',
    'DESTROYER1 1',
    'CREATOR2 2',
    'DESTROYER2 2',
    'DESTROYER1 2',
    'CREATOR2 3',
    'DESTROYER2 3',
    'DESTROYER1 3',
  ]);
  assert.deepEqual(x.system.runQueue, []);
});
test('G1.4 requests console logout through Director and waits for PROGTERM', () => {
  const x = setup(1);
  const { id } = x.login(1, 'GUEST1', 'ONE', 'LONG');
  x.overload(0);
  assert.deepEqual(x.online, [id]);
  assert.equal(trace(x).at(-1), 'LOGOUT 1');
  x.overload(0);
  assert.equal(trace(x).filter((event) => event === 'LOGOUT 1').length, 1);
  assert.equal(x.terminate(id).ok, true);
  assert.deepEqual(x.online, []);
  assert.deepEqual(trace(x).slice(-2), ['DESTROYER2 1', 'DESTROYER1 1']);
});
test('G1.4 makes a running batch process offline and resumes its interrupted image', () => {
  const x = setup(1);
  const { id } = x.batch('GUEST1', 'ONE', 'LONG');
  const child = x.system.jobs[1];
  for (let i = 0; i < 10; i++) x.system.runSlice();
  assert.equal(child.output, 'START');
  assert.ok(child.userInstructions > 5000);
  x.overload(0);
  assert.equal(child.record, 0);
  const master = x.read(86016 + 20, 4).getUint32(0);
  const run = x.read(master + 8, 4).getUint32(0);
  assert.ok(x.read(run + 104, 4).getUint32(0) >= 2000000);
  assert.deepEqual(x.offline, [id]);
  assert.deepEqual(x.system.runQueue, []);
  x.reschedule(1);
  assert.deepEqual(x.online, [id]);
  assert.deepEqual(x.run(), [{ id, output: 'START 40000' }]);
  assert.deepEqual(trace(x), [
    'CREATOR1 1',
    'CREATOR2 1',
    'DESTROYER2 1',
    'CREATOR2 1',
    'DESTROYER2 1',
    'DESTROYER1 1',
  ]);
});
test('G0.2 completes each serial update of the two schedule-table copies', () => {
  const x = setup();
  for (let i = 1; i <= 3; i++) {
    x.batch('GUEST1', 'ONE', 'HELLO');
    const master = x.read(86016, 928),
      first = x.read(90112, 928),
      second = x.read(94208, 928);
    assert.equal(master.getUint32(908), i);
    assert.deepEqual(new Uint8Array(first.buffer), new Uint8Array(master.buffer));
    assert.deepEqual(new Uint8Array(second.buffer), new Uint8Array(first.buffer));
    assert.equal(new Uint8Array(x.read(73728 + 48, 16).buffer).some(Boolean), false);
  }
});
test('a termination crossing an overload removal cannot restart a completed program', () => {
  const x = setup(1);
  const { id } = x.batch('GUEST1', 'ONE', 'HELLO');
  x.overload(0);
  assert.equal(x.system.jobs[1].status, 'finished');
  assert.deepEqual(x.offline, []);
  assert.deepEqual(trace(x), ['CREATOR1 1', 'CREATOR2 1', 'DESTROYER2 1', 'DESTROYER1 1']);
  x.reschedule(1);
  assert.deepEqual(x.run(), [{ id, output: 'OK' }]);
  assert.equal(x.system.jobs.length, 2);
  assert.deepEqual(x.run(), []);
});
