import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { System729 } from './docs/emas729.js';
const image = readFileSync('docs/emas729.rdu');
const login = ['', 'GUEST1', 'EMAS'];
const fresh = () => new System729(Uint8Array.from(image));
const site = (n) => 0x21000 + 4096 * n;
const word = (m, p) => new DataView(m.cpu.memory.buffer).getUint32(p);
const count = (m, s) => word(m, 40960 + 4 * s);
function descriptor(bytes, n, name) {
  for (let p = site(n) + 128; p < site(n) + 3200; p += 24)
    if (Buffer.from(bytes.subarray(p + 1, p + 1 + bytes[p])).toString() === name) return p;
  throw Error(name);
}
test('729 LOAD executes guest RELOADER, P3, physical P2 and paged P1', () => {
  const m = fresh();
  assert.equal(m.cpu.pc, 0x2400);
  assert.equal(word(m, 0x4000), 0);
  assert.deepEqual(m.run(), []);
  assert.equal(m.cpu.state, 2);
  assert.equal(m.cpu.memory.length, 768 * 1024);
  assert.ok(m.transfers.includes(100) && m.transfers.includes(726));
  assert.ok(!m.transfers.includes(723));
  assert.deepEqual(m.run('', 'BAD', 'NO'), [
    'EDINBURGH MULTI-ACCESS SYSTEM',
    'NAME:',
    'PASSWORD:',
    'INVALID NAME/PASSWORD',
    'NAME:',
  ]);
  assert.equal(count(m, 97), 0);
  assert.deepEqual(m.run('GUEST1', 'EMAS'), ['PASSWORD:', 'PROCESS STARTED 24/08/72 12.00', ':']);
  for (const s of [33, 38, 50, 57, 59, 97, 106]) assert.ok(count(m, s) > 0, 'service ' + s);
  assert.equal(m.transfers.filter((p) => p === 726).length, 1);
  assert.ok(m.transfers.includes(110) && m.transfers.includes(723));
  assert.equal(word(m, 0x38048), 0x210000);
  assert.equal(word(m, 0x3804c), 34);
  assert.ok(m.run('LOGOUT', ...login).some((s) => s.startsWith('PROCESS RUNNING')));
  assert.equal(count(m, 97), 2);
  assert.equal(word(m, 0x38058), 1);
  m.run('STOP', ...login);
  assert.equal(count(m, 97), 3);
});
test('729 file mapping, permissions, writeback and cold restart', () => {
  const m = fresh();
  m.run(...login);
  assert.deepEqual(m.run('DENIED'), ['ACCESS REFUSED', ':']);
  assert.ok(!m.transfers.includes(728));
  assert.deepEqual(m.run('SHARED', 'WRITE', 'ABC', 'READ'), [
    'EDINBURGH',
    ':',
    'TEXT:',
    'ABC',
    ':',
    'ABC',
    ':',
  ]);
  assert.equal(word(m, 0x19000 + 2176), 0);
  assert.ok(m.transfers.includes(-729));
  assert.ok(!m.transfers.includes(-728));
  const restarted = new System729(m.disc);
  assert.deepEqual(restarted.run(...login, 'READ').slice(-2), ['ABC', ':']);
  assert.equal(word(restarted, 0x3803c), 2);
});
test('729 DEMONS starts a background job and spools a new file', () => {
  const m = fresh();
  assert.throws(() => descriptor(m.disc, 3, 'SPOOL'));
  m.run(...login, 'JOB');
  assert.deepEqual(m.printer, []);
  m.run('STOP');
  assert.equal(count(m, 97), 2);
  assert.equal(count(m, 26), 1);
  assert.deepEqual(m.printer, ['GUEST1 JOB COMPLETE']);
  assert.equal(word(m, 0x38044), 1);
  const d = descriptor(m.disc, 3, 'SPOOL');
  assert.equal(new DataView(m.disc.buffer).getUint16(d + 22), 730);
  assert.ok(m.transfers.includes(-730));
  assert.ok(new System729(m.disc).run(...login).includes(':'));
  m.console(2, '', 'GUEST2', 'EMAS', 'JOB', 'STOP');
  assert.deepEqual(m.printer, ['GUEST1 JOB COMPLETE', 'GUEST2 JOB COMPLETE']);
  assert.equal(new DataView(m.disc.buffer).getUint16(descriptor(m.disc, 4, 'SPOOL') + 22), 731);
});
test('729 restart clears stale connections and recounts user pages', () => {
  const m = fresh();
  const d = descriptor(m.disc, 3, 'NOTE');
  m.disc[d + 11] = 1;
  m.disc[d + 12] = 2;
  m.disc[site(3) + 19] = 99;
  m.run(...login, 'READ');
  assert.equal(m.disc[d + 11] + m.disc[d + 12], 0);
  assert.equal(m.disc[site(3) + 19], 85);
});
for (const damage of ['owner', 'overlap', 'extent', 'reserved']) {
  test('729 refuses damaged ' + damage + ' before login', () => {
    const m = fresh();
    const v = new DataView(m.disc.buffer);
    if (damage === 'owner') m.disc[site(3) + 1] = 65;
    else if (damage === 'extent') v.setUint16(descriptor(m.disc, 2, 'IMP918') + 22, 0);
    else v.setUint16(descriptor(m.disc, 3, 'NOTE') + 22, damage === 'reserved' ? 719 : 728);
    assert.throws(() => m.run(...login), /Stopped in P2/);
    assert.equal(word(m, 2144), 4);
    assert.deepEqual(m.output, []);
  });
}
test('729 does not install missing code from the host', () => {
  const m = fresh();
  assert.throws(() => new System729(m.disc.subarray(0, site(727))).run(), /Missing disc page 727/);
});

