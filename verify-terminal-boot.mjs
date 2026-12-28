// Run the published modules in a fresh Node process. Trap each host shortcut
// before the terminal module or any of its dependencies can initialise.
import { registerHooks } from 'node:module';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const blocked = new Set([
  'assemble',
  'compile918',
  'compileArchive',
  'linkObject',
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
await t.line('E(.N/NOTE)');
await t.line('G');
await t.line('From ECCE');
await t.line('%C');
assert.equal(await t.line('LIST NOTE'), 'From ECCE\n');
for (const line of ['NEW SMALL','%BEGIN','%INTEGER I','I=3','%ENDOFPROGRAM','.END'])
  await t.line(line);
assert.equal(await t.line('CHECK SMALL'),' OK\n');
await t.line('SOAP SMALL/PRETTY');
assert.match(await t.line('LIST PRETTY'),/I = 3/);
await t.line('E(SMALL/COPY)');
assert.equal(await t.line('%CHECK'),' NO FAULTS\nCOPY saved');
for (const line of ['NEW TEXT','HELLO WORLD','$E','.END','LAYOUT TEXT/DOC'])
  await t.line(line);
const restored = new Terminal(t.snapshot());
await restored.line('GUEST1');
await restored.line('DEMO');
assert.match(await restored.line('LIST DOC'),/^\n\nhello world\n+$/);
assert.equal(await restored.line('GREET(again)'), 'Hello again');
assert.match(await restored.line('IMPI()'), /IMP Interpreter Version 8d/);
assert.match(await restored.line('%ENDOFPROGRAM'), /#CLOSE/);
// Compile in the guest and reuse the saved object after a fresh login.
const lines = name => readFileSync(new URL('./examples/imp8-frames.' + name, import.meta.url), 'ascii')
  .trimEnd().split('\n');
for (const line of ['NEW FRAMES', ...lines('imp'), '.END', 'IMP(FRAMES,FRAMEO,MON)'])
  await restored.line(line);
const debug = new Terminal(restored.snapshot());
let transcript = '';
for (const line of ['GUEST1', 'DEMO', 'IMPI(,FRAMEO)', ...lines('in')])
  transcript += await debug.line(line);
assert.match(transcript, /break: INNER[\s\S]*B = 'GREEN'[\s\S]*A = 88[\s\S]*GREEN 88\n#CLOSE/);
console.log('Guest compilation, reload and MON across two frames passed');
for (const [key, file] of [['ADD','plus'], ['CALL','caller']]) {
  const source = readFileSync(new URL('./examples/imp8-' + file + '.imp', import.meta.url), 'ascii');
  for (const line of ['NEW ' + key, ...source.trimEnd().split('\n'), '.END', 'IMP(' + key + ',' + key + 'O,MON)'])
    await debug.line(line);
}
for (const line of ['USERLIB(TOOLS)', 'INSERTFILE(ADDO)', 'USERLIB(MYLIB)', 'INSERTFILE(CALLO)', 'APPENDLIB(TOOLS)', 'IMPI']) await debug.line(line);
await debug.line('%EXTERNALROUTINESPEC DOIT');
assert.equal(await debug.line('DOIT'), ' 31 62');
assert.equal(await debug.line('DOIT'), ' 33 64');
await debug.line('%ENDOFPROGRAM');
console.log('Archived SINTS dynamic loading passed with separate catalogue objects');
for (const recovery of [false, true]) {
  if (recovery) await restored.line('DESTROY IMP918');
  assert.match(await restored.line('IMP SUM,OBJ'), /9 STATEMENTS/);
  assert.equal(await restored.line('RUN OBJ'), 'Sum of squares = 385');
}
console.log(
  'Cold boot, external command, reload, compilation, RUN and recovery passed with all blocked host helpers disabled.',
);
