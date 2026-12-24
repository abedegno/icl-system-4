// Additional CSS forms for the unassisted sizing and emission passes.
// R10 addresses a code section. Small programs share a single section,
// with R7 as the return link for local routines.
import assert from 'node:assert/strict';
import { compileSubset } from './imp-subset.mjs';
export function nativeControl({ m, slot, put }) {
  Object.assign(slot('REC'), { ...slot('RAW'), size: 2, indirect: true });
  Object.assign(slot('MASKS'), { D: 3310, size: 1, B: 0 });
  m.set([0, 8, 10, 2, 7, 12, 4], 3310);
  put('LOOPS', 1600000);
  put('PROCS', 1700000);
  put('FLAGS', 650000);
  function match(from, values) {
    const tests = [];
    for (let i = 0; i < values.length; i++) {
      if (values[i] === null) continue;
      if (values[i + 1] != null) {
        const offset = 2 * (from + i),
          word = values[i] * 65536 + values[i + 1];
        tests.push('INTEGER(RAW+' + offset + ")#X'" + word.toString(16).toUpperCase() + "'");
        i++;
      } else tests.push('REC(' + (from + i) + ')#' + values[i]);
    }
    return tests.join(' %OR ');
  }
  const immediate = (index) => 'REC(' + index + ')<0 %OR REC(' + index + ')>4095';
  const rows = [
    'ALT=REC(1);SIZE=0',
    '->UI %IF ALT=1',
    '->LOOP %IF ALT=2 %OR ALT=6',
    '->REPEAT %IF ALT=3',
    '->EMPTY %IF ALT=14 %AND INTEGER(FLAGS+META)=1',
    '->SUB %IF ALT=9',
    '->END %IF ALT=8',
    'INTEGER(VECTORS+1012)=OBJECT %IF ALT=4 %AND FLAT=0 %AND TAGS=ROOTSCOPE %AND REC(2)=MAINLABEL',
    '->EMPTY %IF ALT=4 %OR ALT=7 %OR ALT=12 %OR ALT=17',
    // These directives and specifications reserve no instruction bytes.
    // Their full EMAS semantics are outside this experimental linker.
    '->EMPTY %IF FLAT=0 %AND (ALT=20 %OR ALT=23 %OR ALT=27 %OR ALT=21 %OR ALT=22)',
    '->GAP',
    'UI:->EMPTY %IF LEN=11 %AND REC(2)=8 %AND REC(3)=1 %AND REC(10)=1',
    '->GAP %UNLESS REC(2)=4 %AND REC(3)=2 %AND REC(4)=1',
    'KEY=REC(5);LABPOS=PAGE*4;LABEND=INTEGER(TAGS+STRIDE-4)',
    'SEARCH:->GAP %IF LABPOS>=LABEND',
    '->TARGET %IF INTEGER(TAGS+LABPOS)=KEY',
    'LABPOS=LABPOS+8;->SEARCH',
    'TARGET:DEST=INTEGER(TAGS+LABPOS+4);MASK=15',
    '%IF LEN=7 %AND REC(6)=4 %AND FLAT=0 %AND TAGS=ROOTSCOPE %AND KEY=MAINLABEL %THEN %START',
    "INTEGER(BUFFER)=X'58A0C3F4';SHORTINTEGER(BUFFER+4)=X'07FA';SIZE=6;STATUS=37;%RETURN",
    '%FINISH',
    '->BRANCH %IF LEN=7 %AND REC(6)=4',
    '->VARCOMPARE %IF LEN=28 %AND REC(6)=2',
    '->GAP %IF LEN#29 %OR REC(6)#2 %OR REC(7)<1 %OR REC(7)>2',
    '->COMPARE',
    'VARCOMPARE:->GAP %IF ' +
      match(7, [null, 1, 1, 6, 4, 1, null, 2, 2, 2, null, 1, 6, 4, 1, null, 2, 2, 2, 2, 3]),
    'LEFT=TAGS(REC(13));RIGHT=TAGS(REC(22))',
    '->GAP %IF LEFT=0 %OR RIGHT=0 %OR (LEFT!RIGHT)>>16#0 %OR REC(17)<1 %OR REC(17)>6',
    'MASK=MASKS(REC(17));MASK=15-MASK %IF REC(7)=2',
    "INTEGER(BUFFER)=X'58100000'!LEFT;INTEGER(BUFFER+4)=X'58200000'!RIGHT",
    "SHORTINTEGER(BUFFER+8)=X'1912';SIZE=10;->BRANCH",
    'COMPARE:->GAP %IF ' +
      match(8, [1, 1, 6, 4, 1, null, 2, 2, 2, null, 1, 7, 4, 2, 1, 0, null, 2, 2, 2, 3]),
    '->GAP %IF REC(17)<1 %OR REC(17)>6 %OR ' + immediate(24),
    'LEFT=TAGS(REC(13));->GAP %IF LEFT=0 %OR LEFT>>16#0',
    'MASK=MASKS(REC(17));MASK=15-MASK %IF REC(7)=2',
    "INTEGER(BUFFER)=X'58100000'!LEFT;INTEGER(BUFFER+4)=X'41200000'!REC(24)",
    "SHORTINTEGER(BUFFER+8)=X'1912';SIZE=10",
    "BRANCH:->FAR %IF DEST>4095;INTEGER(BUFFER+SIZE)=X'4700A000'!MASK<<20!DEST",
    'SIZE=SIZE+4;STATUS=11;%RETURN',
    "FAR:SHORTINTEGER(BUFFER+SIZE)=X'8000';SIZE=SIZE+2;->GAP",
    'LOOP:LEVELPTR=LOOPS+NEST*12;NEST=NEST+1;INTEGER(LEVELPTR)=0;INTEGER(LEVELPTR+8)=0',
    '->GAP %IF ALT#2 %OR LEN#33 %OR ' +
      match(2, [
        1,
        null,
        2,
        2,
        1,
        7,
        4,
        2,
        1,
        0,
        null,
        2,
        2,
        1,
        7,
        4,
        2,
        1,
        0,
        1,
        2,
        2,
        1,
        7,
        4,
        2,
        1,
        0,
        null,
        2,
        2,
      ]),
    '->GAP %IF ' + immediate(12) + ' %OR ' + immediate(30),
    'DEST=TAGS(REC(3));->GAP %IF DEST=0 %OR DEST>>16#0 %OR REC(12)>REC(30)',
    'INTEGER(LEVELPTR)=DEST;INTEGER(LEVELPTR+4)=CURRENT+4;INTEGER(LEVELPTR+8)=REC(30)',
    "INTEGER(BUFFER)=X'41100000'!REC(12);INTEGER(BUFFER+4)=X'50100000'!DEST",
    'SIZE=8;STATUS=12;%RETURN',
    'REPEAT:->GAP %IF NEST=0',
    'NEST=NEST-1;LEVELPTR=LOOPS+NEST*12;DEST=INTEGER(LEVELPTR);->GAP %IF DEST=0',
    "INTEGER(BUFFER)=X'58100000'!DEST;INTEGER(BUFFER+4)=X'41200001'",
    "SHORTINTEGER(BUFFER+8)=X'1A12';INTEGER(BUFFER+10)=X'41200000'!INTEGER(LEVELPTR+8)",
    "SHORTINTEGER(BUFFER+14)=X'1912';INTEGER(BUFFER+16)=X'47C0A000'!INTEGER(LEVELPTR+4)",
    'SIZE=20;STATUS=13;%RETURN',
    'SUB:->EMPTY %IF FLAT=0',
    '->GAP',
    'END:->EMPTY %IF REC(2)=1 %OR (FLAT=0 %AND INTEGER(TAGS+STRIDE-8)=1)',
    '->GAP %IF SUBPTR=0 %OR REC(2)#5',
    "INTEGER(SUBPTR+4)=CURRENT+2;SUBPTR=0;SHORTINTEGER(BUFFER)=X'07F7';SIZE=2;STATUS=15;%RETURN",
    'EMPTY:STATUS=0;%RETURN',
    "GAP:SHORTINTEGER(BUFFER)=X'8000';SIZE=SIZE+2;STATUS=1;GAPS=GAPS+1;FIRSTGAP=LINE %IF GAPS=1;%RETURN",
  ];
  const compact = rows.map((row) =>
    row.replace(/X'([0-9A-F]+)'/g, (_, hex) => {
      put('HEX' + hex, parseInt(hex, 16));
      return 'HEX' + hex;
    }),
  );
  const plan = compileSubset(compact, { slot, base: 12, external: { BAD: 4092 } });
  assert.ok(plan.pc < 4096, 'control size ' + plan.pc);
  return plan.requests;
}
