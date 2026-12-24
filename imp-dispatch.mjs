// Release 9/18 scalar integer path. The input is the halfword record built by
// COMPARE. Unsupported forms leave via an explicit stop, never partial output.
import assert from 'node:assert/strict';
import { Machine } from './docs/machine.js';
import { compileSubset, encode } from './imp-subset.mjs';

export function dispatcher(source, model, names, images) {
  const lines = source.split('\n');
  const line = (n) => lines[n - 1].split(/;\s*!/)[0].trim();
  const range = (a, b) =>
    Array.from({ length: b - a + 1 }, (_, i) => line(a + i)).filter((x) => !x.startsWith('!'));
  const arm = (n) => line(n).split(':').slice(1).join(':');
  const cpu = new Machine({ bytes: [], codeEnd: 4094 }, 131072),
    m = cpu.memory,
    v = new DataView(m.buffer);
  const A = 1024,
    frame = 8192,
    outer = 16384,
    buffer = 24576,
    heap = 49152,
    tags = 81920;
  const slots = new Map();
  let next = 64,
    literal = 1024;
  function slot(n) {
    if (!slots.has(n)) {
      if (next === A) next = 3660; // Additional scalars after the two queue copy routines.
      // R13 stays based at 32768 throughout both backend passes. Store
      // the bank literals there instead of sharing the low scratch arrays.
      if (/^HEX[0-9A-F]+$/.test(n)) {
        assert.ok(literal < 4096, n);
        slots.set(n, { B: 13, D: literal, size: 4 });
        literal += 4;
        return slots.get(n);
      }
      assert.ok(next < 3984, n);
      slots.set(n, { B: 0, D: next, size: 4 });
      next += 4;
    }
    return slots.get(n);
  }
  const put = (n, x) => v.setInt32(slot(n).D + (slot(n).B === 13 ? 32768 : 0), x),
    get = (n) => v.getInt32(slot(n).D);
  for (const [name, D, size] of [
    ['A', A, 2],
    ['PRECEDENCE', 2650, 1],
    ['MCINST', 2700, 2],
    ['STK', 2800, 4],
    ['SAVEDOPS', 2920, 4],
    ['SAVEDPREC', 3020, 4],
  ])
    slots.set(name, { D, size, B: 0 });
  for (const [name, at] of [
    ['ASLIST', heap],
    ['TAGS', tags],
  ]) {
    put(name, at);
    Object.assign(slot(name), { indirect: true, size: name === 'TAGS' ? 4 : 1 });
  }
  const prx = model.scopes.find((s) => s.name === 'PRX');
  const layout = (n) => outer + model.variable(prx, names.indexOf(n)).D;
  const cursor = layout('PPCURR'),
    ca = layout('CA');
  m[layout('CHECKSP')] = 1;
  v.setInt32(layout('CODE'), buffer);
  let entry = 4096;
  for (const [name, hex] of Object.entries(images)) {
    const bytes = Buffer.from(hex, 'hex');
    put('ENTRY' + name, entry);
    m.set(bytes, entry);
    entry += bytes.length;
  }
  const listBase = layout('ASLIST'),
    free = layout('ASL');
  put('ENTRYBINSERT', entry);

  v.setInt32(listBase, heap);
  const freeList = new Uint8Array(4096);
  for (let at = 16; at < 4080; at += 16) new DataView(freeList.buffer).setInt16(at + 14, at + 16);
  const precedence = line(70).split('=')[1].replace(';', '').split(',').map(Number);
  assert.equal(precedence.length, 12);
  m.set(precedence, slot('PRECEDENCE').D + 1);
  const mc = [
    ...range(5065, 5068)
      .join('')
      .matchAll(/X'([0-9A-F]+)'/g),
  ];
  assert.equal(mc.length, 22);
  mc.forEach((match, i) => v.setUint16(slot('MCINST').D + 2 * (10 + i), parseInt(match[1], 16)));
  const stops = {
    EMITTED: 3988,
    UNSUPPORTED: 3990,
    PRINT: 3992,
    INLINE: 3994,
    ASSIGNED: 3996,
    OTHER: 3998,
  };
  const finish = new Map(Object.entries(stops).map(([n, x]) => [x, n]));
  const sections = [];
  function section(rows, switches = {}) {
    const base = 65536 + sections.length * 4096;
    const { requests, pc } = compileSubset(rows, {
      slot,
      switches,
      base: 12,
      external: stops,
      call(name, emit, count) {
        if (name === 'CUCS') {
          emit(0x45, 6, 0, 0, 3986);
          return;
        }
        if (name === 'BINSERT') {
          assert.equal(count, 5);
          // BINSERT expects two SHORTINTEGERNAME arguments followed by three words.
          for (let i = 0; i < 2; i++) emit(0x41, i + 1, 0, 0, slot(i ? 'RPBOT' : 'RPHEAD').D + 2);
          for (let i = 0; i < 5; i++) emit(0x50, i + 1, 0, 8, 64 + 4 * i);
          emit(0x58, 10, 0, 0, slot('ENTRYBINSERT').D);
          emit(0x05, 7, 10);
          return;
        }
        assert.equal(count, { PRR: 3, PRX: 5, PSI: 4, PSS: 6 }[name], name);
        for (let i = 0; i < count; i++) emit(0x50, i + 1, 0, 8, 64 + 4 * i);
        emit(0x58, 10, 0, 0, slot('ENTRY' + name).D);
        emit(0x05, 7, 10);
      },
    });
    assert.ok(pc < 4096, 'section size ' + pc);
    const bytes = Buffer.from(requests.flatMap(encode));
    m.set(bytes, base);
    sections.push({ base, pc, bytes });
    return base;
  }
  // Inter-section jumps load the destination section base in R12.
  function gate(n, i) {
    const address = 3200 + i * 8;
    stops[n] = address;
    m.set([0x58, 0xc0, 0, 0, 0x07, 0xfc], address);
    const D = slot('BASE' + n).D;
    v.setUint16(address + 2, D);
    put('BASE' + n, 65536 + i * 4096);
  }
  // CSS, CUI and ASSIGN. Disable listing, diagnostics and tag reduction.
  gate('CSS', 0);
  gate('TORP', 1);
  gate('EXPOP', 2);
  gate('CUCI', 3);
  put('PIN', 1);
  const css = section(
    [
      'P=PIN',
      ...range(1292, 1296),
      line(1315),
      'UI:' + arm(1331),
      line(1332).replace('LABFND', 'OTHER'),
      line(1334).replace('101', 'OTHER'),
      line(1335).split(';')[0],
      line(4630),
      line(4631).replace('SW(', 'UIARM('),
      'NAME:' + arm(4632),
      line(4633),
      '->OTHER',
      line(4635),
      'ASSOP=A(MARKER1+1);P1=KK;P2=P',
      line(4409).replace('SW(', 'ASSIGNMENT('),
      'SCALAR:->UNSUPPORTED %UNLESS A(P1+1)=2 %AND A(P1+2)=2',
      '->UNSUPPORTED %IF TAGS(A(P1))=0 %OR TAGS(A(P1))>>16>3',
      'TYPE=1',
      line(4443),
      '->TORP',
      'TEXT:' + line(4665).split(';')[0],
      '->PRINT',
      'USERCODE:' + line(2418).split('CUCI')[0],
      '->INLINE',
    ],
    {
      SW: { 1: 'UI', 24: 'USERCODE', 30: 'OTHER' },
      UIARM: { 1: 'NAME', 3: 'TEXT', 8: 'OTHER' },
      ASSIGNMENT: { 2: 'SCALAR', 3: 'UNSUPPORTED' },
    },
  );
  section(
    [
      'RPHEAD=0;RPBOT=0;MODE=1;DEPTH=0;PTYPE=1',
      'BEGINEXPR:OPSTK=0;OPPSTK=0',
      ...range(4862, 4871),
      'NAME:->UNSUPPORTED %IF TAGS(A(P))=0',
      line(4906).split('%IF')[0],
      line(4908),
      '->UNSUPPORTED %UNLESS A(P)=2 %AND A(P+1)=2',
      ...range(4909, 4916).map((x) => x.replace('%ELSE SKIP APP', '%ELSE ->UNSUPPORTED')),
      line(4917),
      '->UNSUPPORTED',
      'CONSTANT:' + line(4921),
      '->UNSUPPORTED %UNLESS C=1',
      'D=INTEGER(ADDR(A(P+1)))',
      line(4933),
      '->UNSUPPORTED %IF RPTYPE=1 %AND PASSNO=0',
      line(4934),
      '->INS',
      '50:',
      line(4949),
      line(4950),
      '->UNSUPPORTED %IF OPERATOR=1 %OR OPERATOR=8 %OR OPERATOR=12',
      ...range(4958, 4981),
      '->EXPOP %IF DEPTH=0',
      // Flatten the recursive TORP result into the same postfix list.
      'DEPTH=DEPTH-1;OPSTK=SAVEDOPS(DEPTH);OPPSTK=SAVEDPREC(DEPTH)',
      line(4947),
      '->50',
      'GROUP:->UNSUPPORTED %IF DEPTH>=24',
      'SAVEDOPS(DEPTH)=OPSTK;SAVEDPREC(DEPTH)=OPPSTK;DEPTH=DEPTH+1',
      line(4941),
      '->BEGINEXPR',
    ],
    { OPERAND: { 1: 'NAME', 2: 'CONSTANT', 3: 'GROUP', 4: 'UNSUPPORTED' } },
  );
  section(
    [
      'INHEAD=RPHEAD;MODE=1',
      ...range(5074, 5081),
      '->LOAD',
      ...range(5084, 5086),
      'OPERATOR:',
      line(5088),
      '->UNSUPPORTED %IF STPTR<KK',
      'STPTR=STPTR-KK;LEFT=STPTR+2;RIGHT=LEFT+1',
      ...range(5101, 5105),
      line(5113),
      'BINARY:',
      line(5563),
      line(5574).replaceAll('OPND1_XB', 'LEFT').replaceAll('OPND2_XB', 'RIGHT'),
      '->101',
      'NEG:PRR(19,LEFT,LEFT);->101',
      'SHIFT:PRX(128+OPCODE,LEFT,0,RIGHT,0);->101',
      'DIVIDE:PRR(24,0,LEFT);PRX(142,0,0,0,32);PRR(OPCODE,0,RIGHT);PRR(24,LEFT,1);->101',
      'MULT:PRR(24,1,LEFT); PRR(OPCODE,0,RIGHT); PRR(24,LEFT,1);->101',
      '101:STK(STPTR)=D',
      line(5120),
      line(5122),
      'FINISH:->UNSUPPORTED %UNLESS STPTR=1 %AND P=MARKER2-1',
      "DEST=TAGS(A(P1));DISP=DEST&X'FFF';STOREOP=80",
      '->FLOAT %IF DEST>>16=3',
      'STOREOP=64 %IF DEST>>16=1;STOREOP=66 %IF DEST>>16=2',
      'PRX(STOREOP,2,0,DEST>>12&15,DISP);->ASSIGNED',
      // FLOAT at 5714–5720, with the integer result in R2, R3 free
      // for the magnitude and floating register zero reserved.
      'FLOAT:',
      ...[5714, 5715, 5716, 5717, 5719, 5720].map((n) =>
        line(n)
          .replaceAll('P1', '2')
          .replaceAll('P2', '3')
          .replace('CODER', '12')
          .replace('WSPR', '11')
          .replaceAll('K', '0'),
      ),
      'PRX(96,0,0,DEST>>12&15,DISP);->ASSIGNED',
      'LOAD:->UNSUPPORTED %IF STPTR>=6',
      'VALUE=INTEGER(ADDR(ASLIST(D))+4);REG=STPTR+2',
      '->CONST %IF JJ=0',
      '->WIDE %IF JJ=1 %AND PASSNO#0',
      '->UNSUPPORTED %UNLESS JJ=2',
      "LOC=TAGS(A(VALUE));DISP=LOC&X'FFF';LOADOP=88",
      '->UNSUPPORTED %IF LOC>>16>=3',
      'LOADOP=72 %IF LOC>>16=1',
      'PRR(27,REG,REG) %IF LOC>>16=2;LOADOP=67 %IF LOC>>16=2',
      'PRX(LOADOP,REG,0,LOC>>12&15,DISP);->SAVED',
      'WIDE:WVAL=INTEGER(ADDR(A(VALUE+1)))',
      'PRX(65,REG,0,0,WVAL>>24);PRX(137,REG,0,0,12)',
      'PRX(65,REG,0,REG,WVAL>>12&4095);PRX(137,REG,0,0,12)',
      'PRX(65,0,0,0,WVAL&4095);PRR(22,REG,0);->SAVED',
      'CONST:PRX(65,REG,0,0,VALUE)',
      'SAVED:',
      line(5082),
      line(5083),
      '->2',
    ],
    {
      SW: {
        11: 'NEG',
        15: 'BINARY',
        16: 'BINARY',
        17: 'BINARY',
        18: 'BINARY',
        19: 'MULT',
        20: 'DIVIDE',
        22: 'BINARY',
        23: 'SHIFT',
        24: 'SHIFT',
        31: 'UNSUPPORTED',
      },
    },
  );
  // CUCI. Inline the tiny DB, DXB and DLB routines. CUCS remains a
  // relocation service, called with P still pointing at the alternative.
  const db = [
    '%IF A(P)=1 %THEN %START',
    'CUCS',
    '%FINISH %ELSE %START',
    line(3329),
    '->NOBASEREG %IF I=2',
    'I=A(P);P=P+1;->DBDONE',
    'NOBASEREG:I=0',
    'DBDONE:',
    '%FINISH',
  ];
  const dlb = range(3359, 3364);
  const readDB = (n) =>
    db.map((x) => x.replaceAll('NOBASEREG', 'NOBASEREG' + n).replaceAll('DBDONE', 'DBDONE' + n));
  const cuci = section(
    [
      'P=PIN+1',
      line(3274),
      line(3275),
      'RR:->UNSUPPORTED %IF OPCODE=0',
      line(3288),
      line(3289),
      'RX:',
      line(3293),
      '->RS %UNLESS OPNUM=2',
      'P=P+1',
      ...range(3341, 3351),
      '->SENDRX',
      'RS:->SHIFT %IF OPNUM=5',
      'X=A(P+1);P=P+2;->GETDB',
      'SHIFT:X=0;P=P+1',
      'GETDB:',
      ...readDB(1),
      'SENDRX:',
      line(3298),
      'SI:',
      ...readDB(2),
      'Z=0',
      '%IF A(P)#2 %THEN %START',
      'Z=INTEGER(ADDR(A(P+2)))',
      // 3304 advances four and 3306 one more. The isolated COMPARE
      // record has four halfwords in total including the alternative.
      '->UNSUPPORTED %UNLESS 0<=Z<=255',
      'P=P+3',
      ...range(3305, 3306),
      'SS:',
      ...dlb,
      'KK=K;Z=X',
      line(3310),
      '->PACK %UNLESS OPNUM=6',
      ...readDB(3),
      '->SENDSS',
      'PACK:',
      ...dlb,
      'X=1 %IF X=0',
      line(3313),
      'SENDSS:',
      line(3315),
      '99:->EMITTED',
    ],
    { OPTYPE: { 1: 'RR', 2: 'RX', 3: 'RX', 4: 'SI', 5: 'RX', 6: 'SS', 7: 'SS' } },
  );
  assert.ok(entry < frame && tags + names.length * 4 < m.length);
  const insertAddress = get('ENTRYBINSERT');
  let previous = null;
  function loadScope(scope) {
    if (scope !== previous) {
      m.fill(0, tags);
      for (let t = scope; t; t = t.parent)
        for (const [id, x] of t.vars) {
          if (model.variable(scope, id) !== x) continue;
          if (
            x.B >= 8 &&
            x.D < 4096 &&
            x.type === 1 &&
            x.size === 4 &&
            !x.ref &&
            x.lower === undefined &&
            (!x.width || x.width === 4)
          )
            v.setUint32(tags + id * 4, x.B * 4096 + x.D);
        }
      previous = scope;
    }
  }
  function run(a, scope, resolve) {
    loadScope(scope);
    assert.ok(a.length <= 800, a[0]);
    m.fill(0, A, 2650);
    a.forEach((word, i) => v.setInt16(A + i * 2, word));
    cpu.pc = cpu.regs[12] = resolve ? cuci : css;
    cpu.regs[8] = frame;
    cpu.regs[9] = outer;
    cpu.regs[13] = 32768;
    m.set(freeList, heap);
    v.setInt32(free, 16);
    v.setInt32(cursor, 0);
    v.setInt32(ca, 0);
    const start = cpu.steps;
    while (!finish.has(cpu.pc)) {
      if (cpu.pc === 3986) {
        const { B, D, p } = resolve(get('P') + 1);
        put('I', B);
        put('K', D);
        put('P', p);
        cpu.pc = cpu.regs[6] & 0xffffff;
        continue;
      }
      if (cpu.pc === 4000 || (cpu.pc === insertAddress && v.getInt32(free) === 0))
        return { status: 'UNSUPPORTED' };
      assert.ok(cpu.steps - start < 30000 && !cpu.done, 'dispatch ' + a[0] + ' ' + cpu.pc);
      cpu.step();
    }
    const status = finish.get(cpu.pc),
      p = get('P');
    if (status !== 'ASSIGNED' && status !== 'EMITTED') return { status, p };
    const size = v.getInt32(cursor);
    assert.equal(size, v.getInt32(ca));
    return { status, p, bytes: m.slice(buffer, buffer + size) };
  }
  // CUCI needs only the emitters. Use it to assemble BINSERT before
  // entering TORP. Retain the FAULT trap and add a short R7 return.
  const list = model.scopes.find((s) => s.name === 'BINSERT').section;
  const insert = Buffer.concat([
    ...list.parts.map((r) => {
      if (r.kind !== 'inline') {
        assert.equal(r.kind, 'gap');
        return Buffer.from(r.bytes);
      }
      const result = run(r.record, r.scope, (p) => model.resolve(r, p, false));
      assert.equal(result.status, 'EMITTED');
      assert.equal(result.bytes.length, r.size);
      return result.bytes;
    }),
    Buffer.from([7, 247]),
  ]);
  assert.ok(insertAddress + insert.length < frame);
  m.set(insert, insertAddress);
  m.fill(0, tags);
  previous = null;
  return {
    run,
    runtime: {
      m,
      slot,
      put,
      stops,
      frame,
      outer,
      buffer,
      heap,
      freeList,
      cursor,
      ca,
      free,
      A,
      insertId: names.indexOf('BINSERT'),
      cssId: names.indexOf('CSS'),
      pushId: names.indexOf('PUSH123'),
      pairId: names.indexOf('PUSH'),
      pconstId: names.indexOf('PCONST'),
      globals: {
        ...Object.fromEntries(
          'LEVEL RLEVEL RBASE LEVELINF NMDECS CODEBASE NMAX SBFLAG N RNEXT FLAG NAMES L M NEXT SET REGISTER GRUSE GRINF CCSTATE MONE LINENOS DIAGS2 CA PPCURR CODE LASTINST CONSTL4 CONSTL6 CONSTL8 DUMMYFORMAT R LINE OLDLINE STMTS HIT STMTSHELD STPTRS STOPSTM CHECKSP TOPPTR MARGIN COMPILER DIAGS1 CPRMODE MAINEP1 WORD LETT DSIZE NNAMES ASLIST UNASS ASL GLACA CONSTPTR SSTL CABUF DVHEAD CHECKS'
            .split(' ')
            .map((n) => [n, layout(n) - outer]),
        ),
        a: layout('A') - outer,
        tags: layout('TAGS') - outer,
        snum: layout('SNUM') - outer,
      },
    },
    sections: sections.map((x) => x.pc),
    images: Object.fromEntries(
      ['CSS', 'TORP', 'EXPOP', 'CUCI']
        .map((n, i) => [n, sections[i].bytes.toString('hex')])
        .concat([['BINSERT', insert.toString('hex')]]),
    ),
  };
}

