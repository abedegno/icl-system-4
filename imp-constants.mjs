// Compile the integer paths of CONST with a contiguous memory sink in
// place of CONSTLIST's EMAS LPUT service. Only the forms used by 9/18 are
// supported. The host can inspect the resulting array after FETCH AR returns.
import assert from 'node:assert/strict';
import { compileSubset, encode } from './imp-subset.mjs';

export function installConstants({ m, lines, sym, slot, emitCode, refill }) {
  const mem = new DataView(m.buffer);
  const local = new Map();
  const address = (n) => {
    if (!local.has(n)) local.set(n, 2320 + local.size * 4);
    return local.get(n);
  };
  const globals = new Set(['Q', 'R', 'A', 'S', 'I', 'J', 'HIT', 'CTYPE', 'LENGTH', 'CVALUE']);
  const field = (n) => (globals.has(n) ? slot(n) : { B: 0, D: address(n), size: 4 });
  const get = (n) => mem.getInt32(address(n));
  const put = (n, x) => mem.setInt32(address(n), x);
  const from = (first, last) =>
    lines.slice(first - 1, last).map((s) =>
      s
        .split(/;\s*!/)[0]
        .replace(/M'([0-9A-Z])'/g, "'$1'")
        .replaceAll('%RETURN', '->RET'),
    );
  const images = {};
  function build(name, base, rows) {
    put(name + 'PTR', base);
    const d = address(name + 'PTR');
    m.set([...encode([0x58, 8, 0, 0, d]), 7, 248], sym(name));
    const { requests, pc } = compileSubset(rows, {
      slot: field,
      base: 8,
      external: { LIMIT: sym('LIMIT') },
      call(proc, emit) {
        if (proc === 'REFILL') {
          emit(0x45, 14, 0, 12, refill);
        } else if (proc === 'SCAN') {
          emit(0x45, 10, 0, 0, sym('CONST'));
          emit(0x58, 8, 0, 0, address('CONSTLISTPTR'));
        } else if (proc === 'SAVE') emit(0x50, 10, 0, 0, address('LINK'));
        else if (proc === 'RESTORE') emit(0x58, 10, 0, 0, address('LINK'));
        else if (proc === 'COUNT') emit(0x58, 8, 0, 0, address('NCONST'));
        else assert.fail(proc);
      },
    });
    assert.ok(pc < 4094, name + ' ' + pc);
    const bytes = emitCode([...requests, [7, 15, 10]]);
    m.set(bytes, base);
    images[name] = { base, size: bytes.length, hex: bytes.toString('hex') };
  }
  build('CONST', 410000, [
    'OLDQ=Q;OLDR=R',
    'HIT=0',
    'I=BYTEINTEGER(Q)',
    ...from(8398, 8398),
    'CTYPE=1',
    '->STR %IF I=39 %OR I=34',
    ...from(8405, 8408),
    "->RHEX %IF I='R'",
    ...from(8410, 8411),
    // TEXTTEXT over the already joined input, with an explicit end check.
    'STR:DELIM=I;Q=Q+1;LEN=0;DEST=ADDR(A(R+2))',
    '%CYCLE',
    ...(refill ? ['REFILL(DELIM) %IF Q=LENGTH'] : []),
    '->RET %IF Q>=LENGTH',
    'I=BYTEINTEGER(Q);Q=Q+1',
    '%IF I=DELIM %THEN %START',
    '%EXIT %IF BYTEINTEGER(Q)#DELIM',
    'Q=Q+1',
    '%FINISH',
    '->LIMIT %IF LEN>=255',
    'BYTEINTEGER(DEST+LEN)=I;LEN=LEN+1',
    '%REPEAT',
    '->STRING %IF LEN>1 %OR DELIM=34',
    'S=0;S=BYTEINTEGER(DEST) %IF LEN=1',
    'HIT=1;->RET',
    'STRING:A(R)=5;A(R+1)=LEN;R=R+1;R=R+((LEN+1)>>1);CTYPE=5;HIT=1;->RET',
    ...from(8426, 8474),
    "->RET %IF S>X'CCCCCCC'",
    "->RET %IF S=X'CCCCCCC' %AND I>55",
    ...from(8476, 8478),
    // The only decimal fraction in the compiler source has a zero fraction.
    '->RET %IF I=64',
    '->INT %UNLESS I=46',
    'Q=Q+1',
    '%WHILE BYTEINTEGER(Q)=48 %CYCLE',
    'Q=Q+1',
    '%REPEAT',
    '->RET %IF BYTEINTEGER(Q)>=49 %AND BYTEINTEGER(Q)<=57',
    '->RET %IF BYTEINTEGER(Q)=64',
    'INT:',
    ...from(8480, 8480),
    'RET:Q=OLDQ %IF HIT=0;R=OLDR %IF HIT=0',
  ]);
  build('CONSTLIST', 416000, [
    'SAVE',
    'NCONST=0;RP=R;BEGINPOOL=POOL;WIDTH=4',
    'WIDTH=1 %IF A(4)=3',
    'WIDTH=2 %IF A(4)=4',
    'WIDTH=A(6)+1 %IF A(4)=6',
    '->ENDLIST %IF BYTEINTEGER(Q)=10 %OR BYTEINTEGER(Q)=59',
    'ITEM:CHAR=BYTEINTEGER(Q);SIGN=1',
    'SIGN=0-1 %IF CHAR=45',
    'Q=Q+1 %IF CHAR=43 %OR CHAR=45',
    'R=RP+5',
    'SCAN',
    '->LIMIT %UNLESS HIT=1',
    'RF=1;VALUE=S*SIGN;STRLEN=0',
    '%IF CTYPE=5 %THEN %START',
    '->LIMIT %UNLESS A(4)=6',
    'STRLEN=A(RP+6);SOURCE=ADDR(A(RP+7));->LIMIT %IF STRLEN>=WIDTH',
    '%FINISH',
    '->LIMIT %IF CTYPE=2',
    '->LIMIT %IF CTYPE=1 %AND A(4)=6',
    '->LIMIT %IF WIDTH=1 %AND (VALUE<0 %OR VALUE>255)',
    "->LIMIT %IF WIDTH=2 %AND (VALUE>X'FFFF' %OR VALUE<0-X'FFFF')",
    '->SEND %UNLESS BYTEINTEGER(Q)=40',
    'Q=Q+1;SCAN',
    '->LIMIT %UNLESS HIT=1 %AND CTYPE=1 %AND S>0 %AND BYTEINTEGER(Q)=41',
    'Q=Q+1;RF=S',
    'SEND:->LIMIT %IF RF>MAXCOUNT-NCONST',
    '%CYCLE',
    '->LIMIT %IF POOL+WIDTH>POOLEND',
    '->STRCOPY %IF A(4)=6',
    '->HALF %IF WIDTH=2',
    '->BYTE %IF WIDTH=1',
    'INTEGER(POOL)=VALUE;->NEXT',
    'HALF:SHORTINTEGER(POOL)=VALUE;->NEXT',
    'BYTE:BYTEINTEGER(POOL)=VALUE;->NEXT',
    'STRCOPY:BYTEINTEGER(POOL)=STRLEN;POS=0',
    '%WHILE POS<STRLEN %CYCLE',
    'BYTEINTEGER(POOL+POS+1)=BYTEINTEGER(SOURCE+POS);POS=POS+1',
    '%REPEAT',
    'NEXT:POOL=POOL+WIDTH;NCONST=NCONST+1;RF=RF-1',
    '%EXIT %IF RF=0',
    '%REPEAT',
    'R=RP',
    '->ENDLIST %UNLESS BYTEINTEGER(Q)=44',
    'Q=Q+1',
    ...(refill ? ['REFILL(0) %IF Q=LENGTH'] : []),
    'Q=Q+1 %IF BYTEINTEGER(Q)=10',
    '->ITEM',
    'ENDLIST:INTEGER(ADDR(A(RP)))=NCONST;INTEGER(ADDR(A(RP+2)))=BEGINPOOL',
    "POOL=(POOL+7)&X'FFFFFFF8';R=RP+4;READY=1;RESTORE;COUNT",
  ]);
  put('POOL', 180000);
  put('POOLEND', 290000);
  put('MAXCOUNT', 8192);
  assert.ok(Math.max(...local.values()) < 3900);
  // A new pool starts on every full compilation, including padding.
  m.fill(0, get('POOL'), get('POOLEND'));
  return {
    images,
    local,
    collect() {
      if (!get('READY')) return;
      put('READY', 0);
      const at = get('BEGINPOOL'),
        count = get('NCONST'),
        size = count * get('WIDTH');
      return { at, count, data: Buffer.from(m.slice(at, at + size)) };
    },
  };
}
