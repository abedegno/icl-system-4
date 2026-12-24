// Cross-compile a separate R12 bank for each extension. R7 is the bank
// link and R6 is available for one level of local subroutine calls.
import assert from 'node:assert/strict';
import { compileSubset } from './imp-subset.mjs';

export function bank(rows, { slot, put }, name) {
  const calls = [];
  const compact = rows.map((row) =>
    row.replace(/X'([0-9A-F]+)'/g, (_, hex) => {
      put('HEX' + hex, parseInt(hex, 16));
      return 'HEX' + hex;
    }),
  );
  const plan = compileSubset(compact, {
    slot,
    base: 12,
    external: { BAD: 4092 },
    call(n, emit) {
      if (n === 'BACK') return emit(7, 15, 6);
      calls.push([emit(0x45, 6, 0, 12, 0), n]);
    },
  });
  for (const [op, n] of calls) {
    assert.ok(plan.labels.has(n), n);
    op[4] = plan.labels.get(n);
  }
  assert.ok(plan.pc < 4096, name + ' bank size ' + plan.pc);
  return plan.requests;
}

// Match consecutive halfwords in one instruction where possible.
export function match(from, values) {
  const tests = [];
  for (let i = 0; i < values.length; i++) {
    if (values[i] === null) continue;
    const at = typeof from === 'number' ? String(from + i) : from + '+' + i;
    if (values[i + 1] != null) {
      const word = values[i] * 65536 + values[i + 1];
      const address = typeof from === 'number' ? String(2 * (from + i)) : from + '<<1+' + 2 * i;
      tests.push('INTEGER(RAW+' + address + ")#X'" + word.toString(16).toUpperCase() + "'");
      i++;
    } else tests.push('REC(' + at + ')#' + values[i]);
  }
  return tests.join(' %OR ');
}

// Decode a simple integer expression at Q and return its RX load word
// without the destination register. Reject compound or truncated operands.
export const atom = [
  'ATOM:->MISS %IF Q+8>LEN %OR REC(Q)#1 %OR REC(Q+2)#4',
  '->NUM %IF REC(Q+1)=7',
  '->MISS %IF ' + match('Q', [1, 6, 4, 1, null, 2, 2, 2]),
  'LOC=TAGS(REC(Q+4));->MISS %IF LOC=0 %OR LOC>>16>1',
  "LOADWORD=X'58000000'!LOC;LOADWORD=X'48000000'!LOC&X'FFFF' %IF LOC>>16=1;Q=Q+8;BACK",
  'NUM:->MISS %IF Q+9>LEN %OR ' + match('Q', [1, 7, 4, 2, 1, 0, null, 2, 2]),
  'NUMVAL=REC(Q+6);->MISS %IF NUMVAL<0 %OR NUMVAL>4095',
  "LOADWORD=X'41000000'!NUMVAL;Q=Q+9;BACK",
];

