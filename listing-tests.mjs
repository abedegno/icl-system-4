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
  assert.equal(term.snapshot(),original);
  await term.line('E(.N/OUT)');
  await term.line('G');
  await term.line('first');
  await term.line('%C');
  assert.equal(await term.line('LIST OUT'),'first\n');
  await term.line('IMP SUM,SUMY');
  assert.equal(await term.line('RUN SUMY'),'Sum of squares = 385');
});

test('CHECK and ECCE share CHECKINNER, including save on a diagnostic', async t => {
  const term = await login();
  await create(term,'GOOD','%BEGIN','%INTEGER I','I=3','%ENDOFPROGRAM');
  await create(term,'BAD','%BEGIN','X=1','%ENDOFPROGRAM');
  const forbidden = () => assert.fail('unexpected host command or file operation');
  for (const name of ['saveSource','read','files']) t.mock.method(term.director,name,forbidden);
  t.mock.method(term.system,'submit',forbidden);
  const diagnostic = '   2 |X=1\n*NAME?\n';
  assert.equal(await term.line('CHECK(GOOD)'),' OK\n');
  assert.equal(await term.line('CHECK BAD'),diagnostic);
  assert.match(await term.line('CHECK IMP918'),/unavailable/);
  assert.equal(await term.line('CHECK BAD/FAULTS'),'FAULTS saved');
  assert.equal(await term.line('LIST FAULTS'),diagnostic);
  const before = term.revision;
  await term.line('E(BAD/.N)');
  assert.equal(await term.line('%CHECK'),diagnostic);
  assert.equal(term.revision,before);
  assert.match(await term.line('CHECK BAD/IMP918'),/Cannot save/);
  assert.equal(term.revision,before);
  await term.line('E(BAD/ERR)');
  assert.equal(await term.line('%CHECK'),diagnostic+'ERR saved');
  assert.equal(await term.line('LIST ERR'),await term.line('LIST BAD'));
  await term.line('E(GOOD/COPY)');
  assert.equal(await term.line('%CHECK'),' NO FAULTS\nCOPY saved');
  assert.equal(await term.line('LIST COPY'),await term.line('LIST GOOD'));
});

test('late EMAS-A utilities reset streams and writable data between calls', async () => {
  const term = await login();
  await create(term,'GOOD','%BEGIN','%INTEGER I','I=3','%ENDOFPROGRAM');
  await create(term,'TEXT','HELLO WORLD','$E');
  const formatted = '\n\n%BEGIN\n%INTEGER I\n   I = 3\n%ENDOFPROGRAM\n';
  assert.match(await term.line('SOAP GOOD/TT1'),/Unsupported/);
  assert.match(await term.line('SOAP GOOD/.TT'),/I = 3/);
  assert.match(await term.line('LAYOUT GOOD/FAIL'),/missing \$E/);
  for (const n of [1,2]) {
    assert.match(await term.line('SOAP(GOOD/OUT'+n+')'),/saved/);
    assert.equal(await term.line('LIST OUT'+n),formatted);
    assert.match(await term.line('LAYOUT TEXT/DOC'+n),/saved/);
    assert.match(await term.line('LIST DOC'+n),/^\n\nhello world\n+$/);
  }
  assert.equal(await term.line('CHECK OUT2'),' OK\n');
  const restored = new Terminal(term.snapshot());
  await restored.line('GUEST1');
  await restored.line('DEMO');
  assert.equal(await restored.line('LIST OUT2'),formatted);
  assert.equal(await restored.line('LIST DOC1'),await restored.line('LIST DOC2'));
});
