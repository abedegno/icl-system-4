// MINPERM's P20 is a stub. Assemble the surviving IBM PERM 9/7
// registration routine with the original branch targets relative to R12.
import { assemble } from './docs/usercode.js';
import { bank } from './imp-calls.mjs';
import assert from 'node:assert/strict';

export function faultService(text, ops, start = 80) {
  const rows = text
    .split('\n')
    .slice(641, 676)
    .filter((r) => !r.startsWith('*'))
    .map((r) =>
      r
        .slice(0, 34)
        .trimEnd()
        .replace(/\bRA\b/g, '15')
        .replace(/\bGLA\b/g, '13')
        .replace('BZ    FTRAP4', 'BC    8,FTRAP4')
        .replace(/,(FTRAP\d)$/, ',$1(12)'),
    );
  const image = assemble([' ORG ' + start, ...rows].join('\n'), ops);
  assert.equal(image.symbols.get('FTRAP1'), start);
  assert.ok(image.bytes.length - start < 176);
  return Buffer.from(image.bytes.slice(start === 80 ? 0 : start)).toString('base64');
}

export function faultBank(runtime) {
  runtime.put('TRAPS', 1720000);
  return bank(
    [
      '->REGISTER %IF REC(1)=13',
      // A named label resolves a pending handler vector to an absolute PC.
      '->MISS %UNLESS LEN=11 %AND REC(2)=8 %AND REC(3)=1 %AND REC(10)=1',
      'KEY=REC(5)+PAGE*4',
      '%CYCLE FN=1,1,32',
      'INTEGER(VECTORS+256+FN*4)=OBJECT %IF INTEGER(TRAPS+FN*4)=KEY %AND TAGS=TRAPSCOPE',
      '%REPEAT',
      '->MISS',
      // CSS 2087-2099. Each comma list shares a single label. P20 saves
      // R15 pointing at the eight-byte slot, then returns past that slot.
      'REGISTER:TRAPSCOPE=TAGS;P=3',
      'GROUP:Q=P+1',
      '%WHILE REC(Q)#2 %CYCLE',
      'Q=Q+2;->BAD %IF Q>=LEN',
      '%REPEAT',
      'KEY=REC(Q+2)+(REC(Q+1)-1)<<14',
      'ITEM:FN=REC(P);->BAD %IF FN<1 %OR FN>32 %OR FN=29 %OR FN=12 %OR FN=13',
      'INTEGER(TRAPS+FN*4)=KEY',
      "INTEGER(BUFFER+SIZE)=X'41100000'!FN",
      "INTEGER(BUFFER+SIZE+4)=X'45F0C050'",
      "INTEGER(BUFFER+SIZE+8)=X'5820C100'!FN<<2",
      "INTEGER(BUFFER+SIZE+12)=X'07F20700'",
      'SIZE=SIZE+16;P=P+2;->ITEM %IF P<Q',
      'P=Q+3;P=P+2 %AND ->GROUP %IF REC(P)=1',
      '->BAD %UNLESS P+1=LEN %AND REC(P)=2;STATUS=25;%RETURN',
      'MISS:STATUS=1;%RETURN',
    ],
    runtime,
    'FAULT',
  );
}