export function calls(runtime, lines) {
  const { put } = runtime;
  put('ARITIES', 1640000);
  put('COMID', -1);
  const line = (n) => lines[n - 1].split(/;\s*!/)[0].trim();
  return bank(
    [
      '->SPEC %IF REC(1)=9',
      '->MISS %UNLESS REC(1)=1 %AND REC(3)=1 %AND REC(LEN-1)=4 %AND REC(2)=LEN-3',
      '->WRITE %IF REC(5)=COMID %AND REC(4)=14',
      '->READ %IF REC(4)=4 %AND REC(8)=1',
      '->INVOKE',
      // Bind the system map by its spelling in the parser name pool.
      'SPEC:->HEADER %UNLESS LEN=16 %AND REC(2)=5',
      '->MISS %IF ' + match(3, [1, 2, 1, 2, 1, null, 1, 2, 1, 3, 1, null, 2]),
      'ID=REC(8);SPELL',
      "->MISS %IF INTEGER(TEXTADDR)#X'06434F4D' %OR INTEGER(TEXTADDR+3)#X'4D524547'",
      'COMID=ID;STATUS=0;%RETURN',
      'SPELL:TEXTADDR=LETTPTR+SHORTINTEGER(WORDPTR+ID*2);BACK',
      // COMREG starts 3072 bytes into the R13 region. R11 remains the stack.
      'READ:->MISS %IF ' + match(6, [2, 2, 1, 2, 1, null, 4, 1, null, 1]),
      'DEST=TAGS(REC(5));->MISS %IF DEST=0 %OR DEST>>16#0',
      'ID=REC(14);->DEREF %IF ID#COMID',
      '->MISS %IF LEN#30 %OR REC(11)#16 %OR ' + match(25, [2, 2, 2, 2, 4]),
      'Q=16;MAPINDEX',
      "INTEGER(BUFFER)=X'5810DC00'!MAPDISP;SIZE=4;->STORE",
      'DEREF:->MISS %IF LEN#29 %OR REC(11)#15 %OR ' + match(24, [2, 2, 2, 2, 4]),
      'SPELL',
      "->MISS %IF INTEGER(TEXTADDR)#X'07494E54' %OR INTEGER(TEXTADDR+4)#X'45474552'",
      'Q=16;ATOM',
      "INTEGER(BUFFER)=LOADWORD!X'00100000';INTEGER(BUFFER+4)=X'58101000';SIZE=8",
      "STORE:INTEGER(BUFFER+SIZE)=X'50100000'!DEST;SIZE=SIZE+4;STATUS=17;%RETURN",
      'WRITE:->MISS %IF REC(6)#1 %OR ' + match(16, [2, 2, 1, 2]),
      'Q=7;MAPINDEX;Q=20',
      '%IF LEN=30 %AND REC(21)=6 %AND TAGS(REC(24))>>16=2 %THEN %START',
      '->MISS %IF ' + match(20, [1, 6, 4, 1, null, 2, 2, 2, 2, 4]),
      "SHORTINTEGER(BUFFER)=X'1B11';INTEGER(BUFFER+2)=X'43100000'!TAGS(REC(24))&X'FFFF'",
      "INTEGER(BUFFER+6)=X'5010DC00'!MAPDISP;SIZE=10;STATUS=18;%RETURN",
      '%FINISH',
      'ATOM',
      '->MISS %IF Q+2#LEN %OR REC(Q)#2',
      "INTEGER(BUFFER)=LOADWORD!X'00100000';INTEGER(BUFFER+4)=X'5010DC00'!MAPDISP;SIZE=8;STATUS=18;%RETURN",
      'MAPINDEX:->MISS %IF ' + match('Q', [1, 7, 4, 2, 1, 0, null, 2, 2]),
      'MAPDISP=REC(Q+6)*4;->MISS %IF MAPDISP<0 %OR MAPDISP>=1024;BACK',
      // Specialise CRCALL's simple integer parameter path. A routine
      // starts with a jump over its body, then arguments occupy 64(8) up.
      'HEADER:->MISS %IF FLAT=0 %OR SUBPTR#0 %OR ' + match(2, [3, 4, 1, 2]),
      'NPARMS=0;->SETUP %IF LEN=8 %AND REC(7)=2',
      '->MISS %IF ' + match(7, [1, 2, 1, 3]),
      'NPARMS=REC(11);->MISS %IF NPARMS<1 %OR NPARMS>4 %OR LEN#NPARMS+13 %OR REC(LEN-1)#2',
      'SETUP:SUBPTR=PROCS+REC(6)*8;INTEGER(SUBPTR)=CURRENT+4;INTEGER(ARITIES+REC(6)*4)=NPARMS',
      "INTEGER(BUFFER)=X'47F0A000'!INTEGER(SUBPTR+4);SIZE=4;STATUS=14;%RETURN",
      'INVOKE:->MISS %IF FLAT=0 %OR REC(REC(4)+4)#2',
      'DEST=INTEGER(PROCS+REC(5)*8);->MISS %IF DEST=0',
      'KFORM=INTEGER(ARITIES+REC(5)*4)',
      line(7415),
      'Q=6;ARGNO=0',
      '%WHILE ARGNO<NPARMS %CYCLE',
      '->MISS %IF REC(Q)#1;Q=Q+1;ATOM;ARGNO=ARGNO+1',
      'INTEGER(BUFFER+SIZE)=LOADWORD!ARGNO<<20;SIZE=SIZE+4',
      '%REPEAT',
      '->MISS %IF Q+5#LEN %OR ' + match('Q', [2, 2, 2, 2, 4]),
      // Preserve the caller's link and frame around nested calls.
      '%IF SUBPTR#0 %THEN %START',
      "INTEGER(BUFFER+SIZE)=X'5070803C';INTEGER(BUFFER+SIZE+4)=X'41808FFC';SIZE=SIZE+8",
      '%FINISH',
      '%IF NPARMS#0 %THEN %START',
      "INTEGER(BUFFER+SIZE)=X'90108040'!NPARMS<<16;SIZE=SIZE+4",
      '%FINISH',
      "INTEGER(BUFFER+SIZE)=X'4570A000'!DEST;SIZE=SIZE+4",
      '%IF SUBPTR#0 %THEN %START',
      "INTEGER(BUFFER+SIZE)=X'41600FFC';SHORTINTEGER(BUFFER+SIZE+4)=X'1B86';INTEGER(BUFFER+SIZE+6)=X'5870803C';SIZE=SIZE+10",
      '%FINISH',
      'STATUS=16;%RETURN',
      ...atom,
      'MISS:SIZE=0;STATUS=1;%RETURN',
    ],
    runtime,
    'calls',
  );
}

