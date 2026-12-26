import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { System729 } from './docs/emas729.js';
const image = readFileSync('docs/emas729.rdu');
const login = ['', 'GUEST1', 'EMAS'];
const fresh = () => new System729(Uint8Array.from(image));
const site = (n) => 0x21000 + 4096 * n;
const word = (m, p) => new DataView(m.cpu.memory.buffer).getUint32(p);
const count = (m, s) => word(m, 40960 + 4 * s);
function descriptor(bytes, n, name) {
  for (let p = site(n) + 128; p < site(n) + 3200; p += 24)
    if (Buffer.from(bytes.subarray(p + 1, p + 1 + bytes[p])).toString() === name) return p;
  throw Error(name);
}
test('729 LOAD executes guest RELOADER, P3, physical P2 and paged P1', () => {
  const m = fresh();
  assert.equal(m.cpu.pc, 0x2400);
  assert.equal(word(m, 0x4000), 0);
  assert.deepEqual(m.run(), []);
  assert.equal(m.cpu.state, 2);
  assert.equal(m.cpu.memory.length, 768 * 1024);
  assert.ok(m.transfers.includes(100) && m.transfers.includes(726));
  assert.ok(!m.transfers.includes(723));
  assert.deepEqual(m.run('', 'BAD', 'NO'), [
    'EDINBURGH MULTI-ACCESS SYSTEM',
    'NAME:',
    'PASSWORD:',
    'INVALID NAME/PASSWORD',
    'NAME:',
  ]);
  assert.equal(count(m, 97), 0);
  assert.deepEqual(m.run('GUEST1', 'EMAS'), ['PASSWORD:', 'PROCESS STARTED 24/08/72 12.00', ':']);
  for (const s of [33, 38, 50, 57, 59, 97, 106]) assert.ok(count(m, s) > 0, 'service ' + s);
  assert.equal(m.transfers.filter((p) => p === 726).length, 1);
  assert.ok(m.transfers.includes(110) && m.transfers.includes(723));
  assert.equal(word(m, 0x38048), 0x210000);
  assert.equal(word(m, 0x3804c), 34);
  assert.ok(m.run('LOGOUT', ...login).some((s) => s.startsWith('PROCESS RUNNING')));
  assert.equal(count(m, 97), 2);
  assert.equal(word(m, 0x38058), 1);
  m.run('STOP', ...login);
  assert.equal(count(m, 97), 3);
});
test('729 file mapping, permissions, writeback and cold restart', () => {
  const m = fresh();
  m.run(...login);
  assert.deepEqual(m.run('DENIED'), ['ACCESS REFUSED', ':']);
  assert.ok(!m.transfers.includes(728));
  assert.deepEqual(m.run('SHARED', 'WRITE', 'ABC', 'READ'), [
    'EDINBURGH',
    ':',
    'TEXT:',
    'ABC',
    ':',
    'ABC',
    ':',
  ]);
  assert.equal(word(m, 0x19000 + 2176), 0);
  assert.ok(m.transfers.includes(-729));
  assert.ok(!m.transfers.includes(-728));
  const restarted = new System729(m.disc);
  assert.deepEqual(restarted.run(...login, 'READ').slice(-2), ['ABC', ':']);
  assert.equal(word(restarted, 0x3803c), 2);
});
test('729 DEMONS starts a background job and spools a new file', () => {
  const m = fresh();
  assert.throws(() => descriptor(m.disc, 3, 'SPOOL'));
  m.run(...login, 'JOB');
  assert.deepEqual(m.printer, []);
  m.run('STOP');
  assert.equal(count(m, 97), 2);
  assert.equal(count(m, 26), 1);
  assert.deepEqual(m.printer, ['GUEST1 JOB COMPLETE']);
  assert.equal(word(m, 0x38044), 1);
  const d = descriptor(m.disc, 3, 'SPOOL');
  assert.equal(new DataView(m.disc.buffer).getUint16(d + 22), 730);
  assert.ok(m.transfers.includes(-730));
  assert.ok(new System729(m.disc).run(...login).includes(':'));
  m.console(2, '', 'GUEST2', 'EMAS', 'JOB', 'STOP');
  assert.deepEqual(m.printer, ['GUEST1 JOB COMPLETE', 'GUEST2 JOB COMPLETE']);
  assert.equal(new DataView(m.disc.buffer).getUint16(descriptor(m.disc, 4, 'SPOOL') + 22), 731);
});
test('729 restart clears stale connections and recounts user pages', () => {
  const m = fresh();
  const d = descriptor(m.disc, 3, 'NOTE');
  m.disc[d + 11] = 1;
  m.disc[d + 12] = 2;
  m.disc[site(3) + 19] = 99;
  m.run(...login, 'READ');
  assert.equal(m.disc[d + 11] + m.disc[d + 12], 0);
  assert.equal(m.disc[site(3) + 19], 5);
});
for (const damage of ['owner', 'overlap', 'extent', 'reserved']) {
  test('729 refuses damaged ' + damage + ' before login', () => {
    const m = fresh();
    const v = new DataView(m.disc.buffer);
    if (damage === 'owner') m.disc[site(3) + 1] = 65;
    else if (damage === 'extent') v.setUint16(descriptor(m.disc, 2, 'IMP918') + 22, 0);
    else v.setUint16(descriptor(m.disc, 3, 'NOTE') + 22, damage === 'reserved' ? 719 : 728);
    assert.throws(() => m.run(...login), /Stopped in P2/);
    assert.equal(word(m, 2144), 4);
    assert.deepEqual(m.output, []);
  });
}
test('729 does not install missing code from the host', () => {
  const m = fresh();
  assert.throws(() => new System729(m.disc.subarray(0, site(727))).run(), /Missing disc page 727/);
});

