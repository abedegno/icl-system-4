// Run the published modules in a fresh Node process. Trap each host shortcut
// before the terminal module or any of its dependencies can initialise.
import { registerHooks } from 'node:module';
import assert from 'node:assert/strict';
const blocked = new Set([
  'assemble',
  'compile918',
  'compilerTask',
  'compilerSeed',
  'start',
  'loadObject',
  'residentImage',
  'stageProgram',
  'programMemory',
  'installConsole',
  'workspace',
]);
const seen = new Set();
registerHooks({
  load(url, context, next) {
    const result = next(url, context);
    if (!url.startsWith(new URL('./docs/', import.meta.url).href)) return result;
    const source = String(result.source).replace(
      /export function (\w+)\([^\n]*\) \{/g,
      (signature, name) => {
        if (!blocked.has(name)) return signature;
        seen.add(name);
        return signature + 'throw Error("Host shortcut: ' + name + '");';
      },
    );
    return { ...result, source };
  },
});
const { Terminal } = await import('./docs/terminal.js');
assert.deepEqual(seen, blocked);
const t = new Terminal();
for (const line of [
  'GUEST1',
  'DEMO',
  'NEW LIB',
  '%externalroutine greet(%string(255) s)',
  " %printtext 'Hello '",
  ' printstring(s)',
  '%end',
  '%endoffile',
  '.END',
  'IMP LIB,LIBOBJ',
])
  await t.line(line);
assert.equal(await t.line('GREET(World)'), 'Hello World');
const restored = new Terminal(t.snapshot());
await restored.line('GUEST1');
await restored.line('DEMO');
assert.equal(await restored.line('GREET(again)'), 'Hello again');
for (const recovery of [false, true]) {
  if (recovery) await restored.line('DESTROY IMP918');
  assert.match(await restored.line('IMP SUM,OBJ'), /9 STATEMENTS/);
  assert.equal(await restored.line('RUN OBJ'), 'Sum of squares = 385');
}
console.log(
  'Cold boot, external command, reload, compilation, RUN and recovery passed with all eleven host helpers disabled.',
);
