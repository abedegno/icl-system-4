import { bank, atom, match } from './imp-calls.mjs';
import assert from 'node:assert/strict';

// CCOND 5907-6033, specialised for integer comparisons. Store the fields
// of CLIST as parallel arrays. Offsets take the place of synthetic labels.
export function conditions(runtime, lines) {
  const { slot, put, m } = runtime;
  const line = (n) => lines[n - 1].split(/;\s*!/)[0].trim();
  const masks = lines
    .slice(5930, 5933)
    .join('')
    .split('=')[1]
    .replace(';', '')
    .split(',')
    .map(Number);
  assert.equal(masks.length, 21);
  Object.assign(slot('STORES'), { B: 0, D: 3306, size: 1 });
  m.set([80, 64, 66], 3306);
  m.set(masks, slot('MASKS').D + 1);
  for (const [i, n] of ['TF', 'LVL', 'BCPOS', 'TARGETS', 'JOIN'].entries()) {
    put(n, 1660000 + i * 256);
    slot(n).indirect = true;
  }
  return bank(
    [
      'IU=REC(2)',
      line(5944),
      'JOIN(L)=0;->RIGHT %IF SIZE#0;Q=4',
      'SIMPLE:->MISS %IF CPTR>28 %OR L>=30 %OR Q>=LEN',
      '->TEST %IF REC(Q)=1',
      '->MISS %IF REC(Q)#2',
      'L=L+1;JOIN(L)=0;Q=Q+1;->SIMPLE',
      'TEST:TARGETS(CPTR)=CURRENT+SIZE;Q=Q+1',
      '->MAP %IF REC(Q+1)=16',
      "ATOM;INTEGER(BUFFER+SIZE)=LOADWORD!X'00100000';SIZE=SIZE+4;->RIGHT",
      'MAP:->MISS %IF REC(Q+4)#COMID %OR ' +
        match('Q', [
          1,
          16,
          4,
          1,
          null,
          1,
          1,
          7,
          4,
          2,
          1,
          0,
          null,
          2,
          2,
          2,
          2,
          1,
          9,
          2,
          1,
          0,
          null,
          2,
          2,
        ]),
      'LOC=REC(Q+12);NUMVAL=REC(Q+22);->MISS %IF LOC<0 %OR LOC>255 %OR NUMVAL<0 %OR NUMVAL>4095',
      "INTEGER(BUFFER+SIZE)=X'5810DC00'!LOC<<2;INTEGER(BUFFER+SIZE+4)=X'41200000'!NUMVAL",
      "SHORTINTEGER(BUFFER+SIZE+8)=X'1412';SIZE=SIZE+10;Q=Q+25",
      'RIGHT:CMP=REC(Q);Q=Q+1;->MISS %IF CMP<1 %OR CMP>6',
      '->IMM %IF REC(Q+1)=7',
      "ATOM;INTEGER(BUFFER+SIZE)=LOADWORD!X'00200000';SIZE=SIZE+4;->COMPARE",
      'IMM:->MISS %IF ' + match('Q', [1, 7, 4, 2, 1, null, null, 2, 2]),
      'NUMVAL=INTEGER(RAW+(Q+5)*2);Q=Q+9;->MISS %IF NUMVAL<0 %OR NUMVAL>>12>4095',
      '%IF NUMVAL>4095 %THEN %START',
      "INTEGER(BUFFER+SIZE)=X'41200000'!NUMVAL>>12;INTEGER(BUFFER+SIZE+4)=X'8920000C'",
      "INTEGER(BUFFER+SIZE+8)=X'41202000'!NUMVAL&4095;SIZE=SIZE+12",
      '%FINISH %ELSE %START',
      "INTEGER(BUFFER+SIZE)=X'41200000'!NUMVAL;SIZE=SIZE+4",
      '%FINISH',
      'COMPARE:->MISS %IF REC(Q)#2;Q=Q+1',
      "SHORTINTEGER(BUFFER+SIZE)=X'1912';BCPOS(CPTR)=SIZE+2;SIZE=SIZE+6",
      'MASK=MASKS(CMP)',
      'REST:ALT=REC(Q);Q=Q+1',
      '%IF JOIN(L)=0 %THEN %START',
      '->ENDLEVEL %IF ALT=3;JOIN(L)=ALT',
      '%FINISH %ELSE %START',
      '->ENDLEVEL %IF ALT=2;->MISS %IF ALT#1;ALT=JOIN(L)',
      '%FINISH',
      '->MISS %IF ALT<1 %OR ALT>2',
      line(6026).replace('C1_LVL', 'LVL(CPTR)').replace('C1_TF', 'TF(CPTR)'),
      '->PLANT',
      'ENDLEVEL:L=L-1;->REST %IF L>=3',
      'LVL(CPTR)=2;TF(CPTR)=IU',
      'PLANT:MASK=15-MASK %IF TF(CPTR)=1',
      "INTEGER(BUFFER+BCPOS(CPTR))=X'4700A000'!MASK<<20",
      '->TERMINALS %IF L=2',
      line(6027),
      '->SIMPLE',
      'TERMINALS:->MISS %IF Q#REC(3)+3',
      line(5951),
      'LVL(CMAX)=1;TF(CMAX)=3-IU;TARGETS(CMAX)=CURRENT+SIZE',
      '->BLOCK %IF REC(Q)=2 %AND LEN=Q+1',
      '->MISS %IF ' + match('Q', [3, null, 1, 4, null, 2, 2, 1, 2]),
      'DEST=TAGS(REC(Q+4));->MISS %IF DEST=0 %OR DEST>>16>2;Q=Q+9;ATOM',
      '->MISS %UNLESS Q+2=LEN %AND REC(Q)=2 %AND REC(Q+1)=3',
      "INTEGER(BUFFER+SIZE)=LOADWORD!X'00100000'",
      "INTEGER(BUFFER+SIZE+4)=STORES(DEST>>16)<<24!X'100000'!DEST&X'FFFF'",
      'SIZE=SIZE+8;TARGETS(CMAX+1)=CURRENT+SIZE;->PATCH',
      'BLOCK:LOOK=AUDIT;NEXTROW=META+12',
      'SEEK:->MISS %IF LOOK>=LIMIT',
      'FORM=SHORTINTEGER(LOOK+4);->MISS %IF FORM=8 %OR FORM=9',
      '->CLOSE %IF FORM=14',
      '->MISS %IF FORM=5 %AND SHORTINTEGER(LOOK)=SHORTINTEGER(LOOK+8)+4',
      'LOOK=LOOK+2+SHORTINTEGER(LOOK)*2;NEXTROW=NEXTROW+12;->SEEK',
      'CLOSE:->MISS %UNLESS SHORTINTEGER(LOOK)=3 %AND SHORTINTEGER(LOOK+6)=3',
      'TARGETS(CMAX+1)=INTEGER(NEXTROW+4);INTEGER(FLAGS+NEXTROW)=1',
      // Source lines 5966-5974. The inner EXIT becomes a local jump.
      'PATCH:' + line(5966),
      line(5968).replace('C1_LVL', 'LVL(CPTR)'),
      line(5969),
      line(5971)
        .replace('%EXIT', '->FOUND')
        .replace('C1_TF', 'TF(CPTR)')
        .replace('C2_TF', 'TF(II)')
        .replace('C2_LVL', 'LVL(II)'),
      line(5972).replaceAll('C2_LVL', 'LVL(II)'),
      line(5973),
      // II designates the connector. Continue at the clause after it.
      '->BAD',
      'FOUND:DEST=TARGETS(II+1);->FAR %IF DEST>4095',
      'PATCHAT=BUFFER+BCPOS(CPTR);INTEGER(PATCHAT)=INTEGER(PATCHAT)!DEST',
      '%REPEAT',
      'STATUS=19;%RETURN',
      "FAR:SHORTINTEGER(BUFFER)=X'8000';STATUS=20;GAPS=GAPS+1;FIRSTGAP=LINE %IF GAPS=1;%RETURN",
      ...atom,
      'MISS:SIZE=0;STATUS=1;%RETURN',
    ],
    runtime,
    'CCOND',
  );
}
