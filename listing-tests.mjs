import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Terminal } from './docs/terminal.js';

async function login() {
  const t = new Terminal();
  await t.line('GUEST1');
  await t.line('DEMO');
  return t;
}
async function create(t, name, ...source) {
  for (const line of ['NEW ' + name, ...source, '.END']) await t.line(line);
}

test('IMP three-file form runs the INTEXTS decoder and saves both files', async () => {
  const t = await login();
  await create(t, 'HELLOS', "%CONTROL X'10000000'", '%BEGIN', 'PRINTSTRING("HELLO")', 'NEWLINE', '%ENDOFPROGRAM');
  await t.line('IMP HELLOS,HELLOY,HELLOL');
  const listing = await t.line('LIST HELLOL');
  assert.match(listing, /RELEASE 9 VERSION 18/);
  assert.match(listing, /0012\s+90AB9040\s+STM\s+10, 11/);
  assert.match(listing, /0016\s+05A0\s+BALR/);
  assert.match(listing, /5 STATEMENTS COMPILED/);
  assert.equal(await t.line('RUN HELLOY'), 'HELLO\n');
  await assert.rejects(t.line('IMP SUM,H,HELLOL'), /already exists/);
  await assert.rejects(t.line('IMP SUM,H,SUM'), /Invalid arguments/);
  await assert.rejects(t.line('IMP SUM,H,H'), /Invalid arguments/);
  assert.equal(await t.line('LIST HELLOL'), listing);
  await t.line('imp(sum,sumy,suml)');
  assert.match(await t.line('LIST SUML'), /TOTAL = TOTAL/);
  assert.equal(await t.line('RUN SUMY'), 'Sum of squares = 385');
});

test('a rejected compilation preserves the diagnostic listing without an object', async () => {
  const t = await login();
  await create(t, 'BAD', '%BEGIN', 'X=2', '%ENDOFPROGRAM');
  const before = t.revision;
  await assert.rejects(t.line('IMP BAD,BADY,BADL'), /FAULT 16/);
  assert.ok(t.revision > before);
  assert.match(await t.line('LIST BADL'), /NAME NOT SET/);
  assert.ok(!t.director.files().includes('BADY'));
});

test('EDINNER edits a file in a paged job using a separate command deck', async t => {
  t.mock.method(globalThis, 'fetch', async url => {
    assert.equal(url.pathname, new URL('./docs/edsrc21.txt', import.meta.url).pathname);
    return new Response(readFileSync(url));
  });
  const terminal = await login();
  await create(terminal, 'OLD', 'WORLD');
  await create(terminal, 'DECK', 'I/HELLO /', '%C');
  assert.match(await terminal.line('.ECCE OLD,OUT,DECK'), /HELLO \^WORLD/);
  assert.equal(await terminal.line('LIST OUT'), 'HELLO WORLD\n');
  assert.equal(await terminal.line('LIST OLD'), 'WORLD\n');
  await assert.rejects(terminal.line('.ECCE OLD,OUT,DECK'), /new ECCE output/);
});