test('729 name table, subsystem selection and permission cells come from disc', () => {
  const m = fresh();
  const bytes = Buffer.from(m.disc.buffer);
  bytes.write('GUEST2', site(3) + 1);
  bytes.write('GUEST2', site(131) + 1536 + 3 * 16 + 1);
  const notice = descriptor(bytes, 2, 'NOTICE');
  bytes.writeUInt16BE(0x8004, site(2) + bytes.readUInt16BE(notice + 20));
  assert.deepEqual(m.run('', 'GUEST2', 'EMAS', 'SHARED').slice(-2), ['ACCESS REFUSED', ':']);
  assert.equal(count(m, 97), 1);
  const other = fresh();
  other.disc[site(3) + 25] = 88;
  assert.throws(() => other.run(...login), /Stopped in P2/);
  assert.ok(!other.transfers.includes(723));
});

test('729 the archived compiler file has a linked multi-section extent', () => {
  const at = descriptor(image, 2, 'IMP918');
  const pages = image.readUInt16BE(at + 18);
  assert.ok(pages > 16);
  let cell = image.readUInt16BE(at + 22);
  for (let p = 0; p < pages; p += 16) {
    assert.ok(cell >= 3200 && cell < 4096);
    assert.equal(image.readUInt16BE(site(2) + cell), 740 + p);
    cell = image.readUInt16BE(site(2) + cell + 2);
  }
  assert.equal(cell, 0);
});

test('729 published admission table, clock and private working sets', () => {
  const m = fresh();
  m.run();
  assert.equal(word(m, 122880), 2);
  const wheel = m.cpu.memory.slice(127488, 127520);
  assert.deepEqual(
    [1, 2, 3, 4].map((p) => wheel.filter((x) => x === p).length),
    [21, 8, 2, 1],
  );
  assert.deepEqual(
    Array.from({ length: 8 }, (_, i) => word(m, 127008 + 4 * i)),
    [1, 44, 1000000, 125000, 14, 13, 9, 11],
  );
  m.run(...login);
  assert.equal(word(m, 122944), 11);
  assert.ok(m.drumTraffic.includes(-1) && m.drumTraffic.includes(1));
  assert.ok(m.drums.every((d) => d.length === 2097152 && d.some((b) => b)));
  const transfers = m.transfers.length;
  m.run('WORK');
  assert.equal(m.transfers.length, transfers);
  assert.ok(word(m, 122944 + 20) >= 30000);
  for (const n of [29, 55, 63, 73]) assert.ok(count(m, n) > 0);
  m.run('STOP');
  assert.ok(count(m, 77) > 0);
});

