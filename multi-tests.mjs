import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { Exchange, compileSystem } from './docs/multi.js';
import { mainCode } from './docs/resident.js';
const read = (n) => readFileSync(new URL('./docs/' + n + '.txt', import.meta.url), 'utf8');
const code = compileSystem(read('mains'), read('fileswitch'));
async function boot() {
  const x = new Exchange(code);
  for (const i of [1, 2]) {
    await x.line(i, 'GUEST' + i);
    assert.match(await x.line(i, 'DEMO'), /PROCESS STARTED/);
  }
  return x;
}
async function enter(x, lines) {
  for (const line of lines) await x.line(1, line);
}
test('D1 own Director call goes directly to P1 before P2 handles the terminal wait', async () => {
  const x = await boot(),
    sys = x.system;
  assert.deepEqual(
    x.terminals.map((t) => t.director.systemName(0)),
    ['GUEST1', 'GUEST2'],
  );
  const cpu = sys.cpu,
    step = cpu.step.bind(cpu);
  const visits = new Set();
  let checkedUser = false;
  let checkedDirector = false;
  cpu.step = () => {
    if (
      !checkedUser &&
      cpu.state === 1 &&
      cpu.paging.translating &&
      !visits.has('P1') &&
      cpu.pc < 65536
    ) {
      assert.throws(() => cpu.paging.read(0x35000), /User access/);
      assert.throws(() => cpu.paging.read(0x39000), /User access/);
      checkedUser = true;
    }
    if (cpu.pc === mainCode) {
      assert.equal(cpu.state, 2);
      assert.equal(cpu.paged, false);
      assert.equal(cpu.paging.key, 2);
      visits.add('P2');
    }
    if (cpu.pc === 0x35000) {
      assert.equal(cpu.state, 1);
      assert.equal(cpu.paged, true);
      assert.throws(() => cpu.paging.prepareWrite(0x35000), /Director code/);
      checkedDirector = true;
      visits.add('P1');
    }
    if (cpu.pc === 0x2f000) {
      assert.equal(cpu.state, 3);
      assert.equal(cpu.paging.key, 3);
      visits.add('P3');
    }
    step();
  };
  const before = sys.calls(173);
  assert.match(await x.line(1, 'FILES'), /HELLO/);
  assert.equal(sys.calls(173), before + 1);
  assert.deepEqual([...visits], ['P3', 'P1', 'P2']);
  assert.ok(checkedUser && checkedDirector);
  assert.equal(cpu.store.allow(mainCode, 3), false);
  assert.equal(cpu.store.allow(0x2f000, 2), false);
  assert.equal(sys.jobs.length, 2);
});
test('one volume carries source and object files between users and survives a cold boot', async () => {
  const x = await boot();
  await enter(x, ['NEW TEST', '%begin', "%printtext 'BOTH'", '%endofprogram', '.END']);
  assert.match(await x.line(1, 'IMP TEST,OBJ'), /SUCCESSFULLY/);
  assert.match(await x.line(2, 'LIST TEST'), /BOTH/);
  assert.equal(await x.line(2, 'RUN OBJ'), 'BOTH');
  await assert.rejects(x.line(2, 'DESTROY TEST'), /destroy/i);
  await assert.rejects(x.line(2, 'RENAME OBJ,OTHER'));
  assert.equal(x.terminals[1].director.call(169, 'TEST', '', 3), 3);
  const image = JSON.parse(JSON.stringify(x.snapshot()));
  const y = new Exchange(code, image);
  assert.notEqual(y.system.cpu, x.system.cpu);
  assert.deepEqual(
    y.terminals.map((t) => t.phase),
    ['command', 'command'],
  );
  assert.equal(await y.line(2, 'RUN OBJ'), 'BOTH');
  await y.line(1, 'DESTROY TEST');
  assert.doesNotMatch(await y.line(2, 'FILES'), /TEST/);
});
test('IMP file services span segments, release spare extents and preserve owner', async () => {
  const x = await boot(),
    [a, b] = x.terminals;
  const src = 'A'.repeat(72000);
  a.director.saveSource('WIDE', src);
  assert.equal(a.director.fileInfo('WIDE').pages, 32);
  x.system.sync(a.director.process);
  assert.equal(await x.line(2, 'LIST WIDE'), src);
  a.director.saveSource('WIDE', 'small');
  assert.equal(a.director.fileInfo('WIDE').pages, 16);
  x.system.sync(a.director.process);
  assert.equal(await x.line(2, 'LIST WIDE'), 'small');
  assert.equal(b.director.call(163, 'WIDE'), 2);
});
test('two RUN commands have distinct runnable children on the same P2 queue', async () => {
  const x = await boot();
  await enter(x, [
    'NEW LONG',
    '%begin',
    '%integer i,j',
    'j=0',
    '%cycle i=1,1,80000',
    'j=j+1',
    '%repeat',
    'write(j,0)',
    '%endofprogram',
    '.END',
    'IMP LONG,TWIN',
  ]);
  const pair = Promise.all([x.line(1, 'RUN TWIN'), x.line(2, 'RUN TWIN')]);
  assert.deepEqual(x.system.runQueue.sort(), [4, 5]);
  await assert.rejects(x.line(1, 'DESTROY TWIN'), /busy/);
  assert.deepEqual(
    (await pair).map((t) => t.trim()),
    ['80000', '80000'],
  );
  for (const job of x.system.jobs.slice(-2)) assert.ok(job.clock > 0);
});
for (const after of [false, true])
  test(
    'terminal restart ' + (after ? 'recognises saved' : 'replays outstanding') + ' RENAME',
    async () => {
      const x = await boot();
      await enter(x, ['NEW TEST', 'ONE', '.END']);
      const image = await x.interruptRename(1, 'RENAME TEST,OTHER', after);
      const y = new Exchange(code, structuredClone(image));
      assert.match(await y.restart(), after ? /Already saved/ : /Replayed/);
      assert.equal(await y.line(2, 'LIST OTHER'), 'ONE\n');
      assert.doesNotMatch(await y.line(1, 'FILES'), /TEST/);
      assert.deepEqual(y.snapshot().completed, [1, 0]);
      assert.equal(y.snapshot().pending, undefined);
    },
  );
