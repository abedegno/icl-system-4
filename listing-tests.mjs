import test from 'node:test';
import assert from 'node:assert/strict';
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

test('the local deck spelling drives E without fetching or compiling on the host', async t => {
  t.mock.method(globalThis, 'fetch', async () => assert.fail('unexpected editor fetch'));
  const terminal = await login();
  await create(terminal, 'OLD', 'WORLD');
  await create(terminal, 'DECK', 'I/HELLO /', '%C');
  assert.match(await terminal.line('.ECCE OLD,OUT,DECK'), /HELLO \^WORLD/);
  assert.equal(await terminal.line('LIST OUT'), 'HELLO WORLD\n');
  assert.equal(await terminal.line('LIST OLD'), 'WORLD\n');
  await assert.rejects(terminal.line('.ECCE OLD,OUT,DECK'), /new ECCE output/);
  await create(terminal, 'SHORT', 'P');
  await terminal.line('.ECCE OLD,OTHER,SHORT');
  assert.equal(terminal.phase, 'ecce');
  await terminal.line('G');
  await terminal.line('one more');
  await terminal.line('%C');
  assert.equal(await terminal.line('LIST OTHER'), 'one more\nWORLD\n');
});

test('E keeps its IMP stack in the login and saves through the guest Director', async t => {
  const term = await login();
  await create(term,'OLD','WORLD');
  const job = term.director.process;
  const waits = job.inputWaits;
  const revision = term.revision;
  const jobs = term.system.jobs.length;
  const forbidden = () => assert.fail('unexpected host editing operation');
  for (const name of ['saveSource', 'read', 'files']) t.mock.method(term.director,name,forbidden);
  t.mock.method(term.system,'submit',forbidden);
  await term.line('e(old/out)');
  assert.equal(term.phase,'ecce');
  assert.equal(term.prompt,'EDIT\r\n>');
  assert.equal(job.status,'input');
  await assert.rejects(term.line('é'), /ASCII/);
  assert.equal(await term.line('I/Hello /'),'Hello ^WORLD\n');
  assert.equal(term.prompt,'>');
  assert.equal(term.revision,revision);
  assert.equal(await term.line('%C'),'OUT saved');
  assert.equal(term.revision,revision+1);
  assert.equal(term.phase,'command');
  assert.equal(term.director.process,job);
  assert.equal(term.system.jobs.length,jobs);
  assert.ok(job.inputWaits >= waits+3);
  assert.equal(await term.line('LIST OUT'),'Hello WORLD\n');
  assert.equal(await term.line('LIST OLD'),'WORLD\n');
  await term.line('E OLD');
  await term.line('G');
  assert.equal(term.prompt,':');
  await term.line('  one  ');
  await term.line('%C');
  assert.equal(await term.line('LIST OLD'),'  one  \nWORLD\n');
});

test('E uses both inputs, MINPERM print text, null output and the archive error paths', async () => {
  const term = await login();
  await create(term,'A','ONE');
  await create(term,'B','TWO');
  const original = term.snapshot();
  assert.match(await term.line('E(A,B)'),/FORM IS/);
  assert.match(await term.line('E(IMP918/OUT)'),/NOT A TEXT FILE/);
  assert.match(await term.line('E(MISSING)'),/unavailable/);
  await term.line('E(A,B/.N)');
  assert.equal(await term.line('%S'),'TWO\n');
  assert.equal(term.prompt,'>>');
  assert.equal(await term.line('%S'),'ONE\n');
  assert.match(await term.line('F/XYZ/'),/FAILURE: F'XYZ'\n\*\*END\*\*/);
  await term.line('%C');
  await term.line('E(A/IMP918)');
  assert.match(await term.line('%C'),/unavailable/);
  await term.line('E(A)');
  await term.line('I/test/');
  assert.match(await term.line('%CHECK'),/CHECKINNER unavailable/);
  assert.equal(term.snapshot(),original);
  await term.line('E(.N/OUT)');
  await term.line('G');
  await term.line('first');
  await term.line('%C');
  assert.equal(await term.line('LIST OUT'),'first\n');
  await term.line('IMP SUM,SUMY');
  assert.equal(await term.line('RUN SUMY'),'Sum of squares = 385');
});