test('729 two console lines are interleaved by P2 clock dispatch', () => {
  const m = fresh();
  m.run(...login, 'WRITE', 'ALPHA');
  m.console(2, '', 'GUEST2', 'EMAS', 'WRITE', 'BETA');
  const participants = [];
  const step = m.cpu.step.bind(m.cpu);
  m.cpu.step = () => {
    if (m.cpu.state === 1) {
      const id = word(m, 2140);
      if (participants.at(-1) !== id) participants.push(id);
    }
    step();
  };
  const output = m.exchange(1, { port: 1, line: 'WORK' }, { port: 2, line: 'WORK' });
  assert.deepEqual(output, ['WORK COMPLETE', ':']);
  assert.deepEqual(m.second.slice(-2), output);
  assert.deepEqual(participants.filter(Boolean).slice(0, 4), [1, 2, 1, 2]);
  assert.deepEqual(m.run('READ'), ['ALPHA', ':']);
  assert.deepEqual(m.console(2, 'READ'), ['BETA', ':']);
  assert.equal(m.transfers.filter((x) => x === 723).length, 1);
  assert.equal(m.transfers.filter((x) => x === 726).length, 1);
  assert.ok(m.transfers.includes(110) && m.transfers.includes(120));
});

test('729 sparse disc-file addresses keep both devices and spindle halves distinct', () => {
  const m = fresh();
  for (const unit of [0, 1])
    for (const quadrant of [0, 1]) m.files.page(unit, quadrant, 40959)[0] = 2 * unit + quadrant;
  for (const unit of [0, 1])
    for (const quadrant of [0, 1])
      assert.equal(m.files.page(unit, quadrant, 40959)[0], 2 * unit + quadrant);
  assert.throws(() => m.files.page(0, 1, 40960), /address/);
});

test('729 compiler reads system files and produces the same object and links as flat IMP', async () => {
  const { compileArchive } = await import('./docs/imp-self.js');
  const m = fresh();
  const source = '%BEGIN;%INTEGER I;I=2+2;%ENDOFPROGRAM';
  assert.deepEqual(m.run(...login, 'WRITE', source, 'IMP(NOTE,OBJECT)').slice(-2), [
    'OBJECT STORED',
    ':',
  ]);
  for (const p of [740, 741, 742, 732, 733, -737, -770])
    assert.ok(m.transfers.includes(p), String(p));
  const obj = compileArchive(Buffer.from(source + '\n'));
  const expected = Buffer.concat([...obj.sections, obj.linkRecords]);
  const saved = m.disc.slice(site(737), site(738));
  assert.deepEqual(Buffer.from(saved.slice(48, 48 + expected.length)), expected);
  assert.match(Buffer.from(m.disc.slice(site(770), site(771))).toString(), /4 STATEMENTS COMPILED/);
  assert.ok(m.run('IMP', '%BEGIN;WRONG;%ENDOFPROGRAM').includes('COMPILATION FAILED'));
  assert.deepEqual(m.disc.slice(site(737), site(738)), saved);
  assert.deepEqual(m.run('READ'), [source, ':']);
});

test('729 missing compiler permission prevents launching the compiler', () => {
  const m = fresh();
  m.disc[descriptor(m.disc, 2, 'IMP918') + 10] = 0;
  assert.ok(m.run(...login, 'IMP').includes('NO COMPILER'));
  assert.ok(!m.transfers.includes(740));
});

test('729 P4 dumps core, seals tape and resets users at fresh IPL', () => {
  const m = fresh();
  m.run(...login, 'WRITE', 'SAVED');
  m.cpu.store.storageKey(0x76000, false, 0x30);
  const low = m.cpu.memory.slice(0, 8192);
  const next = m.crash();
  assert.equal(m.cpu.state, 4);
  assert.equal(m.tape.length, 193);
  assert.ok(m.tapeClosed);
  assert.deepEqual(m.tape[0], low.slice(0, 4096));
  assert.deepEqual(m.tape[1], low.slice(4096));
  for (let i = 2; i < 192; i++)
    assert.deepEqual(m.tape[i], m.cpu.memory.slice(i * 4096, (i + 1) * 4096));
  assert.equal(m.tape[192].length, 136 * 4 + 1536);
  assert.equal(m.tape[192][544 + 0x76000 / 512] & 0xf0, 0x30);
  assert.equal(new DataView(m.tape[192].buffer).getUint32(96 * 4), m.cpu.scratch[96] >>> 0);
  assert.throws(() => m.run('READ'), /stopped/);
  assert.equal(next.cpu.pc, 0x2400);
  assert.equal(word(next, 122944), 0);
  assert.deepEqual(next.run(...login, 'READ').slice(-4), [
    'PROCESS STARTED 24/08/72 12.00',
    ':',
    'SAVED',
    ':',
  ]);
});

