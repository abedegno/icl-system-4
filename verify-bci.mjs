// Import after installing the same host-helper traps as the cold boot test.
await import('./verify-terminal-boot.mjs');
const { Terminal, interpreterCommands } = await import('./docs/terminal.js');
import assert from 'node:assert/strict';

async function login(t) {
  await t.line('GUEST1');
  await t.line('DEMO');
}
const t = new Terminal();
await login(t);
console.log(t.importInterpreterSources());
await t.line('EDIT BCIS');
const original = t.draft;
const edited = original.replace('word="DIR"', 'word="CAT"');
assert.notEqual(edited, original);
for (const line of edited.trimEnd().split('\n')) await t.line(line);
await t.line('.END');
await assert.rejects(t.line('CAT'), /Unknown command/);
const process = t.director.process;
for (const command of interpreterCommands) {
  console.log(command, await t.line(command));
}
assert.equal(t.director.process, process);
assert.ok(t.customInterpreter);
assert.equal(await t.line('CAT'), await t.line('FILES'));
const restored = new Terminal(t.snapshot());
await login(restored);
assert.equal(await restored.line('CAT'), await restored.line('FILES'));
console.log('CAT recognised after reload');
const installed = JSON.parse(restored.snapshot()).at(-1);
assert.equal(installed[0], '#BCI');
for (const command of interpreterCommands) console.log(command, await restored.line(command));
assert.ok(JSON.parse(restored.snapshot()).at(-1)[1] === installed[1], 'second build differs');
console.log('The guest-built BCI reproduced its own file byte for byte');
restored.director.saveSource('BAD', edited.replace('integer(1520)=1', 'integer(1520)=0'));
await restored.line('IMP BAD,BADOBJ');
const before = restored.snapshot();
await assert.rejects(restored.line('INSTALL BADOBJ'), /Previous interpreter restored/);
assert.ok(restored.snapshot() === before);
assert.equal(await restored.line('CAT'), await restored.line('FILES'));
console.log('Failed boot preserved the previous BCI and all files');
assert.match(await restored.line('IMP SUM,OBJ'), /9 STATEMENTS/);
assert.equal(await restored.line('RUN OBJ'), 'Sum of squares = 385');
await assert.rejects(restored.line('INSTALL OBJ'), /must import BUILD/);
assert.equal(await restored.line('CAT'), await restored.line('FILES'));
restored.restoreInterpreter();
await assert.rejects(restored.line('CAT'), /Unknown command/);
assert.equal(await restored.line('RUN OBJ'), 'Sum of squares = 385');
console.log('Packaged BCI restored with compiled files intact');