test('729 name table, subsystem selection and permission cells come from disc', () => {
  const m = fresh();
  const bytes = Buffer.from(m.disc.buffer);
  bytes.write('GUEST2', site(3) + 1);
  bytes.write('GUEST2', site(131) + 1536 + 3 * 16 + 1);
  const notice = descriptor(bytes, 2, 'NOTICE');
  bytes.writeUInt16BE(0x8004, site(2) + bytes.readUInt16BE(notice + 20));
  assert.deepEqual(m.run('', 'GUEST2', 'EMAS', 'SHARED').slice(-2), ['ACCESS REFUSED', ':']);
  assert.equal(count(m, 97), 1);
  const other = fresh();
  other.disc[site(3) + 25] = 88;
  assert.throws(() => other.run(...login), /Stopped in P2/);
  assert.ok(!other.transfers.includes(723));
});

test('729 the archived compiler file has a linked multi-section extent', () => {
  const at = descriptor(image, 2, 'IMP918');
  const pages = image.readUInt16BE(at + 18);
  assert.ok(pages > 16);
  let cell = image.readUInt16BE(at + 22);
  for (let p = 0; p < pages; p += 16) {
    assert.ok(cell >= 3200 && cell < 4096);
    assert.equal(image.readUInt16BE(site(2) + cell), 740 + p);
    cell = image.readUInt16BE(site(2) + cell + 2);
  }
  assert.equal(cell, 0);
});

test('729 published admission table, clock and private working sets', () => {
  const m = fresh();
  m.run();
  assert.equal(word(m, 122880), 2);
  const wheel = m.cpu.memory.slice(127488, 127520);
  assert.deepEqual(
    [1, 2, 3, 4].map((p) => wheel.filter((x) => x === p).length),
    [21, 8, 2, 1],
  );
  assert.deepEqual(
    Array.from({ length: 8 }, (_, i) => word(m, 127008 + 4 * i)),
    [1, 44, 1000000, 125000, 14, 13, 9, 11],
  );
  m.run(...login);
  assert.equal(word(m, 122944), 11);
  assert.ok(m.drumTraffic.includes(-1) && m.drumTraffic.includes(1));
  assert.ok(m.drums.every((d) => d.length === 2097152 && d.some((b) => b)));
  const transfers = m.transfers.length;
  m.run('WORK');
  assert.equal(m.transfers.length, transfers);
  assert.ok(word(m, 122944 + 20) >= 30000);
  for (const n of [29, 55, 63, 73]) assert.ok(count(m, n) > 0);
  m.run('STOP');
  assert.ok(count(m, 77) > 0);
});