const edit = (name, ...lines) => ['EDIT(' + name + ')', ...lines, '.END'];
const hello = edit('TEST', '%BEGIN', 'PRINTSTRING("HELLO")', 'NEWLINE', '%ENDOFPROGRAM');
test('729 source, object and listing survive IPL and failed replacement', () => {
  const m = fresh();
  assert.ok(m.run(...login, ...hello, 'IMP(TEST,TESTOBJ)', 'RUN(TESTOBJ)').includes('HELLO'));
  const reboot = new System729(m.disc);
  assert.ok(reboot.run(...login, 'LIST(TEST)').includes('PRINTSTRING("HELLO")'));
  assert.match(
    reboot.run(...edit('TEST', '%BEGIN', 'BLAH', '%ENDOFPROGRAM'), 'IMP(TEST,TESTOBJ)').join('\n'),
    /NAME NOT SET/,
  );
  assert.match(reboot.run('LIST(SS#LIST)').join('\n'), /NAME NOT SET/);
  assert.deepEqual(reboot.run('RUN(TESTOBJ)'), ['HELLO', ':']);
  assert.ok(
    reboot.console(2, '', 'GUEST2', 'EMAS', 'RUN(TESTOBJ)').includes('COMMAND OR FILE ERROR'),
  );
});
test('729 INSERTFILE resolves a dynamic reference on first call and reuses it', () => {
  const m = fresh();
  m.run(
    ...login,
    ...edit(
      'LIB',
      '%EXTERNALROUTINE TALK',
      'PRINTSTRING("FROM LIB")',
      'NEWLINE',
      '%END',
      '%ENDOFFILE',
    ),
    'IMP(LIB,LIBOBJ)',
    ...edit('TEST', '%BEGIN', '%DYNAMICROUTINESPEC TALK', 'TALK', 'TALK', '%ENDOFPROGRAM'),
    'IMP(TEST,TESTOBJ)',
  );
  assert.deepEqual(m.run('RUN(TESTOBJ)'), ['UNRESOLVED TALK', ':']);
  assert.deepEqual(m.run('INSERTFILE(LIBOBJ)', 'RUN(TESTOBJ)'), [':', 'FROM LIB', 'FROM LIB', ':']);
  assert.ok(new System729(m.disc).run(...login, 'RUN(TESTOBJ)').includes('FROM LIB'));
  const siteNo = new DataView(m.disc.buffer, m.disc.byteOffset).getUint16(
    descriptor(m.disc, 3, 'LIBOBJ') + 22,
  );
  const reads = () => m.transfers.filter((x) => x === siteNo).length;
  m.run(
    ...edit(
      'TEST',
      '%BEGIN',
      '%DYNAMICROUTINESPEC TALK',
      '%INTEGER I',
      'I=0',
      'TALK %IF I=1',
      '%ENDOFPROGRAM',
    ),
    'IMP(TEST,TESTOBJ)',
  );
  const before = reads();
  assert.deepEqual(m.run('RUN(TESTOBJ)'), [':']);
  assert.equal(reads(), before);
  m.run(
    ...edit('TEST', '%BEGIN', '%EXTERNALROUTINESPEC TALK', 'TALK', '%ENDOFPROGRAM'),
    'IMP(TEST,TESTOBJ)',
  );
  assert.deepEqual(m.run('RUN(TESTOBJ)'), ['FROM LIB', ':']);
  assert.equal(reads(), before + 1);
  assert.deepEqual(m.run('RUN(LIBOBJ)'), ['PROGRAM ERROR', ':']);
});
test('729 divide interrupt returns a saved link and resumes the console', () => {
  const m = fresh();
  m.run(
    ...login,
    ...edit(
      'TEST',
      '%BEGIN',
      '%ROUTINE BAD(%INTEGER X)',
      'WRITE(20//X,2)',
      '%END',
      'BAD(0)',
      '%ENDOFPROGRAM',
    ),
    'IMP(TEST,TESTOBJ)',
  );
  assert.deepEqual(m.run('RUN(TESTOBJ)'), [
    'DIVIDE ERROR',
    'NEXT PC 1E84B8  R11 008098',
    'RETURN PC 1E84D2',
    ':',
  ]);
  assert.deepEqual(m.run('READ'), ['EMPTY', ':']);
});
test('729 core map is reciprocal and both users execute the same Director frame', () => {
  const m = fresh();
  m.run(...login, 'READ');
  m.console(2, '', 'GUEST2', 'EMAS', 'READ');
  assert.equal(m.transfers.filter((site) => site === 726).length, 1);
  let shared = false;
  for (let s = 1; s < 40; s++) {
    const frame = word(m, 90112 + 4 * s);
    if (frame) {
      assert.ok(frame >= 57 && frame <= 95);
      assert.equal(word(m, 91136 + 4 * frame), s);
    }
    if (word(m, 86016 + 4 * s) === 726) {
      assert.ok(frame);
      assert.equal(word(m, 102400 + 4 * 48) & 4095, frame);
      shared = (word(m, 92160 + 4 * s) & 6) === 6;
    }
  }
  assert.ok(shared);
});
test('729 rebuilds IMP from disc under replacement pressure and loads it after IPL', async () => {
  const { compilerSeed } = await import('./docs/imp-self.js');
  const seed = compilerSeed(),
    m = fresh();
  assert.ok(m.run(...login, 'IMP(IMP918S,NEWIMP)').includes('COMPILATION SUCCESSFUL'));
  assert.ok(word(m, word(m,2140) === 1 ? 2524 : 59000 + 160 + 16) > 0);
  const b = Buffer.from(m.disc.subarray(site(900), site(932)));
  assert.equal(b.readUInt32BE(40), 1);
  let pos = 48;
  for (const [i, section] of seed.sections.entries()) {
    assert.equal(b.readUInt32BE(16 + 4 * i), section.length);
    assert.equal(b.compare(Buffer.from(section), 0, section.length, pos, pos + section.length), 0);
    pos += section.length;
  }
  assert.equal(b.readUInt32BE(36), seed.links.length);
  for (const link of seed.links) {
    assert.deepEqual(
      {
        kind: b.readUInt32BE(pos),
        extra: b.readUInt32BE(pos + 4),
        offset: b.readUInt32BE(pos + 8),
        name: b.toString('ascii', pos + 13, pos + 13 + b[pos + 12]),
      },
      link,
    );
    pos += 24;
  }
  assert.equal(pos, b.readUInt32BE(12));
  m.transfers.length = 0;
  assert.ok(m.run('GENERATE(NEWIMP)').includes('SYSTEM DISC READY'));
  assert.ok(m.transfers.includes(900));
  assert.ok(!m.transfers.some(n => n >= 741 && n <= 768));
  assert.equal(image.compare(m.spare, 0, site(2), 0, site(2)), 0);
  assert.ok(new System729(m.spare).run(...login,'READ').includes('EMPTY'));
  // Remove the seed's code and globals. Only the shared low-page gates remain.
  m.disc.fill(0, site(741), site(769));
  const boot = new System729(m.disc);
  assert.ok(boot.run(...login, ...hello, 'NEWIMP(TEST,TESTOBJ)', 'RUN(TESTOBJ)').includes('HELLO'));
});

