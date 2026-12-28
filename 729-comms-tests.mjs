import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { System729 } from './docs/emas729.js';

const fresh = () => new System729(readFileSync('docs/emas729.rdu'));

test('729 PUT OUTPUT goes through a channel interrupt on each console', () => {
  const m = fresh();
  const { cpu } = m;
  const view = new DataView(cpu.memory.buffer);
  const start = cpu.startDevice;
  const step = cpu.step.bind(cpu);
  let pending;
  const replies = [0, 0];
  cpu.startDevice = selector => {
    if (selector === 303) {
      assert.equal(cpu.state, 2);
      assert.equal(pending, undefined);
      const port = view.getUint32(2304) - 1;
      const length = view.getUint32(2576);
      const sent = m.transmitted[port].length;
      const count = view.getUint32(2592);
      const bytes = cpu.memory.slice(0x37100, 0x37100 + length);
      assert.equal(start(selector), 0);
      assert.equal(start(296), 2); // no data transferred at issue
      assert.equal(start(303), 2);
      assert.equal(start(291), 2);
      assert.equal(m.transmitted[port].length, sent);
      pending = { port, sent, count, bytes, interrupts: 0 };
      return 0;
    }
    if (selector === 296 && pending) {
      const { port, sent, count, bytes, interrupts } = pending;
      assert.equal(cpu.state, 2);
      assert.equal(interrupts, 1);
      assert.equal(view.getUint32(2592), count + 1);
      assert.equal(cpu.memory[2596], 0);
      assert.equal(start(selector), 0);
      assert.deepEqual(m.transmitted[port].slice(sent), [...bytes]);
      replies[port]++;
      pending = undefined;
      return 0;
    }
    return start(selector);
  };
  cpu.step = () => {
    step();
    if (pending && cpu.state === 3 && cpu.interruptWeight === 12) {
      pending.interrupts++;
      assert.equal(cpu.memory[88], 303 & 255);
      assert.equal(view.getUint32(92), 0x48010000);
      assert.equal(m.transmitted[pending.port].length, pending.sent);
    }
  };
  for (const port of [1, 2]) {
    assert.deepEqual(m.console(port, '', 'GUEST' + port, 'EMAS', 'READ').slice(-2), ['EMPTY', ':']);
    assert.ok(replies[port - 1] >= 2);
    assert.equal(pending, undefined);
    assert.equal(cpu.store.flags, 0);
  }
});

test('729 failed output returns a data check through P3 without printing the damaged block', () => {
  const m = fresh();
  const { cpu } = m;
  const start = cpu.startDevice;
  const view = new DataView(cpu.memory.buffer);
  let count, result;
  cpu.startDevice = selector => {
    const status = start(selector);
    if (selector === 303) {
      assert.equal(status, 0);
      count = view.getUint32(2592);
      cpu.store.injectParity(0x37100);
    }
    if (selector === 296 && count !== undefined) result = status;
    return status;
  };
  assert.throws(() => m.run('', 'GUEST1', 'EMAS'), /Stopped in P2/);
  assert.equal(result, 3);
  assert.equal(view.getUint32(2592), count + 1);
  assert.equal(view.getUint32(92), 0x48090000);
  assert.equal(m.transmitted[0].length, 0);
});
