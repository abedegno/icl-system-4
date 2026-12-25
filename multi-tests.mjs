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
test('the two terminals issue SVC 254 through protected physical P2 MAIN and paged P1 Director', async () => {
  const x = await boot(),
    sys = x.system;
  assert.deepEqual(
    x.terminals.map((t) => t.director.systemName(0)),
    ['GUEST1', 'GUEST2'],
  );
  const cpu = sys.cpu,
    step = cpu.step.bind(cpu);
  const visits = new Set();
  cpu.step = () => {
    if (cpu.pc === mainCode) {
      assert.equal(cpu.state, 2);
      assert.equal(cpu.paged, false);
      assert.equal(cpu.paging.key, 2);
      visits.add('P2');
    }
    if (cpu.pc === 0x35000) {
      assert.equal(cpu.state, 1);
      assert.equal(cpu.paged, true);
      visits.add('P1');
    }
    if (cpu.pc === 0x2f000) {
      assert.equal(cpu.state, 3);
      assert.equal(cpu.paging.key, 3);
      visits.add('P3');
    }
    step();
  };
  const before = sys.mainArea.getInt32(2560 + 4 * 173);
  assert.match(await x.line(1, 'FILES'), /HELLO/);
  assert.equal(sys.mainArea.getInt32(2560 + 4 * 173), before + 1);
  assert.deepEqual([...visits], ['P3', 'P2', 'P1']);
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
  assert.equal(x.terminals[1].director.call(169, 'TEST', '', 3), 5);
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
  assert.equal(b.director.call(163, 'WIDE'), 5);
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