test('separate MAGIPLS experiment relocates the three header words and enters P2', async () => {
  const { StateMachine } = await import('./docs/states.js');
  const { assemble } = await import('./docs/usercode.js');
  const cpu = new StateMachine(assemble(readFileSync('docs/magipl-entry.uc', 'utf8')), 0x100000);
  cpu.memory.copyWithin(0x40000, 0, 0x100);
  cpu.memory.fill(0, 0, 0x100);
  cpu.pc = 0x40000;
  const v = new DataView(cpu.memory.buffer);
  // Synthetic tape header at page 3. The production 729 disc never uses this path.
  for (const [i, x] of [0x6800, 0x40, 0x5020, 0].entries()) v.setUint32(12288 + 4 * i, x);
  for (let i = 0; i < 30 && cpu.state === 3; i++) cpu.step();
  assert.equal(cpu.state, 2);
  assert.equal(cpu.pc, 0x3040);
  assert.deepEqual([...cpu.regs.slice(11, 15)], [0x9800, 0x3040, 0x8020, 0x3040]);
  assert.equal(cpu.scratch[36], 0xf00003);
  assert.equal(cpu.scratch[37] & 0xffff, 0x900);
  assert.equal(v.getUint32(12288), 0x6800);
});

test('729 rebuilds each guest IMP unit from its on-disc source with matching sections and links', async () => {
  const { compile918 } = await import('./docs/imp-self.js');
  const m = fresh();
  m.run(...login);
  for (const unit of ['console','index','user','bci','director','demons','main','pager',
    'result','storage','schedule','loader','link','file','connect','shell']) {
    const source = unit.slice(0,7).toUpperCase() + 'S';
    const expected = compile918(readFileSync('docs/729'+unit+'s.txt','utf8'));
    assert.deepEqual(m.run('IMP('+source+',SYSOBJ)'), ['COMPILATION SUCCESSFUL',':'],unit);
    const object = Buffer.from(m.disc.subarray(site(1030),site(1032)));
    let at = 48;
    for (const [i,bytes] of expected.sections.entries()) {
      assert.equal(object.readUInt32BE(16+i*4),bytes.length,unit);
      assert.equal(object.compare(bytes,0,bytes.length,at,at+bytes.length),0,unit+' section '+i);
      at += bytes.length;
    }
    assert.equal(object.readUInt32BE(36),expected.links.length,unit);
    assert.equal(object.compare(expected.linkRecords,0,expected.linkRecords.length,at,
      at+expected.linkRecords.length),0,unit+' linkage');
  }
  assert.ok(new System729(m.disc).run(...login,'FLIST').includes('SYSOBJ'));
});

