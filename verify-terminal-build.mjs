import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Terminal } from './docs/terminal.js';

async function login(t) {
  await t.line('GUEST1');
  await t.line('DEMO');
}
const source = readFileSync(new URL('./docs/imp918s.txt', import.meta.url));
const seed = new Terminal();
await login(seed);
await seed.importCompilerSource(source);
const terminal = new Terminal(seed.snapshot());
await login(terminal);
const directory = await terminal.line('FILES');
console.log(directory);
assert.match(directory, /IMP918S +SOURCE +112 pages/);
assert.equal(await terminal.line('LIST IMP918S'), source.toString());
const d = terminal.director;
const before = d.read('IMP918', true);
const progress = setInterval(
  () =>
    console.log(
      terminal.active?.instructions,
      'instructions',
      terminal.active?.faults,
      'page faults',
    ),
  10000,
);
try {
  const build = terminal.line('IMP IMP918S,NEWIMP');
  assert.ok(terminal.active?.guestCompiler);
  assert.equal(terminal.active.result, undefined);
  const message = await build;
  console.log(message);
  assert.match(message, /9024 STATEMENTS/);
} finally {
  clearInterval(progress);
}
assert.equal(terminal.last.result, undefined);
assert.equal(d.read('IMP918', true), before);
assert.ok(d.read('NEWIMP', true) === before, 'Rebuilt program file differs from IMP918');
await terminal.line('RENAME IMP918,OLDIMP');
await terminal.line('RENAME NEWIMP,IMP918');
const restored = new Terminal(terminal.snapshot());
await login(restored);
assert.match(await restored.line('IMP SUM,OBJ'), /9 STATEMENTS/);
const output = await restored.line('RUN OBJ');
assert.equal(output, 'Sum of squares = 385');
console.log('Rebuilt IMP918 matched the complete program file. After reload:', output);
