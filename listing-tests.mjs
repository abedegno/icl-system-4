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

test('CONFER builds a grammar and dictionary, parses and returns to BCI', async t => {
  const term = await login();
  t.mock.method(term.system,'submit',()=>assert.fail('unexpected host job'));
  assert.match(await term.line('CONFER'),/C O N F E R/);
  for (const line of ['G','S -> N V','$','D','N:CAT,DOG','V:RUNS','$'])
    assert.equal(await term.line(line),'');
  assert.equal(await term.line('D?'),'\nCAT: N\nDOG: N\nRUNS: V\n');
  await term.line('A');
  assert.equal(await term.line('CAT RUNS'),'\n   S\n   N    V\n   CAT  RUNS\n\n\n');
  await term.line('$');
  await term.line('E');
  assert.equal(term.phase,'command');
  await term.line('CONFER');
  // CONFERS displays DICT(1,0) unconditionally. With no classes, the
  // original loop in PRINT CLASSES has an invalid trip count.
  assert.equal(await term.line('D?'),'\n: \nINVALID CYCLE\n');
  assert.equal(term.phase,'command');
});

test('DESK-CALC uses guest arithmetic and the six ERCC07 functions', async t => {
  const term = await login();
  t.mock.method(term.system,'submit',()=>assert.fail('unexpected host job'));
  assert.match(await term.line('DSKCLC'),/DESK-CALC .*26\/5\/72/);
  for (const [expr,value] of Object.entries({
    '2+3':'5','2.5*3':'7.500000','FRACPT(3.25)':'0.250000',
    'SQRT(2)':'1.414214','SIN(1)':'0.841471','COS(1)':'0.540302',
    'LOG(2)':'0.693147','EXP(1)':'2.718282','TAN(1)':'1.557408',
  })) {
    assert.equal(term.prompt,':-');
    assert.equal((await term.line('WRITE('+expr+')')).trim(),value,expr);
  }
  await term.line('%FINISH');
  assert.equal(term.phase,'command');
  await term.line('DESKCALC');
  assert.equal(await term.line('WRITE(LOG(0))'),'MATH ERROR 52\n');
  assert.equal(term.phase,'command');
});

test('4/75 floating loads preserve the characteristic, sign of zero and unused short half', async () => {
  const { Machine } = await import('./docs/machine.js');
  for (const [op,source,result,cc] of [
    [0x20,0xc2345678abcdef01n,0x42345678abcdef01n,2],
    [0x21,0x4200000000000000n,0xc200000000000000n,0],
    [0x33,0x4110000000000000n,0xc1100000deadbeefn,1],
    [0x38,0x40123456ffffffffn,0x40123456deadbeefn,3],
  ]) {
    const cpu = new Machine({bytes:Uint8Array.of(op,0x02),codeEnd:2});
    cpu.fp[0]=0xdeadbeefn;
    cpu.fp[1]=source;
    cpu.cc=3;
    cpu.step();
    assert.equal(cpu.fp[0],result);
    assert.equal(cpu.cc,cc);
  }
});

test('AML shares formula storage across modules and resets between calls', async () => {
  const t = await login();
  assert.match(await t.line('AML'), /11\/1\/73/);
  assert.equal(t.canInterrupt, false);
  await t.line('A=3*X+2*X');
  assert.equal(await t.line('%SIMPLIFY A'), '5*X\n\n');
  assert.equal(await t.line('WRITE(A)'), '5*X\n\n');
  await t.line('B=X*X');
  assert.equal(await t.line('%DIFF B %WRT X'), '2*X\n\n');
  await t.line('%FINISH');
  await t.line('AML');
  assert.equal(await t.line('WRITE(A)'), 'A\n\n');
  await t.line('%FINISH');
  assert.equal(t.phase, 'command');
});

test('June ECCE, read-only PEEP and session recall', async () => {
  const t = await login();
  assert.match(await t.line('RECAP'), /RECALL NOT IN FORCE/);
  const original = await t.line('LIST SUM');
  await t.line('E78(SUM/COPY)');
  await t.line('I/HELLO/');
  assert.equal(await t.line('%C'), 'COPY saved');
  await t.line('PEEP(COPY)');
  assert.equal(await t.line('P'), 'HELLO%begin\n');
  await t.line('I/IGNORE/');
  await t.line('%C');
  assert.equal(await t.line('LIST COPY'), 'HELLO'+original);
  assert.equal(await t.line('LIST SUM'), original);
  assert.match(await t.line('RECAP'), /RECAPITULATION/);
  assert.match(await t.line('P'), /^HELLO/);
  await t.line('%C');
  assert.match(await t.line('E78(SUM/TEST_X)'), /Simple local names/);

  await t.line('LOGOFF');
  await t.line('GUEST1');
  await t.line('DEMO');
  assert.match(await t.line('RECAP'), /RECALL NOT IN FORCE/);
});

test('OBEYINT takes pending identifiers through 220 and can abandon an edit', async () => {
  const t = await login();
  await create(t,'TEST','%BEGIN','%ENDOFPROGRAM');
  const original = await t.line('LIST TEST');
  for (const id of ['STOP','OBEY']) {
    await t.line('E78(TEST)');
    assert.equal(t.canInterrupt,true);
    await t.line('I/BAD/');
    await t.interrupt(id);
    await t.line('P');
    if (id==='OBEY') {
      assert.match(t.prompt,/ACTION/);
      await t.line('STOP');
    }
    assert.equal(t.phase,'command');
    assert.equal(await t.line('LIST TEST'),original);
  }
  await t.line('E78(TEST/NEWTEST)');
  assert.match(await t.line('%CHECK'),/NO FAULTS[\s\S]*NEWTEST saved/);
  assert.equal(await t.line('LIST NEWTEST'),original);
});

test('1978 editor creates a file with G and replaces it on the next edit', async () => {
  const t = await login();
  assert.match(await t.line('E78(NEWONE)'), /NEW FILE/);
  await t.line('G');
  await t.line('FIRST');
  assert.equal(await t.line('%C'), 'NEWONE saved');
  await t.line('E78(NEWONE)');
  await t.line('I/SECOND/');
  assert.equal(await t.line('%C'), 'NEWONE saved');
  assert.equal(await t.line('LIST NEWONE'), 'SECONDFIRST\n');
});

test('stored DESK-CALC lines call TESTINT and consume HLT exactly once', async () => {
  const t = await login();
  await t.line('DSKCLC');
  await t.line('1 WRITE(123)');
  assert.equal(await t.line('%DO 1'), '    123\n');
  await t.interrupt('HLT');
  await t.interrupt('HLT');
  assert.equal(await t.line('%DO 1'), '');
  assert.equal(t.phase,'command');
  await t.line('DSKCLC');
  await t.line('1 WRITE(456)');
  assert.equal(await t.line('%DO 1'), '    456\n');
  await t.line('%FINISH');
});

test('E78 distinguishes an oversized source from a missing file', async () => {
  const t = await login();
  const source = 'X'.repeat(65531)+'\n';
  t.director.saveSource('HUGE',source);
  assert.match(await t.line('E78(HUGE)'),/Cannot read HUGE/);
  assert.equal(t.phase,'command');
  assert.equal(t.director.read('HUGE').slice(1),source);
});