test('729 login, asynchronous input, output and reattachment go through the console services', () => {
  const m = fresh();
  m.run(...login);
  for (const s of [204,205,206,208,216]) assert.equal(count(m,s),1,'service '+s);
  assert.equal(count(m,217),3); // process, console and one suspended POFF
  assert.equal(word(m,0x38000+708),0);
  assert.equal(word(m,0x38000+728),0x38000+832);
  assert.equal(word(m,2140),0); // DEMONS has the processor
  assert.deepEqual(m.run('READ'),['EMPTY',':']);
  assert.equal(Buffer.from(m.transmitted[0]).toString(),'PROCESS STARTED 24/08/72 12.00\r\nEMPTY\r\n');
  assert.equal(m.transmitted[1].length,0);
  m.run('LOGOUT');
  for (const s of [209,210,211]) assert.equal(count(m,s),1);
  const previous = count(m,217);
  m.run(...login);
  assert.equal(count(m,217)-previous,2); // report 6 only, then POFF for the next command
  assert.equal(word(m,0x38000+84),1);
});

test('729 FLIST and FILEANAL use the selected account and survive a new IPL', () => {
  const m=fresh();
  m.run(...login,'EDIT(ONE)','ABC','.END');
  assert.ok(m.run('FLIST').includes('ONE'));
  assert.ok(!m.console(2,'','GUEST2','EMAS','FLIST').includes('ONE'));
  const cold = new System729(m.disc);
  assert.ok(cold.run(...login,'FLIST').includes('ONE'));
  assert.deepEqual(cold.run('FILEANAL(NEWIMP)'),['NEWIMP PAGES X000020',':']);
  assert.deepEqual(cold.run('FILEANAL(ONE)'),['ONE PAGES X000001',':']);
});

// Boot an independent P1 client on a disposable disc. The test only
// replaces the user program and its GLA, never the running Supervisor.
async function consoleClient(body) {
  const {compile918}=await import('./docs/imp-self.js');
  const {placeIMP}=await import('./docs/resident.js');
  const m=fresh(), memory=new Uint8Array(0x220000);
  const obj=compile918(`%begin
%constinteger b=65536,p=66336,x=66368
%integer i
%routine svc(%integer s,a,v)
 integer(b)=s<<16
 integer(b+12)=a
 integer(b+16)=v
 *BAL_15,2300(12)
%end
%routine pon(%integer s,id,a,v)
 integer(p)=s<<16
 integer(p+4)=id
 integer(p+12)=a
 integer(p+16)=v
 svc(216,p,0)
%end
%routine poff
 svc(217,x,0)
%end
%routine check(%integer d,f,n)
 poff
 ->bad %unless integer(x)&65535=d %and integer(x+12)=f
 %return %if integer(x+16)=n
bad:svc(128,0,0)
%end
${body}
svc(128,0,0)
%endofprogram`);
  placeIMP(memory,obj,0x200000,0x210000,0x211000,0x31000);
  for (const [page,at] of [[723,0x200000],[724,0x210000]])
    m.disc.set(memory.subarray(at,at+4096),site(page));
  return m;
}