export function relative(runtime) {
  return bank(
    [
      '->OPTIONS %IF REC(1)=5',
      '->MISS %UNLESS (LEN=35 %OR LEN=42) %AND REC(3)=1 %AND REC(4)=4 %AND REC(2)=LEN-3',
      // X = P + INTEGER(Q [+ constant]). Use the RX displacement for the offset.
      'RELATIVE:->MISS %IF ' +
        match(6, [2, 2, 1, 2, 1, 6, 4, 1, null, 2, 2, 1, 2, 1, null, 1, 1, 6, 4, 1, null, 2, 2]),
      'TEXTADDR=LETTPTR+SHORTINTEGER(WORDPTR+REC(20)*2)',
      "->MISS %IF INTEGER(TEXTADDR)#X'07494E54' %OR INTEGER(TEXTADDR+4)#X'45474552'",
      'DEST=TAGS(REC(5));LOC=TAGS(REC(14));DESC=TAGS(REC(26))',
      '->MISS %IF DEST=0 %OR LOC=0 %OR DESC=0 %OR (DEST!LOC!DESC)>>16#0',
      'Q=29;MAPDISP=0;->TAIL %IF LEN=35',
      '->MISS %IF ' + match(29, [1, 2, 2, 1, 0, null, 2]),
      'MAPDISP=REC(34);Q=36;->MISS %IF MAPDISP<0 %OR MAPDISP>4095',
      'TAIL:->MISS %IF ' + match('Q', [2, 2, 2, 2, 2, 4]),
      "INTEGER(BUFFER)=X'58100000'!LOC;INTEGER(BUFFER+4)=X'58200000'!DESC",
      "INTEGER(BUFFER+8)=X'5A102000'!MAPDISP;INTEGER(BUFFER+12)=X'50100000'!DEST;SIZE=16;STATUS=17;%RETURN",

      // First term of a condition, I & mask or I & (mask << shift).
      // Leave the comparison and its branch to CCOND.
      'OPTIONS:->MISS %IF LEN<32 %OR ' + match(4, [1, 1, 6, 4, 1, null, 2, 2, 1, 9]),
      'LOC=TAGS(REC(9));->MISS %IF LOC=0 %OR LOC>>16#0',
      '->SHIFTED %IF REC(14)=3',
      '->MISS %IF ' + match(14, [2, 1, 0, null, 2, 2]),
      'NUMVAL=REC(17);Q=20;K=0;->MASKED',
      'SHIFTED:->MISS %IF LEN<44 %OR ' +
        match(14, [3, 1, 7, 4, 2, 1, 0, null, 2, 1, 11, 2, 1, 0, null, 2, 2, 2]),
      'NUMVAL=REC(21);K=REC(28);Q=32;->MISS %IF K<0 %OR K>31',
      'MASKED:->MISS %IF NUMVAL<0 %OR NUMVAL>4095',
      "INTEGER(BUFFER)=X'58100000'!LOC;INTEGER(BUFFER+4)=X'41200000'!NUMVAL",
      "INTEGER(BUFFER+8)=X'89200000'!K;SHORTINTEGER(BUFFER+12)=X'1412';SIZE=14",
      'MISS:%RETURN',
    ],
    runtime,
    'relative',
  );
}
