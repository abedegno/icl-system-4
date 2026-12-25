// Exercise the published terminal with the same host shortcuts trapped as cold boot.
await import('./verify-terminal-boot.mjs');
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const { Terminal, interpreterCommands, systemCommands, systemSources } = await import(
  './docs/terminal.js'
);
const { volume } = await import('./docs/terminal-volume.js');
const sources = Object.fromEntries(
  systemSources.map((name) => [
    name,
    readFileSync(new URL('./docs/' + name.toLowerCase() + '.txt', import.meta.url), 'utf8'),
  ]),
);
assert.equal(
  createHash('sha256').update(sources.MINPERMS).digest('hex'),
  'fa81a78b807779c619c1d6295c22930e7ccd920ec4a3b90b05145f6e6d961f9c',
);
async function login(t) {
  await t.line('GUEST1');
  await t.line('DEMO');
}
function read(t, at, n) {
  const b = Buffer.alloc(n);
  t.system.transfer(t.director.process, at, b);
  return b;
}
const t = new Terminal();
await login(t);
t.importInterpreterSources();
t.importSystemSources(sources);
for (const cmd of [...interpreterCommands, ...systemCommands]) console.log(cmd, await t.line(cmd));
assert.equal(
  createHash('sha256').update(sources.ASSS).digest('hex'),
  'ac41bed927fefff6286522339dbea8e6d022966a41375b1e1de729edd126d3da',
);
const old = t.system;
const bci = read(t, volume.bciAt, 16 + read(t, volume.bciAt + 12, 4).readUInt32BE());
const files = t.snapshot(false);
console.log(await t.bootSystem());
assert.notEqual(old, t.system);
// The assembler leaves the unpatched image in the terminal staging area.
const assembled = Buffer.alloc(2936);
old.transfer(old.jobs[0], 229376, assembled);
assert.equal(
  createHash('sha256').update(assembled).digest('hex'),
  '5fb40930ffcdd4e8d0a51790947b44bea43b975401fb94b97a6891c750d2a405',
);
assert.ok(t.guestVolume && t.snapshot(false) === files);
assert.ok(read(t, volume.bciAt, bci.length).equals(bci));
for (const [at, raw] of volume.blocks) {
  if (at === 0 || at === volume.bciAt) continue;
  const expected = Buffer.from(raw, 'base64');
  if (at === 8192) {
    assert.ok(read(t, 10112, 120).equals(expected.subarray(1920)));
    continue;
  }
  // The last unused byte after the counted I#PERM name in the
  // offline compiler record is stale. The generated record is zero padded.
  if (at === 1787648) expected[339] = 0;
  assert.ok(read(t, at, expected.length).equals(expected), 'different system block at ' + at);
}
console.log('All four runtime pages, command caller, BCI, recovery compiler and directory checked');
const image = t.snapshot();
const second = new Terminal(image);
await login(second);
console.log(await second.bootSystem());
assert.ok(second.snapshot() === image, 'second generation changed');
console.log('Second generation reproduced the entire volume after reload');
await second.line('DESTROY IMP918');
assert.match(await second.line('IMP SUM,OBJ'), /9 STATEMENTS/);
assert.equal(await second.line('RUN OBJ'), 'Sum of squares = 385');
console.log('Recovery compiler produced a working SUM');
const bad = new Terminal(image);
await login(bad);
bad.director.saveSource('MINPERMS', sources.MINPERMS.replace('B     CPLRERR', 'BROKEN CPLRERR'));
const before = bad.snapshot();
await assert.rejects(
  bad.bootSystem(),
  /ASSEMBLY FAILS/,
);
assert.ok(bad.snapshot() === before);
bad.restoreInterpreter();
assert.ok(!bad.guestVolume && bad.snapshot() === bad.snapshot(false));
console.log('Assembly failure left the mounted volume intact. Packaged system restored.');