test('729 PON accepts another request before GET completes, preserves SACT and wraps the FIFO', async () => {
  const m = await consoleClient(`
pon(204,7,0,1)
check(1,0,2162688)
check(6,1,0)
check(7,0,0)
pon(204,8,0,1)
check(8,2,0)
pon(205,9,0,1)
check(9,0,0)
pon(206,10,0,b+128)
pon(202,127,0,0)
check(127,0,128)
pon(212,12,0,0)
check(10,-1,0)
check(12,0,0)
pon(212,13,0,0)
check(13,3,0)
pon(211,14,1,0)
check(14,2,0)
%cycle i=20,1,51
 pon(201,i,0,0)
%repeat
%cycle i=20,1,51
 check(i,0,0)
%repeat
pon(206,60,0,b+128)
check(60,0,3)
svc(128,0,0) %if byteinteger(b+130)#10
svc(128,0,0) %if byteinteger(b+128)#'A'
integer(b)=(50<<16)!2
*BAL_15,2300(12)`);
  m.run(...login);
  assert.equal(count(m,201),32);
  assert.equal(count(m,212),2);
  assert.equal(word(m,0x38000+708),0);
  assert.equal(word(m,0x38000+724),60);
  m.run('AB');
  assert.equal(word(m,0x38000+728),0);
  assert.equal(word(m,2140),0);
});

test('729 device input keeps the incomplete tail after LF, ETX and EM and accepts a full block', async () => {
  const m=await consoleClient(`
poff
poff
svc(204,15,1)
pon(201,10,15,0)
check(10,0,128)
pon(206,11,15,b+128)
check(11,0,128)
pon(201,12,15,0)
check(12,0,6)
pon(206,13,15,b+128)
check(13,0,6)
svc(128,0,0) %if byteinteger(b+133)#25
pon(201,14,15,0)
check(14,0,0)
svc(206,15,b+128)
svc(128,0,0) %unless integer(b+16)=3
svc(128,0,0) %unless byteinteger(b+128)='D'
integer(b)=(50<<16)!2
*BAL_15,2300(12)`);
  m.typeAhead(1,Uint8Array.from([...Array(128).fill(65),65,10,66,3,67,25,68]));
  assert.equal(m.run(...login).at(-1),'PASSWORD:');
  assert.equal(count(m,206),3);
  m.run('E');
  assert.equal(word(m,2140),0);
});
test('729 a 33rd unread reply stops only the offending process',async()=>{
  const m=await consoleClient(`
poff
poff
%cycle i=1,1,33
 pon(201,10,0,0)
%repeat`);
  m.run(...login);
  assert.equal(count(m,216),33);
  assert.equal(word(m,0x38000+708),32);
  assert.equal(word(m,2140),0);
  assert.deepEqual(m.console(2,''),['EDINBURGH MULTI-ACCESS SYSTEM','NAME:']);
});

test('729 POFF without a GET stays asleep when a line is typed', async () => {
  const m=await consoleClient(`
poff
poff
svc(204,0,1)
poff`);
  m.run(...login);
  assert.equal(word(m,2324),2);
  assert.deepEqual(m.run('NO GET'),[]);
  assert.equal(word(m,2140),0);
  assert.equal(word(m,0x38000+728),0x38000+832);
  assert.ok(m.console(2,'').includes('NAME:'));
});

test('729 P3 takes the input and page channel interrupts before P2 checks status', () => {
  const m = fresh();
  m.run();
  const start = word(m, 2592);
  const device = m.cpu.startDevice;
  let lines = 0, pages = 0, replies = 0;
  m.cpu.startDevice = (selector) => {
    const status = device(selector);
    if (status === 0 && selector === 291) lines++;
    if (status === 0 && [289,290,294,295,300,301,303].includes(selector)) pages++;
    if (selector === 296) {
      assert.equal(status, 0);
      assert.equal(word(m,2592), start + ++replies);
    }
    return status;
  };
  m.run(...login, 'READ');
  assert.equal(lines, 4);
  assert.ok(pages > 0);
  assert.equal(replies, lines + pages);
  assert.equal(m.cpu.store.flags, 0);
});

test('729 a failed build invalidates the target and leaves the source usable', () => {
  const m = fresh();
  m.spare.set(image);
  m.disc[descriptor(m.disc,2,'MAINS')+10] = 0;
  assert.ok(m.run(...login,'GENERATE').includes('GENERATION FAILED'));
  assert.equal(new DataView(m.spare.buffer).getUint32(0), 0);
  assert.deepEqual(m.run('READ'), ['EMPTY',':']);
  assert.deepEqual(new System729(m.disc).run(...login,'READ').slice(-2), ['EMPTY',':']);
});

