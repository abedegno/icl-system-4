import { declarations } from './imp-declarations.mjs';
import { liveReader, liveDispatch } from './imp-live.mjs';
import { specialCSS, initialisers, indexed, whileLoops } from './imp-special.mjs';
import { bufferCalls } from './imp-buffer.mjs';
import { workspace } from './imp-workspace.mjs';
import { listingCalls } from './imp-listing.mjs';
import { objectCalls, objectService } from './imp-lput.mjs';
import { fixedArrays, arrays, matrices } from './imp-arrays.mjs';
import { faultBank } from './imp-fault.mjs';
import { archiveCalls, listCalls } from './imp-archive-calls.mjs';
import { extended } from './imp-extended.mjs';
import { conditions } from './imp-ccond.mjs';
import { calls, relative } from './imp-calls.mjs';
import { ownLayout, layout, firstScope, stride } from './imp-layout.mjs';
import { nativeControl } from './imp-native-control.mjs';
import assert from 'node:assert/strict';
import { deflateRawSync } from 'node:zlib';
import { executeBackend } from './imp-runner.mjs';
import { assemble } from './docs/usercode.js';
import { compileSubset } from './imp-subset.mjs';

// Load a second overlay over the parser, leaving its output in place.
export function generateStream({
  nameBases,
  memory,
  start,
  end,
  source,
  ops,
  model,
  records,
  runtime,
  emitCode,
}) {
  const { m, slot, put, stops, frame, outer, buffer, heap, freeList, cursor, ca, free, A } =
    runtime;
  const lines = source.split('\n');
  const range = (a, b) => lines.slice(a - 1, b).map((x) => x.trim());
  const driver = 90112,
    meta = 131072,
    log = 400000,
    halt = 4094,
    pristine = 57344;
  const v = new DataView(memory.buffer);
  const get = (n) => v.getInt32(slot(n).D);
  Object.assign(slot('STPTRS'), { D: 3250, size: 2 });
  Object.assign(slot('LINK'), { reg: 15 });
  for (const [n, x] of Object.entries({
    ARRAYBASE: A,
    INPUT: start,
    AUDIT: start,
    LIMIT: end,
    META: meta,
    OUTPUT: log,
    TOPPTR: 500,
    HEAP: heap,
    PRISTINE: pristine,
    CURSOR: cursor,
    CAADDR: ca,
    FREE: free,
    BUFFER: buffer,
  }))
    put(n, x);
  m.set(freeList, pristine);
  // Assemble the two inline Usercode blocks verbatim apart from IMP punctuation.
  function move(first, last, at) {
    const rows = range(first, last)
      .flatMap((row) => row.split(';'))
      .map((x) =>
        x.trim().replace(':', '').replace('*', ' ').replace('_', ' ').replace(/[<>]/g, ''),
      );
    const listing = [
      'A EQU ' + slot('ARRAYBASE').D,
      'J EQU ' + slot('J').D,
      'R EQU ' + slot('R').D,
      'TOPPTR EQU ' + slot('TOPPTR').D,
      ' ORG ' + at,
      ...rows,
      'M4 BCR 15,' + (first === 8639 ? 6 : 7),
    ].join('\n');
    const image = assemble(listing, ops);
    assert.ok(image.bytes.length <= at + 128);
    m.set(image.bytes.slice(at), at);
  }
  move(8639, 8647, 3400);
  move(8604, 8612, 3528);
  // The former test exits and CUCS service now return to a common R11
  // entry. BALR leaves the identity of the caller in the low bits of R15.
  for (let at = 3986; at <= 3998; at += 2) m.set([5, 0xfb], at);
  // STORE AR has a single call site. Bind its INTEGERNAME SUCCESS to
  // the caller's I and keep R7 for the return through the inline copy.
  const storeEntry = 3648;
  const store = compileSubset(
    [...range(8634, 8635), 'STORECOPY', ...range(8648, 8649), '%RETURN'],
    {
      slot: (n) => slot(n === 'SUCCESS' ? 'I' : n),
      base: 11,
      origin: storeEntry,
      call(name, emit) {
        assert.equal(name, 'STORECOPY');
        emit(0x45, 6, 0, 0, 3400);
      },
    },
  );
  assert.ok(store.pc < 4096);
  // CUCS locals must not overwrite the enclosing CUCI's X (index).
  // The layout pass has already defined forward labels, including offset 0.
  const cucs = (a, b) =>
    range(a, b).map((row) =>
      row
        .split(/;[ ]*!/)[0]
        .replace(/\bX\b/g, 'CX')
        .replace(/\bY\b/g, 'CY')
        .replace(/\bCA\b/g, 'CURRENT'),
    );
  const extraBase = driver + 8192;
  put('EXTRABASE', extraBase);
  put('OBJECT', 1800000);
  put('INSERTID', runtime.insertId);
  // The outer jump crosses the intervening routine bodies in the image.
  // Link the labelled main block as a separate R10 section.
  const mainLabel = Number(lines[394].match(/->(\d+)/)[1]);
  assert.equal(Number(lines[8574].match(/(\d+):\s*%BEGIN/)[1]), mainLabel);
  put('MAINLABEL', mainLabel);
  put('ROOTSCOPE', firstScope);
  const extra = emitCode(nativeControl(runtime));
  put('CALLBASE', extraBase + 4096);
  put('WORDPTR', 500000 + nameBases.word);
  put('LETTPTR', 500000 + nameBases.lett);
  const callBank = emitCode(calls(runtime, lines));
  put('CONDBASE', extraBase + 8192);
  const condBank = emitCode(conditions(runtime, lines));
  put('EXTBASE', extraBase + 12288);
  const extBank = emitCode(extended(runtime));
  put('ARCHBASE', extraBase + 16384);
  const archBank = emitCode(archiveCalls(runtime, lines));
  put('FAULTBASE', 122880);
  const faultCode = emitCode(faultBank(runtime));
  put('RELBASE', 86016);
  const relBank = emitCode(relative(runtime));
  put('MATRIXBASE', 53248);
  const matrixBank = emitCode(matrices(runtime));
  put('BUFBASE', 12288);
  const bufBank = emitCode(bufferCalls(runtime));
  put('WORKBASE', 28672);
  const workBank = emitCode(workspace(runtime));
  put('FIXBASE', 36864);
  const fixedBank = emitCode(fixedArrays(runtime));
  put('PRINTBASE', 40960);
  const printBank = emitCode(listingCalls(runtime));
  put('OBJBASE', 45056);
  const objBank = emitCode(objectCalls(runtime));
  const extensions = [initialisers, indexed, whileLoops, listCalls].map((build, i) => {
    const at = 2011136 + i * 4096;
    put(['INITBASE', 'INDEXBASE', 'WHILEBASE', 'LISTCALLBASE'][i], at);
    const bytes = emitCode(build(runtime));
    memory.set(bytes, at);
    return [at, Buffer.from(bytes).toString('base64')];
  });
  put('ARRBASE', 126976);
  const arrBank = emitCode(arrays(runtime));
  const plan = compileSubset(
    [
      'STATUS=(LINK&4095)-2',
      '->SYMBOL %IF STATUS=3986',
      '->CUCI %IF STATUS=3994 %AND A(PIN+1)=3',
      'SIZE=0',
      '%IF STATUS=3988 %OR STATUS=3996 %THEN %START',
      'SIZE=INTEGER(CURSOR);->BAD %IF SIZE#INTEGER(CAADDR) %OR SIZE>4095',
      '%FINISH',
      '->LOG %IF PASSNO=0',
      // BINSERT uses the short R7 convention in the reconstructed TORP.
      '->EXTRAARM %IF FLAT=1',
      'NEWINSERT=OBJECT %IF REC(1)=9 %AND REC(5)=2 %AND REC(6)=INSERTID',
      '->EXTRAARM %UNLESS NEWINSERT#0 %AND INSERTEND=0 %AND REC(1)=8',
      'INSERTEND=OBJECT+2;SIZE=2;STATUS=15;SHORTINTEGER(BUFFER)=2039',
      'EXTRAARM:->CHECKSIZE %IF SIZE#0',
      'STATUS=1;FAULTBANK %IF FLAT=0 %AND (REC(1)=13 %OR (REC(1)=1 %AND LEN=11))',
      'CALLBANK %IF REC(1)=1 %OR REC(1)=9',
      'EXTBANK %IF STATUS=1 %AND REC(1)=1',
      'RELBANK %IF STATUS=1 %AND (REC(1)=1 %OR REC(1)=5)',
      'CONDBANK %IF REC(1)=5',

      'INITBANK %IF STATUS=1 %AND (REC(1)=17 %OR REC(1)=24)',
      'INDEXBANK %IF STATUS=1 %AND REC(1)=1',
      'WHILEBANK %IF STATUS=1 %AND (REC(1)=6 %OR REC(1)=3)',
      'MATRIXBANK %IF STATUS=1 %AND (REC(1)=7 %OR REC(1)=17)',
      'FIXBANK %IF STATUS=1 %AND REC(1)=7',
      'ARRAYBANK %IF STATUS=1 %AND (REC(1)=7 %OR REC(1)=1 %OR REC(1)=17)',
      'OBJBANK %IF STATUS=1 %AND (REC(1)=1 %OR REC(1)=17 %OR REC(1)=9)',
      'PRINTBANK %IF STATUS=1 %AND (REC(1)=1 %OR REC(1)=5)',
      'ARCHBANK %IF STATUS=1 %AND FLAT=0 %AND (REC(1)=1 %OR REC(1)=8 %OR REC(1)=9)',
      'LISTCALLBANK %IF STATUS=1 %AND FLAT=0 %AND REC(1)=1',
      'BUFBANK %IF STATUS=1 %AND (REC(1)=24 %OR REC(1)=1 %OR REC(1)=5)',
      'WORKBANK %IF STATUS=1 %AND (REC(1)=1 %OR REC(1)=2 %OR REC(1)=3)',
      'EXTRA %IF STATUS=1',
      'CHECKSIZE:',
      'INTEGER(META+8)=SIZE %IF PASSNO=1',
      '->BAD %IF SIZE#INTEGER(META+8)',
      'LOG:SHORTINTEGER(OUTPUT)=LINE;SHORTINTEGER(OUTPUT+2)=STATUS;SHORTINTEGER(OUTPUT+4)=SIZE;SHORTINTEGER(OUTPUT+6)=PIN',
      'OUTPUT=OUTPUT+8;INDEX=0',
      '%WHILE INDEX<SIZE %CYCLE',
      'SHORTINTEGER(OBJECT)=SHORTINTEGER(BUFFER+INDEX);OBJECT=OBJECT+2',
      'SHORTINTEGER(OUTPUT)=SHORTINTEGER(BUFFER+INDEX);INDEX=INDEX+2;OUTPUT=OUTPUT+2',
      '%REPEAT',
      'META=META+12',
      ...range(8592, 8599),
      ...range(8603, 8603),
      'COMPACT;SHIFTS=SHIFTS+1',
      ...range(8613, 8615),
      '1:->HALT %IF INPUT=LIMIT',
      'R=SHORTINTEGER(INPUT);INPUT=INPUT+2;INDEX=0',
      '->BAD %IF R>=500 %OR R<2 %OR INPUT+R*2>LIMIT',
      '%WHILE INDEX<R %CYCLE',
      'A(INDEX)=SHORTINTEGER(INPUT);INPUT=INPUT+2;INDEX=INDEX+1',
      '%REPEAT',
      'A(R)=0',
      ...range(8579, 8581),
      'PEAK=STMTSHELD %IF STMTSHELD>PEAK',
      ...range(8582, 8582),
      ...range(8583, 8583),
      'STORED=STORED+1',
      ...range(8584, 8585),
      '10:PIN=STPTRS(1);TAGS=INTEGER(META);CURRENT=INTEGER(META+4)',
      // Independent read cursor checks every halfword after compaction,
      // even when CSS will decline the statement.
      'COUNT=SHORTINTEGER(AUDIT);AUDIT=AUDIT+2;INDEX=PIN-1;RAW=AUDIT;LEN=COUNT',
      '%WHILE COUNT>0 %CYCLE',
      '->BAD %IF A(INDEX)#SHORTINTEGER(AUDIT)',
      'AUDIT=AUDIT+2;INDEX=INDEX+1;COUNT=COUNT-1',
      '%REPEAT',
      'INTEGER(CURSOR)=0;INTEGER(CAADDR)=0;INTEGER(FREE)=16;RESETLIST;->CSS',
      'SYMBOL:RESOLVED=RESOLVED+1',
      ...cucs(3374, 3377),
      ...cucs(3382, 3383),
      'LABPOS=PAGE*4;LABEND=INTEGER(TAGS+STRIDE-4)',
      'FINDLABEL:->BAD %IF LABPOS>=LABEND',
      '->FOUNDLABEL %IF INTEGER(TAGS+LABPOS)=K',
      'LABPOS=LABPOS+8;->FINDLABEL',
      'FOUNDLABEL:AD=INTEGER(TAGS+LABPOS+4);K=AD-CY;I=CX',
      ...cucs(3393, 3395),
      'WORDTAG=INTEGER(TAGS+PAGE*2+FNAME*4);->BAD %IF WORDTAG=0',
      'I=WORDTAG>>12;K=WORDTAG&4095',
      ...cucs(3397, 3397),
      ...cucs(3399, 3408),
      'K=0 %IF PASSNO=1;->BAD %IF K<0 %OR K>4095;RESUME',
    ],
    {
      slot,
      base: 11,
      external: { ...stops, HALT: halt, BAD: 4092 },
      call(name, emit) {
        const bases = {
          INITBANK: 'INITBASE',
          INDEXBANK: 'INDEXBASE',
          WHILEBANK: 'WHILEBASE',
          LISTCALLBANK: 'LISTCALLBASE',
          EXTRA: 'EXTRABASE',
          RELBANK: 'RELBASE',
          MATRIXBANK: 'MATRIXBASE',
          ARRAYBANK: 'ARRBASE',
          FAULTBANK: 'FAULTBASE',
          CALLBANK: 'CALLBASE',
          CONDBANK: 'CONDBASE',
          EXTBANK: 'EXTBASE',
          BUFBANK: 'BUFBASE',
          WORKBANK: 'WORKBASE',
          FIXBANK: 'FIXBASE',
          PRINTBANK: 'PRINTBASE',
          OBJBANK: 'OBJBASE',
          ARCHBANK: 'ARCHBASE',
        };
        if (Object.hasOwn(bases, name)) {
          emit(0x58, 12, 0, 0, slot(bases[name]).D);
          return emit(5, 7, 12);
        }
        if (name === 'RESUME') return emit(7, 15, 6);
        if (name === 'RESETLIST') {
          emit(0x58, 1, 0, 0, slot('HEAP').D);
          emit(0x58, 2, 0, 0, slot('PRISTINE').D);
          for (let j = 0; j < 4096; j += 256) emit(0xd2, 256, 1, j, 2, j);
          return;
        }
        if (name === 'STOREAR') return emit(0x45, 7, 0, 11, storeEntry);
        assert.equal(name, 'COMPACT');
        emit(0x45, 7, 0, 0, 3528);
      },
    },
  );
  assert.ok(plan.pc < storeEntry);
  const driverCode = emitCode(plan.requests);
  const layoutBase = driver + 4096;
  put('LAYOUTBASE', layoutBase);
  put('OWNBASE', 61440);
  const layoutCode = emitCode(layout(runtime, start, meta, driver + plan.labels.get('1')));
  const ownCode = emitCode(ownLayout(runtime));
  memory.fill(0, 0, log);
  memory.fill(0, firstScope);
  assert.ok(end <= firstScope && meta + 12 * records.length <= log);
  // Only pass zero receives the reference sizes. The compressed image
  // ends before this table, so replay has to measure each statement.
  for (const [i, r] of records.entries()) v.setInt32(meta + 12 * i + 8, r.size ?? 0);
  m.fill(0, A, A + 1600);
  m.fill(0, buffer, buffer + 4096);
  memory.set(m);
  memory.set(extra, extraBase);
  memory.set(callBank, extraBase + 4096);
  memory.set(condBank, extraBase + 8192);
  memory.set(extBank, extraBase + 12288);
  memory.set(archBank, extraBase + 16384);
  memory.set(relBank, 86016);
  memory.set(matrixBank, 53248);
  memory.set(bufBank, 12288);
  memory.set(workBank, 28672);
  memory.set(fixedBank, 36864);
  memory.set(printBank, 40960);
  memory.set(objBank, 45056);
  memory.set(arrBank, 126976);
  memory.set(faultCode, 122880);
  memory.set(driverCode, driver);
  memory.set(ownCode, 61440);
  memory.set(layoutCode, layoutBase);
  memory.set(emitCode(store.requests), driver + storeEntry);
  const pack = (from, to) => deflateRawSync(memory.subarray(from, to)).toString('base64');
  // Exclude the parser output, source, and generated code from the image.
  const overlay = {
    extensions,
    declarations: declarations(runtime.globals, lines),
    ...specialCSS(lines, runtime.globals),
    ...liveReader(lines, runtime.globals, nameBases),
    ...liveDispatch(lines, runtime.globals),
    lput: objectService(),
    entry: layoutBase,
    driver,
    frame,
    outer,
    halt,
    log,
    low: pack(0, meta),
    meta,
    bodyNames: {},

    fields: Object.fromEntries(
      [
        'K',
        'CURRENT',
        'ROOTSCOPE',
        'OUTPUT',
        'INPUT',
        'LIMIT',
        'LINE',
        'META',
        'NEWINSERT',
        'INSERTEND',
        'ENTRYBINSERT',
        'PASSNO',
        'FLAT',
        'GAPS',
        'FIRSTGAP',
        'OBJECT',
        'NEST',
        'SUBPTR',
      ].map((n) => [n, slot(n).D]),
    ),
  };
  const { steps, digest } = executeBackend(overlay, memory);
  assert.equal(get('SCOPES'), model.scopes.length);
  assert.equal(
    get('DEFINED'),
    model.scopes.reduce((sum, s) => sum + s.vars.size, 0),
  );
  for (const [i, scope] of model.scopes.entries()) {
    const at = firstScope + i * stride;
    for (const [id, x] of scope.vars)
      assert.equal(v.getInt32(at + 8192 + 4 * id), x.B * 4096 + x.D, scope.name + ' ' + x.name);
    const labels = new Map();
    for (let j = 16384; j < v.getInt32(at + stride - 4); j += 8)
      labels.set(v.getInt32(at + j), v.getInt32(at + j + 4));
    assert.deepEqual(labels, new Map([...scope.labels].map(([k, x]) => [k, x.D])), scope.name);
  }
  assert.equal(get('STMTSHELD'), 0);
  assert.equal(get('AUDIT'), end);
  assert.equal(get('PEAK'), 14);
  assert.equal(get('SHIFTS'), 6602);
  assert.equal(get('META'), meta + 12 * records.length);
  assert.equal(get('RESOLVED'), model.refs.length);
  let p = log,
    queued = 0,
    bytes = 0;
  const totals = {},
    offsets = new Map();
  for (const [i, r] of records.entries()) {
    const status = r.kind === 'inline' ? 'EMITTED' : r.dispatch.status;
    const size = v.getUint16(p + 4);
    const expected = ['ASSIGNED', 'EMITTED'].includes(status) ? r.bytes : [];
    assert.deepEqual(
      [v.getUint16(p), v.getUint16(p + 2), size],
      [r.record[0], stops[status], expected.length],
      'statement ' + i,
    );
    if (v.getUint16(p + 6) > 1) queued++;
    totals[status] = (totals[status] ?? 0) + 1;
    p += 8;
    if (size) {
      const code = memory.slice(p, p + size);
      assert.deepEqual([...code], [...expected], 'line ' + r.record[0]);
      r.bytes = code;
      offsets.set(r, [p, size]);
      bytes += size;
      p += size;
    }
  }
  assert.equal(p, get('OUTPUT'));
  assert.equal(queued, get('STORED'));
  assert.equal(queued, 6972);
  assert.equal(bytes, 13494);
  const routines = {};
  for (const name of ['REPLACE123', 'FIND', 'FIND3', 'FROM123']) {
    const { parts } = model.scopes.find((s) => s.name === name).section;
    assert.ok(parts.length && parts.every((r) => offsets.has(r)), name);
    routines[name] = parts.map((r) => offsets.get(r));
    for (const r of parts) overlay.bodyNames[records.indexOf(r)] = name;
  }
  const stats = {
    totals,
    queued,
    bytes,
    scopes: get('SCOPES'),
    definitions: get('DEFINED'),
    relocations: get('RESOLVED'),
    steps,
    digest,
    compactions: get('SHIFTS'),
    peak: get('PEAK'),
  };
  console.log('STORE AR / CSS', stats);
  return { ...stats, overlay, routines };
}
