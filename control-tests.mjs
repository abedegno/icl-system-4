import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Control, dep, faultCase } from './docs/control4.js';
import { Trial, compileTrial } from './docs/control-trial.js';
import { MainQueue } from './docs/priority.js';
const code = compileTrial(
  ...['prioritys', 'residencys', 'jobs'].map((n) =>
    readFileSync(new URL('./docs/' + n + '.txt', import.meta.url), 'utf8'),
  ),
);
test('C1 and C2 read the P4 parity cause, report scratchpad failure and halt without dumping', () => {
  const c = new Control();
  assert.equal(c.interrupt('scratch'), 'HALT');
  assert.equal(c.cpu.state, 4);
  assert.equal(c.cpu.regs[15], 4);
  assert.match(c.paper[0], /SCRATCHPAD/);
  assert.equal(c.dumps.size, 0);
  assert.deepEqual(c.trace.slice(-4), ['P4 SWITCH4', 'P4 PADFAIL', 'P4 MESSAGE', 'P4 HALT']);
});
test('C3 checks every byte, records multiple affected modules and distinguishes loss of the first', () => {
  const c = new Control();
  c.cpu.store.injectParity(65535);
  assert.equal(c.interrupt('core', 2048), 'HALT');
  assert.equal(c.probes, 65536);
  assert.equal(c.d.getUint32(dep.modules), 0x01000001);
  assert.match(c.paper[0], /FIRST CORE/);
  const other = new Control();
  assert.equal(other.interrupt('core', 32768), 'IOFAIL');
  assert.equal(other.probes, 65536);
  assert.equal(other.d.getUint32(dep.modules), 256);
  assert.equal(other.action, 'engineers');
  assert.ok(other.trace.includes('P3 CONTROL3'));
  assert.equal(other.dumps.size, 0);
});
test('C4 saves scratchpad, time and indicator before halting without operator I/O', () => {
  const c = new Control();
  c.cpu.scratch[105] = 123456;
  c.cpu.fp[0] = 0x123456789abcdef0n;
  assert.equal(c.interrupt('power', 0, 9876), 'HALT');
  assert.equal(c.d.getUint32(dep.failedAt), 9876);
  assert.equal(c.d.getUint8(dep.power), 1);
  assert.equal(c.d.getUint32(256 + 105 * 4), 123456);
  assert.equal(c.d.getBigUint64(256 + 112 * 4), 0x123456789abcdef0n);
  assert.equal(c.paper.length, 0);
  assert.equal(c.boot(), 'READY');
  assert.equal(c.d.getUint8(dep.cause), 3);
});
test('C5–7 obtain devices from Deposit, save core then scratchpad, protect first dump on failed reload', () => {
  const c = new Control();
  c.cpu.memory[60000] = 42;
  assert.equal(c.interrupt('control', 0, 80), 'HALT');
  assert.equal(c.cpu.regs[15], 6);
  assert.equal(c.d.getUint8(dep.fault), 1);
  assert.equal(c.d.getUint32(dep.failedAt), 80);
  assert.deepEqual(c.transfers.slice(-2), [291, 513]);
  const first = c.dumps.get(291);
  assert.equal(first.length, 65536 + 512);
  assert.equal(first[60000], 42);
  assert.deepEqual(first.slice(65536), first.slice(8448, 8960));
  c.media.get(288).pop();
  assert.equal(c.boot(), 'LOADFAIL');
  assert.equal(c.d.getUint32(dep.dump), 0);
  assert.equal(c.interrupt('control'), 'HALT');
  assert.equal(c.dumps.get(291), first);
  assert.equal(c.paper.length, 2);
  c.d.setUint32(dep.console, 514);
  assert.equal(c.interrupt('control'), 'IOFAIL');
});
test('D3 covers all twenty listed entries and distinguishes unit and device failures', () => {
  const expected = [
    'DISCSTART',
    'DISCSTART',
    'DISCSTART',
    'DISCSTART',
    'DISCSTART',
    'DISCSTART',
    'DISCSTART',
    'DISCSTART',
    'DISCSTART',
    'INITIALISE',
    'INITIALISE',
    'engineers',
    'DEVICEFAIL',
    'DEVICEFAIL',
    'DEVICEFAIL',
    'DEVICEFAIL',
    'CONSOLEFAIL',
    'SLOWDEVICEFAIL',
    'DIRECTOR FAIL',
    'EXECUTIVE CONTROL',
  ];
  for (const [i, action] of expected.entries()) {
    const c = new Control();
    c.protect(i + 1);
    assert.equal(c.action, action, 'case ' + (i + 1));
    assert.equal(c.d.getUint32(dep.loads), [7, 8, 9].includes(i + 1) ? 2 : 1);
  }
  assert.equal(faultCase('DISC'), 8);
  assert.equal(faultCase('OVERLOAD'), 11);
  assert.throws(() => faultCase('UNLISTED'));
});
test('B and D3 preserve Deposit, reload actual bytes from the alternate medium and escalate on third failure', () => {
  const c = new Control();
  c.cpu.memory[0x4000] = 42;
  c.media.get(289)[3][0] = 17;
  c.protect(7, 'DISCSTART', 712);
  assert.equal(c.d.getUint8(dep.retries), 1);
  assert.equal(c.cpu.memory[0x4000], 42);
  c.protect(7, 'DISCSTART', 712);
  assert.equal(c.d.getUint32(dep.detail), 712);
  assert.equal(c.cpu.memory[0x4000], 17);
  assert.equal(c.d.getUint8(dep.version), 2);
  assert.equal(c.protect(7, 'DISCSTART'), 'HALT');
  assert.equal(c.action, 'ACORN');
  assert.match(c.paper[0], /ACORN/);
  for (const [phase, kind, expected] of [
    ['ACORN', 7, 'repeat ACORN'],
    ['ACORN', 14, 'engineers then ACORN'],
    ['DISCSTART', 13, 'engineers then check volumes'],
    ['DEVICEFAIL', 7, 'engineers then check volumes'],
    ['INITIALISE', 7, 'DISCSTART'],
    ['RESTART2', 7, 'DISCSTART'],
  ]) {
    const x = new Control();
    x.protect(kind, phase);
    assert.equal(x.action, expected);
  }
});
test('E2 removes inhibited services from the middle and restores them at the tail with all requests', () => {
  const m = new MainQueue(code.main);
  m.route(6, 0);
  m.route(31, 2);
  for (const n of [31, 20, 21, 22, 21, 6]) m.send(n, 0, n);
  m.inhibit(21);
  m.send(21, 0, 101);
  m.uninhibit(21);
  assert.deepEqual(
    Array.from({ length: 7 }, () => m.dispatch().value),
    [6, 20, 22, 21, 21, 101, 31],
  );
  assert.equal(m.count, 0);
  assert.equal(m.dispatch(), undefined);
  assert.equal(m.take(21), undefined);
});
test('production MAIN-Q example and free list of 192, with separate paged head cells', () => {
  const m = new MainQueue(code.main, undefined, 'MAIN-Q');
  m.route(201, 'process');
  for (const n of [70, 31, 89, 43, 70, 89, 89, 6, 201]) m.send(n);
  assert.deepEqual(
    Array.from({ length: 8 }, () => m.dispatch().number),
    [6, 70, 70, 31, 89, 89, 89, 43],
  );
  assert.equal(m.dispatch(), undefined);
  assert.equal(m.take(201).number, 201);
  for (let i = 0; i < 192; i++) m.send(31, 0, i);
  assert.throws(() => m.send(31), /MAIN error 2/);
  for (let i = 0; i < 192; i++) assert.equal(m.dispatch().value, i);
  assert.equal(m.count, 0);
  m.send(31);
  assert.equal(m.dispatch().number, 31);
});
test('E2.5 and E2.6 request timed wake and load reduction, then recognise a gap over a minute', () => {
  const m = new MainQueue(code.main);
  m.route(201, 'process');
  m.send(83, 0, 201, 10);
  m.dispatch();
  m.clock(9, 129, true);
  assert.equal(m.count, 0);
  m.clock(10, 129, true);
  assert.deepEqual(
    Array.from({ length: 6 }, () => m.dispatch().number),
    [84, 27, 85, 133, 92, 129],
  );
  assert.equal(m.take(201).value, 10);
  m.clock(71, 129, false);
  m.dispatch();
  assert.equal(m.control.d.getUint8(dep.cause), 6);
  assert.equal(m.control.action, 'DISCSTART');
});
test('trial loads IMP from disc, admits a console application, confirms after writeback and re-reads on fresh storage', () => {
  const t = new Trial(code);
  assert.equal(t.run(), 385);
  assert.ok(t.events.indexOf('TOCORE · page 1') < t.events.indexOf('CREATOR1 · 1'));
  assert.ok(t.events.indexOf('CONFIRM') > t.events.indexOf('FROMACTIVE · page 0'));
  t.control.interrupt('control');
  assert.equal(t.reload(), 385);
  assert.equal(t.main.count, 0);
});

test('E2.1 checks channel interrupts before the next MAIN service and returns to P1 on empty', () => {
  const m = new MainQueue(code.main, undefined, 'MAIN-Q');
  m.send(31);
  m.control.cpu.request(16);
  assert.equal(m.dispatch()?.number, 6);
  assert.ok(m.control.trace.includes('P3 SWITCH3 · channel 2'));
  assert.equal(m.dispatch()?.number, 31);
  assert.equal(m.dispatch(), undefined);
  assert.equal(m.control.cpu.state, 1);
});