// Feed fresh COMPARE records through the same code as the archive, then run
// the generated machine code with independent input and output storage.
export function verifyDispatch(engine, parse, names) {
  const vars = new Map(
    ['I', 'J', 'K'].map((n, i) => [names.indexOf(n), { type: 1, B: 13, D: 64 + i * 4, size: 4 }]),
  );
  assert.equal(vars.size, 3);
  assert.ok(!vars.has(-1));
  const scope = { vars };
  let runs = 0;
  for (const [rhs, expected] of [
    ['J+K*3', 38],
    ['(J+K)*3', 84],
    ['J-K-2', 16],
    ['-K+J', 18],
    ['J<<2!K', 93],
    ['J&15', 7],
    ['J//K', 4],
    ['(-J)//K', -4],
    ['J>>2', 5],
    ['J!!K', 18],
    ['((J+K)*2+1)//3', 19],
    ['4095', 4095],
  ]) {
    const { record } = parse('I=' + rhs);
    assert.ok(record, rhs);
    const result = engine.run(record, scope);
    assert.equal(result.status, 'ASSIGNED', rhs);
    const cpu = new Machine({ bytes: result.bytes, codeEnd: result.bytes.length }, 65536);
    const data = new DataView(cpu.memory.buffer);
    cpu.regs[13] = 8192;
    data.setInt32(8260, 23);
    data.setInt32(8264, 5);
    while (!cpu.done && cpu.steps < 200) cpu.step();
    assert.ok(cpu.done, rhs);
    assert.equal(data.getInt32(8256), expected, rhs);
    assert.equal(data.getInt32(8260), 23);
    assert.equal(data.getInt32(8264), 5);
    runs++;
  }
  for (const line of ['I=4096', 'I=J+K %IF J=0', 'I=J/K', 'I=J(K)']) {
    const { record } = parse(line);
    assert.ok(record, line);
    const result = engine.run(record, scope);
    assert.notEqual(result.status, 'ASSIGNED', line);
    assert.equal(result.bytes, undefined);
  }
  return runs;
}
