// A single machine reads the file, calls FETCH AR and saves length-prefixed
// analysis records. Only inspect the output after the machine has stopped.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { deflateRawSync } from 'node:zlib';
import {
  executeParser,
  bootstrapProgram,
  executeSmall,
  checkGeneration,
  checkCalls,
} from './imp-runner.mjs';

import { assemble } from './docs/usercode.js';
import { compileSubset, encode } from './imp-subset.mjs';
import { installConstants } from './imp-constants.mjs';

export function runStream({
  image,
  source,
  lines,
  listing,
  tr,
  ops,
  sym,
  slot,
  compiledBase,
  fetch,
  formats,
  bases,
  ar,
  cc,
  stack,
  emitCode,
  compileStream,
  listingImage,
  perm13,
  perm20,
  relocatedPerm20,
  expectedArrays,
  finalPass,
}) {
  const start = 2600,
    save = 3600,
    stop = 3800,
    file = 500000,
    output = 1000000;
  const m = image.slice(0, file),
    v = new DataView(m.buffer);
  const reader = assemble(
    [' ORG ' + start, ...listing.map((x) => (x === ' B RETURN' ? ' BR 7' : x))].join('\n'),
    ops,
  );
  assert.ok(reader.bytes.length < save);
  m.set(reader.bytes.slice(start), start);
  m.fill(0, bases.WORD, compiledBase);
  m.fill(0, ar, ar + 1600);
  m.set(tr, 48000);
  // The table elements are bytes, but its address occupies a full word.
  const fields = new Map();
  fields.set('OPC', { B: 0, D: sym('OPC'), size: 4 });
  function field(n) {
    if (fields.has(n)) return fields.get(n);
    if (['LL', 'FILEPTR', 'TR', 'TLINE', 'NP', 'CHAR'].includes(n))
      return { B: 0, D: reader.symbols.get(n), size: ['NP', 'CHAR'].includes(n) ? 1 : 4 };
    return slot(n);
  }
  const put = (n, x) => v.setInt32(field(n).D, x);
  for (const [n, D] of [
    ['USED', reader.symbols.get('LENGTH')],
    ['BUFFER', reader.symbols.get('CC')],
  ])
    fields.set(n, { B: 0, D, size: 4 });
  const values = {
    MAXUSED: 31000,
    ENDPTR: 0,
    PHYSICAL: 0,
    OUTPTR: output,
    OUTEND: 2 * 1024 * 1024 - 1800,
    MODE: 0,
    DELIMITER: 0,
    LISTS: 0,
    NAMEPTR: 0,
    CONTINUED: 0,
    QUOTED: 0,
    LISTLINES: 0,
    READERBASE: bases.TRTABS,
  };
  let next = save + 64;
  for (const [n, x] of Object.entries(values)) {
    fields.set(n, { B: 0, D: next, size: 4 });
    next += 4;
    put(n, x);
  }
  assert.ok(next < stop);
  for (const [n, x] of Object.entries({
    TR: 48000,
    TLINE: 49000,
    FILEPTR: file,
    BUFFER: cc - 1,
    LENGTH: cc,
    Q: cc,
    STMTS: 0,
    NEXT: 1,
    OPC: 0,
    NEM: 0,
  }))
    put(n, x);

  const origin = fetch.pc + 4;
  // Reserve the first instruction for the constant routines' refill link.
  const constants = installConstants({ m, lines, sym, slot, emitCode, refill: origin });
  assert.ok(Math.max(...constants.local.values()) + 4 <= start);
  for (const [name, D] of constants.local) fields.set('CONST' + name, { B: 0, D, size: 4 });
  // R12 holds FETCH AR's section base. R13 returns to FETCH AR, R9
  // returns to TEXTTEXT and R14 returns to CONST or CONSTLIST.
  let copyStart, copyBranch;
  const plan = compileSubset(
    [
      'MORE:SAVE;DELIMITER=ARG;MODE=1;USED=LENGTH-BUFFER',
      'LISTLINES=LISTLINES+1 %IF DELIMITER=0',
      'QUOTED=QUOTED+1 %IF DELIMITER#0',
      '->CARD',
      'TEXT:SAVE;DELIMITER=QU;MODE=2;USED=LENGTH-BUFFER;QUOTED=QUOTED+1;->CARD',
      'READ:SAVE;MODE=0;DELIMITER=0;USED=0;LINE=PHYSICAL+1;CLEAR',
      'CARD:->EOF %IF FILEPTR>=ENDPTR',
      '->LIMIT %IF USED>MAXUSED',
      'LL=ENDPTR-FILEPTR-1;CHAR=DELIMITER;NP=0;NP=1 %IF DELIMITER#0',
      'PHYSICAL=PHYSICAL+1;TOKENISE',
      '->READY %IF DELIMITER#0 %OR USED<2',
      '->READY %UNLESS BYTEINTEGER(BUFFER+USED-1)=195',
      'USED=USED-2;CONTINUED=CONTINUED+1;->CARD',
      'READY:LENGTH=BUFFER+USED;INTEGER(LENGTH+1)=0',
      '->TEXTRET %IF MODE=2',
      '->CONSTRET %IF MODE=1',
      '->READAGAIN %IF USED=1',
      'RESTORE;RETURNREAD',
      'READAGAIN:LINE=PHYSICAL+1;USED=0;->CARD',
      'TEXTRET:Q=Q+1;RESTORE;RETURNTEXT',
      'CONSTRET:RESTORE;RETURNCONST',
      'ACCEPT:->LIMIT %IF OUTPTR>=OUTEND %OR R>780 %OR R<2',
      'SHORTINTEGER(OUTPTR)=R;OUTPTR=OUTPTR+2;COPY',
      '->CHECK %IF CONSTREADY=0',
      'CONSTREADY=0;LISTS=LISTS+1',
      // Bind the inline assembler's two tables by their interned names.
      'NAMEPTR=LETT+SHORTINTEGER(WORD+A(6)*2)',
      "OPC=CONSTBEGINPOOL %IF INTEGER(NAMEPTR)=X'034F5043'",
      "NEM=CONSTBEGINPOOL %IF INTEGER(NAMEPTR)=X'034E454D'",
      'CHECK:->STOP %IF A(1)=8 %AND A(2)=1',
      'BEGIN:CLEAR;FETCH',
    ],
    {
      base: 12,
      origin,
      external: { EOF: stop + 2, STOP: stop, LIMIT: sym('LIMIT') },
      slot(n) {
        if (n === 'ARG') return { reg: 1 };
        return field(n);
      },
      call(n, emit) {
        if (n === 'SAVE') return emit(0x90, 0, 15, 0, save);
        if (n === 'RESTORE') return emit(0x98, 0, 15, 0, save);
        if (n === 'TOKENISE') {
          emit(0x58, 5, 0, 0, field('READERBASE').D);
          emit(0x1b, 6, 6);
          emit(0x45, 7, 0, 0, start);
          return;
        }
        if (n === 'CLEAR') {
          emit(0x41, 1, 0, 0, ar);
          emit(0x92, 0, 0, 1, 0);
          for (let j = 1; j < 1600; j += 256) emit(0xd2, Math.min(256, 1600 - j), 1, j, 1, j - 1);
          return;
        }
        if (n === 'COPY') {
          emit(0x41, 1, 0, 0, ar);
          emit(0x58, 2, 0, 0, field('OUTPTR').D);
          emit(0x58, 3, 0, 0, sym('R'));
          copyStart = emit(0x48, 4, 0, 1, 0);
          emit(0x40, 4, 0, 2, 0);
          emit(0x41, 1, 0, 1, 2);
          emit(0x41, 2, 0, 2, 2);
          copyBranch = emit(0x46, 3, 0, 12, 0);
          emit(0x50, 2, 0, 0, field('OUTPTR').D);
          return;
        }
        if (n === 'FETCH') return emit(0x47, 15, 0, 12, 0);
        const link = { RETURNREAD: 13, RETURNTEXT: 9, RETURNCONST: 14 }[n];
        assert.ok(link, n);
        emit(7, 15, link);
      },
    },
  );
  assert.ok(plan.pc < formats.pc);
  let offset = origin;
  for (const op of plan.requests) {
    if (op === copyStart) copyBranch[4] = offset;
    offset += encode(op).length;
  }
  assert.ok(copyBranch[4] >= origin);
  const driver = emitCode(plan.requests);
  m.set(driver, compiledBase + origin);
  for (const [name, target] of [
    ['NEED', 'READ'],
    ['NEXTTEXT', 'TEXT'],
    ['DONE', 'ACCEPT'],
  ]) {
    m.set(encode([0x47, 15, 0, 12, plan.labels.get(target)]), sym(name));
  }
  const program = {
    names: {
      word: bases.WORD,
      lett: bases.LETT,
      slots: {
        OUTPTR: field('OUTPTR').D,
        ...Object.fromEntries(['WORD', 'LETT', 'NEXT', 'NNAMES', 'DSIZE'].map((n) => [n, sym(n)])),
      },
    },
    file,
    output,
    entry: compiledBase + plan.labels.get('BEGIN'),
    accepted: compiledBase + plan.labels.get('CHECK'),
    readerLink: next,
    stop,
    stack,
    base: compiledBase,
    fields: Object.fromEntries(
      [...Object.keys(values), 'FILEPTR', 'STMTS'].map((n) => [n, field(n).D]),
    ),
    errors: {
      EOF: stop + 2,
      LIMIT: sym('LIMIT'),
      SYNTAX: sym('SYNTAX'),
      REFILL: reader.symbols.get('REFILL'),
    },
    data: deflateRawSync(m).toString('base64'),
  };
  const { records, stats, memory } = executeParser(
    program,
    Buffer.from(source, 'latin1'),
    6 * 1024 * 1024,
  );
  assert.deepEqual(
    records,
    finalPass.records.map((r) => r.record),
  );
  assert.equal(stats.digest, finalPass.digest);
  assert.equal(stats.bytes, 395127);
  assert.equal(stats.physical, 9420);
  assert.equal(stats.arrays, expectedArrays.size);
  for (const { at, data } of expectedArrays.values())
    assert.ok(data.equals(memory.subarray(at, at + data.length)));
  const result = new DataView(memory.buffer);
  for (const [id, name] of finalPass.names.entries()) {
    const at = bases.LETT + result.getUint16(bases.WORD + id * 2);
    assert.equal(Buffer.from(memory.slice(at + 1, at + 1 + memory[at])).toString('latin1'), name);
  }
  for (const [line, n] of [
    [6, 'OPC'],
    [30, 'NEM'],
  ])
    assert.equal(result.getInt32(sym(n)), expectedArrays.get(line).at);
  console.log('Continuous input', stats);
  const end = result.getInt32(program.fields.OUTPTR);
  const backend = compileStream(memory, output, end, program.names);
  backend.overlay.listing = listingImage;
  backend.overlay.perm13 = perm13;
  backend.overlay.perm20 = perm20;
  backend.overlay.relocatedPerm20 = relocatedPerm20;
  const trial = bootstrapProgram(backend.overlay, memory, end, false);
  for (const { at, data } of expectedArrays.values()) {
    const saved = 1900000 + at - 180000;
    assert.ok(data.equals(memory.subarray(saved, saved + data.length)));
  }
  assert.equal(trial.stats.counts[34], 34);
  console.log('Independent layout', trial.stats);
  backend.trial = trial.stats;
  assert.equal(trial.stats.counts[3988], 1023);
  assert.equal(trial.stats.counts[3996], 1037);
  assert.equal(trial.stats.counts[23], 106);
  assert.equal(trial.stats.counts[28], 2);
  assert.equal(trial.stats.counts[24], 32);
  assert.equal(trial.stats.counts[36], 10);
  assert.equal(trial.stats.counts[37], 2);
  assert.equal(
    trial.stats.gaps,
    Object.values(trial.stats.byForm).reduce((a, b) => a + b, 0),
  );
  for (const [name, body] of Object.entries(trial.bodies))
    assert.equal(body.toString('hex'), backend.verified[name], name);
  const example = readFileSync(new URL('examples/bootstrap.imp', import.meta.url), 'latin1');
  checkGeneration(backend.overlay, memory, end, trial, program, Buffer.from(source, 'latin1'));
  checkCalls(program, backend.overlay, trial.bodies.BINSERT);
  const demo = executeSmall(program, backend.overlay, example, trial.bodies.BINSERT);
  assert.equal(demo.data.getInt32(68), 12);
  assert.equal(demo.data.getInt32(64), 10);
  console.log('Native example', demo.stats, demo.steps);
  const other = executeSmall(program, backend.overlay, example.replace('T=10', 'T=11'));
  assert.equal(other.data.getInt32(68), 101);
  const squares = executeSmall(
    program,
    backend.overlay,
    '%BEGIN\n%INTEGER I,T\nT=0\n%CYCLE I=1,1,10\nT=T+I*I\n%REPEAT\n%ENDOFPROGRAM\n',
  );
  assert.equal(squares.data.getInt32(68), 385);
  for (const x of [1, 2]) {
    const block = executeSmall(
      program,
      backend.overlay,
      '%BEGIN\n%INTEGER X\nX=' +
        x +
        '\n%IF X=1 %THEN %START\nX=10\n%FINISH\nX=X+1\n%ENDOFPROGRAM\n',
    );
    assert.equal(block.data.getInt32(64), x === 1 ? 11 : 3);
  }
  assert.throws(
    () => executeSmall(program, backend.overlay, '%BEGIN\n%INTEGER I\nI=I(2)\n%ENDOFPROGRAM\n'),
    /Unsupported statement at line 3/,
  );
  const run = (src) =>
    executeSmall(program, backend.overlay, '%BEGIN\n' + src + '\n%ENDOFPROGRAM\n');
  for (const [type, values, want] of [
    ['%BYTEINTEGER', '15,255,17', 255],
    ['%SHORTINTEGER', '2,-12,55', -12],
    ['%INTEGER', '9,123456,17', 123456],
  ]) {
    const sample = run(
      '%CONST' + type + '%ARRAY VALUES(1:3)=' + values + '\n%INTEGER I,T\nI=2\nT=VALUES(I)',
    );
    assert.equal(sample.data.getInt32(68), want, type);
  }
  assert.equal(
    run(
      '%INTEGER I,J\nI=3\n%WHILE I<7 %CYCLE\nI=I+1\n%REPEAT\n%CYCLE J=1,1,I\n%REPEAT',
    ).data.getInt32(68),
    7,
  );
  const callObject = (body) =>
    run('%SYSTEMROUTINESPEC LPUT(%INTEGER A,B,C,D)\n%INTEGER P,X\nP=16452\nX=16909060\n' + body);
  const open = 'LPUT(0,1,9,18)\n';
  const linked = callObject(
    open + 'LPUT(1,4,0,P)\nLPUT(2,3,2,P)\nLPUT(3,1,0,P)\nLPUT(4,2,1,P)\nLPUT(7,24,0,P)',
  );
  assert.equal(linked.object.state, 2);
  assert.deepEqual([...linked.object.sections[0]], [1, 2, 3, 4]);
  assert.deepEqual([...linked.object.directory], [1, 2, 3, 4, ...Array(20).fill(0)]);
  assert.deepEqual([...linked.object.sections[2]], [1]);
  assert.deepEqual([...linked.object.sections[3]], [0, 1, 2]);
  assert.deepEqual(
    linked.object.sections.map((s) => s.length),
    [4, 5, 1, 3],
  );
  assert.deepEqual([...linked.object.sections[1]], [0, 0, ...linked.object.directory.slice(0, 3)]);
  for (const bad of [
    'LPUT(1,1,0,P)',
    open + open.trim(),
    open + 'LPUT(1,4,2046,P)',
    open + 'LPUT(7,23,0,P)',
    open + 'P=57343\nLPUT(1,4,0,P)',
    open + 'P=-1\nLPUT(1,4,0,P)',
    open + 'LPUT(7,24,0,P)\nLPUT(1,1,0,P)',
  ])
    assert.throws(() => callObject(bad), /IDL reached/);
  assert.throws(() => callObject(open + 'LPUT(20,0,28,0)'), /Unsupported statement/);
  const printed = run(
    "%INTEGER I\nI=5\nNEWLINES(1)\nSPACES(2)\n%PRINTTEXT'AB'\n%PRINTTEXT'C'\nWRITE(I,2)",
  );
  assert.equal(printed.listing, '\n  ABC  5');
  const loop = run('%INTEGER I,N,T\nN=64\nT=0\n%CYCLE I=0,16,N-16\nT=T+I\n%REPEAT');
  assert.equal(loop.data.getInt32(72), 96);
  for (const [expr, bits] of [
    ['0', 0n],
    ['1', 0x4110000000000000n],
    ['-1', 0xc110000000000000n],
    ["X'80000000'", 0xc880000000000000n],
    ['(-1)>>1', 0x487fffffff000000n],
  ]) {
    assert.equal(run('%LONGREAL X\nX=' + expr).data.getBigUint64(64), bits, expr);
  }
  for (const [type, width] of [
    ['%BYTEINTEGER', 1],
    ['%SHORTINTEGER', 2],
    ['%INTEGER', 4],
  ]) {
    const data = run('%INTEGER N\nN=5\n' + type + '%ARRAY A(2:N)\nA(3)=77').data;
    const start = data.getUint32(88);
    assert.equal(start, 36864);
    assert.equal(data.getUint32(84), start - width * 2);
    assert.equal(data.getUint8(start - 16384 + 2 * width - 1), 77);
  }
  assert.throws(() => run('%INTEGER N\nN=1\n%INTEGERARRAY A(2:N)'), /IDL reached/);
  assert.throws(() => run('%INTEGER N\nN=4000\n%INTEGERARRAY A(0:N)'), /IDL reached/);
  const matrix = run('%INTEGER N\nN=4\n%SHORTINTEGERARRAY A(0:2,0:N)').data;
  assert.deepEqual(
    Array.from({ length: 11 }, (_, i) => matrix.getUint32(68 + i * 4)),
    [0x20002, 0, 2, 3, 0, 4, 15, 36864, 36864, 16384 + 68, 3],
  );
  for (const a of [0, 1])
    for (const b of [0, 1])
      for (const c of [0, 1]) {
        for (const [expr, expected] of [
          ['(A=1 %OR B=1) %AND C=1', (a || b) && c],
          ['A=1 %OR (B=1 %AND C=1)', a || (b && c)],
          ['A=1 %AND B=1 %AND C=1', a && b && c],
        ]) {
          const body = `%INTEGER A,B,C,D\nA=${a}\nB=${b}\nC=${c}\nD=0\n%IF ${expr} %THEN D=1`;
          assert.equal(run(body).data.getInt32(76), expected, body);
        }
      }
  for (const [expr, expected] of [
    ['4096', 4096],
    ["X'FFFFFFF0'", -16],
    ["X'80000000'", -2147483648],
    ["X'12345678'", 0x12345678],
  ])
    assert.equal(run('%INTEGER X\nX=' + expr).data.getInt32(64), expected, expr);
  const widths = run('%INTEGER A,B\n%SHORTINTEGER S\n%BYTEINTEGER C\nS=0-2\nC=258\nA=S\nB=C');
  assert.equal(widths.data.getInt32(64), -2);
  assert.equal(widths.data.getInt32(68), 2);
  const proc = '%INTEGER X\n%ROUTINE SUM(%INTEGER A,B,C,D)\nX=A+B+C+D\n%END\n';
  assert.equal(run(proc + 'SUM(1,2,3,4)').data.getInt32(64), 10);
  for (const bad of ['SUM(1,2,3)', 'SUM(1,2,3,4,5)'])
    assert.throws(() => run(proc + bad), /Unsupported statement at line 6/);
  assert.throws(
    () => run('%SYSTEMINTEGERMAPSPEC OTHER(%INTEGER N)\n%INTEGER X\nX=OTHER(46)'),
    /Unsupported statement/,
  );
  console.log('Compound conditions, constants, integer widths and argument checks passed');
  return { ...stats, program, backend };
}