test('refused rename leaves both operators able to continue, without a restart request', async () => {
  const x = await boot();
  await enter(x, ['NEW OWNER', 'private changes', '.END']);
  for (const after of [false, true]) {
    await assert.rejects(x.interruptRename(2, 'RENAME OWNER,OTHER', after));
    assert.equal(x.snapshot().pending, undefined);
    assert.deepEqual(x.snapshot().completed, [0, 0]);
    assert.match(await x.line(1, 'FILES'), /OWNER/);
  }
});

test('F3.4 and F3.5 keep the mode until the last VM releases its claim', async () => {
  const x = await boot();
  const [a, b] = x.terminals.map((t) => t.director);
  const open = (d, mode) => d.call(169, 'HELLO', '', mode);
  assert.equal(a.call(162, 'HELLO'), 3);
  assert.equal(open(a, 2), 0);
  assert.equal(open(a, 2), 5);
  assert.equal(open(b, 6), 4);
  assert.equal(b.call(163, 'HELLO'), 3);
  assert.equal(a.call(170, 'HELLO'), 0);
  assert.equal(open(a, 6), 0);
  assert.equal(open(b, 6), 0);
  assert.equal(a.call(170, 'HELLO'), 0);
  assert.equal(open(a, 3), 4);
  assert.equal(b.call(170, 'HELLO'), 0);
  assert.equal(open(a, 3), 0);
  assert.equal(a.call(170, 'HELLO'), 0);
});

test('F5.8 LOGOFF releases a connection left open by the user', async () => {
  const x = await boot();
  const [a, b] = x.terminals.map((t) => t.director);
  assert.equal(a.call(169, 'HELLO'), 0);
  assert.equal(b.call(169, 'HELLO'), 4);
  await x.line(1, 'LOGOFF');
  assert.equal(b.call(169, 'HELLO'), 0);
  assert.equal(b.call(170, 'HELLO'), 0);
});

test('F1.1 checks each Director mask before entering a unit and retains eight entries', async () => {
  const x = await boot();
  const [a, b] = x.terminals.map((t) => t.director);
  const page = a.process.terminal;
  const sequence = [172, 173, 172, 173, 173, 172, 172, 173, 172];
  for (const service of sequence) assert.equal(a.call(service, 'HELLO'), 0);
  const count = new DataView(page.buffer).getUint32(2048);
  assert.deepEqual(
    Array.from({ length: 8 }, (_, i) => page[3080 + ((count + i) & 7)]),
    sequence.slice(-8),
  );
  page[3200 + 172] = 0;
  assert.equal(a.call(172, 'HELLO'), 1);
  assert.equal(new DataView(page.buffer).getUint32(2048), count);
  assert.equal(b.call(172, 'HELLO'), 0);
});