test('729 two console lines are interleaved by P2 clock dispatch', () => {
  const m = fresh();
  m.run(...login, 'WRITE', 'ALPHA');
  m.console(2, '', 'GUEST2', 'EMAS', 'WRITE', 'BETA');
  const participants = [];
  const step = m.cpu.step.bind(m.cpu);
  m.cpu.step = () => {
    if (m.cpu.state === 1) {
      const id = word(m, 2140);
      if (participants.at(-1) !== id) participants.push(id);
    }
    step();
  };
  const output = m.exchange(1, { port: 1, line: 'WORK' }, { port: 2, line: 'WORK' });
  assert.deepEqual(output, ['WORK COMPLETE', ':']);
  assert.deepEqual(m.second.slice(-2), output);
  assert.deepEqual(participants.filter(Boolean).slice(0, 4), [1, 2, 1, 2]);
  assert.deepEqual(m.run('READ'), ['ALPHA', ':']);
  assert.deepEqual(m.console(2, 'READ'), ['BETA', ':']);
  assert.equal(m.transfers.filter((x) => x === 723).length, 1);
  assert.equal(m.transfers.filter((x) => x === 726).length, 1);
  assert.ok(m.transfers.includes(110) && m.transfers.includes(120));
});

test('729 sparse disc-file addresses keep both devices and spindle halves distinct', () => {
  const m = fresh();
  for (const unit of [0, 1])
    for (const quadrant of [0, 1]) m.files.page(unit, quadrant, 40959)[0] = 2 * unit + quadrant;
  for (const unit of [0, 1])
    for (const quadrant of [0, 1])
      assert.equal(m.files.page(unit, quadrant, 40959)[0], 2 * unit + quadrant);
  assert.throws(() => m.files.page(0, 1, 40960), /address/);
});

test('729 compiler reads system files and produces the same object and links as flat IMP', async () => {
  const { compileArchive } = await import('./docs/imp-self.js');
  const m = fresh();
  const source = '%BEGIN;%INTEGER I;I=2+2;%ENDOFPROGRAM';
  assert.deepEqual(m.run(...login, 'WRITE', source, 'IMP(NOTE,OBJECT)').slice(-2), [
    'OBJECT STORED',
    ':',
  ]);
  for (const p of [740, 741, 742, 732, 733, -737, -770])
    assert.ok(m.transfers.includes(p), String(p));
  const obj = compileArchive(Buffer.from(source + '\n'));
  const expected = Buffer.concat([...obj.sections, obj.linkRecords]);
  const saved = m.disc.slice(site(737), site(738));
  assert.deepEqual(Buffer.from(saved.slice(48, 48 + expected.length)), expected);
  assert.match(Buffer.from(m.disc.slice(site(770), site(771))).toString(), /4 STATEMENTS COMPILED/);
  assert.ok(m.run('IMP', '%BEGIN;WRONG;%ENDOFPROGRAM').includes('COMPILATION FAILED'));
  assert.deepEqual(m.disc.slice(site(737), site(738)), saved);
  assert.deepEqual(m.run('READ'), [source, ':']);
});

test('729 missing compiler permission prevents launching the compiler', () => {
  const m = fresh();
  m.disc[descriptor(m.disc, 2, 'IMP918') + 10] = 0;
  assert.ok(m.run(...login, 'IMP').includes('NO COMPILER'));
  assert.ok(!m.transfers.includes(740));
});

test('729 P4 dumps core, seals tape and resets users at fresh IPL', () => {
  const m = fresh();
  m.run(...login, 'WRITE', 'SAVED');
  const next = m.crash();
  assert.equal(m.cpu.state, 4);
  assert.equal(m.tape.length, 12);
  assert.ok(m.tapeClosed);
  assert.deepEqual(m.tape[2], m.cpu.memory.slice(131072, 196608));
  assert.throws(() => m.run('READ'), /stopped/);
  assert.equal(next.cpu.pc, 0x2400);
  assert.equal(word(next, 122944), 0);
  assert.deepEqual(next.run(...login, 'READ').slice(-4), [
    'PROCESS STARTED 24/08/72 12.00',
    ':',
    'SAVED',
    ':',
  ]);
});