test('729 guest builds two generations from disc and boots edited IMP and Usercode', () => {
  const m = fresh();
  m.run(...login);
  const first = m.run('GENERATE');
  assert.deepEqual(first.slice(-2), ['SYSTEM DISC READY',':']);
  assert.equal(word(m,2584),24);
  const check = (a,b) => assert.equal(image.compare(m.spare,a,b,a,b),0,'offset '+a);
  check(0,site(2));
  check(site(100),site(171));
  assert.ok(!image.subarray(site(171),site(177)).some(Boolean));
  assert.ok(m.spare.subarray(site(171),site(177)).some(Boolean));
  check(site(177),site(187));
  check(site(720),site(729));
  check(site(734),site(735));
  check(site(772),site(776));
  const second = new System729(m.spare);
  assert.ok(second.run(...login).includes('PROCESS STARTED 24/08/72 12.00'));
  const bytes = Buffer.from(second.disc.buffer);
  const at = bytes.indexOf('PROCESS STARTED',site(982));
  assert.ok(at >= site(982) && at < site(985));
  bytes.write('REBUILT STARTED',at);
  // The unused tail of the IPL record makes a visible assembly marker.
  const deck = site(186);
  const end = bytes.indexOf('LIMIT DS 0D',deck);
  assert.ok(end > deck && end < deck+4096);
  const insert = Buffer.from(" DC X'12345678'\n");
  bytes.copyWithin(end+insert.length,end,deck+4096-insert.length);
  insert.copy(bytes,end);
  bytes.writeUInt32BE(bytes.readUInt32BE(deck+1728)+insert.length,deck+1728);
  assert.ok(second.run('GENERATE').includes('SYSTEM DISC READY'));
  assert.deepEqual(second.spare.subarray(site(171),site(177)),m.spare.subarray(site(171),site(177)));
  assert.equal(Buffer.from(second.spare).readUInt32BE(128),0x12345678);
  assert.equal(bytes.readUInt32BE(128),0);
  const cold = new System729(second.spare);
  const result = cold.run(...login,...hello,'IMP(TEST,TESTOBJ)','RUN(TESTOBJ)');
  assert.ok(result.includes('REBUILT STARTED 24/08/72 12.00'));
  assert.ok(result.includes('HELLO'));
  assert.ok(cold.console(2,'','GUEST2','EMAS','READ').includes('EMPTY'));
  assert.ok(cold.run('GENERATE').includes('GENERATION FAILED'));
});

test('729 SKIMP compiles both archived programs, links them and runs the edited deck', () => {
  const m = fresh();
  assert.ok(m.run(...login,'SKIMP').includes('SKIMP JOB FAILED'));
  const deck = readFileSync('docs/skimp/answer.in','ascii').trimEnd().split('\n');
  const out = m.run(...edit('SKIMPI',...deck),'SKIMP');
  assert.ok(out.includes(' 42'));
  assert.ok(out.includes('STOPPED AT   13'));
  for (const page of [1056,1064]) {
    assert.ok(m.transfers.includes(-page));
    assert.ok(m.transfers.includes(page));
  }
  assert.ok(m.run('READ').includes('EMPTY'));
});

test('729 rejects an empty NEWIMP and an unknown link type before publishing IPL', () => {
  const m = fresh();
  assert.ok(m.run(...login,'GENERATE(NEWIMP)').includes('GENERATION FAILED'));
  assert.equal(new DataView(m.spare.buffer).getUint32(0), 0);
  const start = m.cpu.startDevice;
  let injected = false;
  m.cpu.startDevice = (s) => {
    if (!injected && s === 304 && word(m,2048) === site(1030) && word(m,2584) === 1) {
      const object = new DataView(m.disc.buffer,site(1030),8192);
      const first = 48 + object.getUint32(8);
      assert.equal(object.getUint32(first),20);
      object.setUint32(first,99);
      injected = true;
    }
    return start(s);
  };
  assert.deepEqual(m.run('GENERATE'),['ASSS','MAINS','GENERATION FAILED',':']);
  assert.ok(injected);
  assert.equal(new DataView(m.spare.buffer).getUint32(0),0);
  assert.deepEqual(m.run('READ'),['EMPTY',':']);
});
