import assert from 'node:assert/strict';
import { assemble } from './docs/usercode.js';
import { atom, bank, match } from './imp-calls.mjs';

// Change to MINPERM's low-memory bases, preserving the compiler environment.
// BETA+4 is the common handoff to IOCP. Keep that handoff on the CPU,
// appending the length-prefixed string to a bounded listing buffer.
export function listingService({ bytes: binary, symbols }, preserveTemps = false) {
  const s = Object.fromEntries(symbols);
  const low = new Uint8Array(3500);
  assert.ok(binary.length <= 3000);
  low.set(binary);
  // Optimised user programs can keep variables live in R4–R10 across WRITE.
  const save = preserveTemps ? '4,13,3272' : '11,13,3300';
  const code = assemble(
    [
      ...[s.P14, s.P4, s.P30].map(
        (entry, i) => ` ORG ${3000 + 32 * i}
 STM ${save}
 LA 11,${s.WKSTART}
 LA 12,${s.BASE}
 LA 13,${s.USERGLA}
 BC 15,${entry}`,
      ),
      ` ORG 3100
 SR 2,2
 IC 2,0(1)
 LTR 2,2
 BC 8,DONE
 L 3,3400
 LR 4,3
 AR 4,2
 C 4,3404
 BC 2,OVER
LOOP IC 5,1(1)
 STC 5,0(3)
 LA 1,1(1)
 LA 3,1(3)
 BCT 2,LOOP
 ST 4,3400
DONE LM ${save}
 BCR 15,15
OVER IDL 0(0),0`,
    ].join('\n'),
  );
  assert.ok(code.bytes.length < 3300);
  low.set(code.bytes.slice(3000), 3000);
  const v = new DataView(low.buffer);
  v.setUint32(s.BETA + 4, 0x47f00000 + 3100);
  v.setUint32(3400, 3500);
  v.setUint32(3404, 4096);
  return Buffer.from(low).toString('base64');
}

export function listingCalls(runtime) {
  return bank(
    [
      '->CONDITIONAL %IF REC(1)=5',
      '->MISS %IF REC(2)#LEN-3 %OR REC(LEN-1)#4',
      'POS=4;->TEXT %IF REC(3)=3',
      '->MISS %IF REC(3)#1 %OR REC(4)#LEN-7 %OR REC(6)#1',
      'TEXTADDR=LETTPTR+SHORTINTEGER(WORDPTR+REC(5)*2)',
      "->WRITE %IF INTEGER(TEXTADDR)=X'05575249' %AND INTEGER(TEXTADDR+2)=X'52495445'",
      "->LINES %IF INTEGER(TEXTADDR)=X'084E4557' %AND INTEGER(TEXTADDR+4)=X'4C494E45' %AND BYTEINTEGER(TEXTADDR+8)=83",
      "->MISS %IF INTEGER(TEXTADDR)#X'06535041' %OR INTEGER(TEXTADDR+3)#X'41434553'",
      'NUMVAL=32;->REPEATCHAR',
      'LINES:NUMVAL=10',
      'REPEATCHAR:->MISS %IF LEN#21 %OR ' + match(7, [1, 7, 4, 2, 1, 0, null, 2, 2, 2, 2, 2, 2, 4]),
      '->MISS %IF REC(13)<1 %OR REC(13)>127',
      "INTEGER(BUFFER)=X'41100000'!NUMVAL;INTEGER(BUFFER+4)=X'41200000'!REC(13);INTEGER(BUFFER+8)=X'45F00BB8';SIZE=12;->OK",
      'WRITE:Q=7;ATOM;->MISS %IF Q+15#LEN %OR ' +
        match('Q', [1, 1, 7, 4, 2, 1, 0, null, 2, 2, 2, 2, 2, 2, 4]),
      '->MISS %IF REC(Q+7)<0 %OR REC(Q+7)>127',
      "INTEGER(BUFFER)=LOADWORD!X'100000';INTEGER(BUFFER+4)=X'41200000'!REC(Q+7);INTEGER(BUFFER+8)=X'45F00BD8';SIZE=12;->OK",
      // IF byte # 0 THEN PRINTTEXT. The branch skips the inline string too.
      'CONDITIONAL:->MISS %IF LEN<32 %OR REC(LEN-1)#3 %OR ' +
        match(2, [
          1,
          22,
          1,
          1,
          6,
          4,
          1,
          null,
          2,
          2,
          2,
          4,
          1,
          7,
          4,
          2,
          1,
          0,
          0,
          2,
          2,
          2,
          3,
          3,
          null,
          3,
        ]),
      'LOC=TAGS(REC(9));->MISS %IF LOC>>16#2',
      "INTEGER(BUFFER)=X'95000000'!LOC&X'FFFF';SIZE=8;POS=28",
      'TEXT:COUNTIDS=REC(POS);->MISS %IF COUNTIDS<1 %OR COUNTIDS>255 %OR REC(LEN-2)#2',
      '->MISS %IF POS+3+((COUNTIDS+1)>>1)#LEN',
      "INTEGER(BUFFER+SIZE)=X'45F00BF8';BYTEINTEGER(BUFFER+SIZE+4)=COUNTIDS",
      '%CYCLE J=1,1,COUNTIDS',
      'BYTEINTEGER(BUFFER+SIZE+4+J)=BYTEINTEGER(RAW+POS*2+1+J)',
      '%REPEAT',
      'SIZE=SIZE+((COUNTIDS+6)>>1<<1);BYTEINTEGER(BUFFER+SIZE-1)=0 %IF COUNTIDS&1=0',
      '->OK %IF POS=4;->MISS %IF CURRENT+SIZE>4095',
      "INTEGER(BUFFER+4)=X'4780A000'!(CURRENT+SIZE)",
      'OK:STATUS=30;%RETURN',
      ...atom,
      'MISS:SIZE=0;STATUS=1;%RETURN',
    ],
    runtime,
    'listing',
  );
}
