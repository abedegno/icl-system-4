import { assemble } from './docs/usercode.js';
import { bank, match, atom } from './imp-calls.mjs';
import assert from 'node:assert/strict';

// MINPERM entry 13. Relocate the scratch descriptor and constants into
// R12+896..940, beyond the page constants at R12+256..511. Unsupported dimensions and runtime faults stop.
export function arrayService(text, ops) {
  const rows = text
    .split('\n')
    .filter((_, i) => (i >= 175 && i < 206) || (i >= 218 && i < 250))
    .map((r) =>
      r
        .slice(0, 34)
        .trimEnd()
        .replaceAll('WSP', '11')
        .replaceAll('GLA', '13')
        .replaceAll('RA', '15')
        .replace(/DV\+(\d+)/, (_, d) => Number(d) + 916 + '(12)')
        .replace('MINUS8', '936(12)')
        .replace('ONE', '932(12)')
        .replace('BNL   AD20', 'BC 11,AD20(12)')
        .replace('8,*+8', '8,LENGTH(12)')
        .replace('         LTR', 'LENGTH   LTR')
        .replace('2,AD3', '2,AD3(12)')
        .replace('ADSAVE', '900(12)')
        .replace("=H'12'", '896(12)')
        .replace(/,(ADFAIL|AD21|AD22)$/, ',$1(12)')
        .replace('B     AD7', 'BC 15,AD7(12)')
        .replace('B     RUNFLT1', 'BC 15,FAIL(12)'),
    );
  assert.match(rows.at(-1), /AD7/);
  const multi = rows.splice(rows.findIndex((r) => r.startsWith('AD20')));
  multi.splice(
    multi.findIndex((r) => r.includes('MH    1,2(3)')),
    0,
    ' LTR 0,0',
    ' BC 7,FAIL(12)',
    ' C 1,940(12)',
    ' BC 2,FAIL(12)',
  );

  rows.splice(
    rows.findIndex((r) => r.includes('MH')),
    0,
    ' C 1,940(12)',
    ' BC 2,FAIL(12)',
  );
  const image = assemble(
    [' ORG 512', ...rows, ' C 11,940(12)', ' BCR 4,15', 'FAIL IDL 0(0),0', ...multi].join('\n'),
    ops,
  );
  assert.equal(image.symbols.get('AD0'), 512);
  return Buffer.from(image.bytes.slice(512)).toString('base64');
}

export function arrays(runtime) {
  return bank(
    [
      '->STORE %IF REC(1)=1',
      '->LOCAL %IF REC(1)=7',
      '->MISS %IF LEN#22 %OR REC(5)#2',
      'DESC=TAGS(REC(6));->MISS %IF DESC>>16<4 %OR DESC>>16>=20',
      "LOC=DESC&X'FFFF';WORDTAG=X'41100004'+LOC;SEND;WORDTAG=X'50100000'!LOC;SEND;->OK",
      'LOCAL:',
      '->MISS %IF REC(3)#2 %OR REC(4)#2 %OR REC(5)#1',
      'POS=6',
      'GROUP:COUNTIDS=REC(POS);Q=POS+1+COUNTIDS;->MISS %IF REC(Q)#2',
      'DESC=TAGS(REC(POS+1));->MISS %IF DESC>>16<4',
      "WIDTH=(DESC>>16)-3;DEST=(DESC&X'FFFF')-16",
      // Vector contains dimension count, element width, bounds and extent.
      "WORDTAG=X'41100000'!WIDTH;SEND;WORDTAG=X'50100000'!DEST;SEND;WORDTAG=X'92010001'+DEST;SEND",
      "Q=Q+1;BOUND;WORDTAG=X'50100004'+DEST;SEND;BOUND;WORDTAG=X'50100008'+DEST;SEND",
      '->MISS %IF REC(Q)#2',
      "WORDTAG=X'41200000'!DEST;SEND;WORDTAG=X'5020D024';SEND",
      '%CYCLE J=1,1,COUNTIDS',
      "WORDTAG=X'45F0C034';SEND;WORDTAG=X'90030000'!TAGS(REC(POS+J))&X'FFFF';SEND",
      '%REPEAT',
      'POS=Q+3;->GROUP %IF REC(Q+1)=1',
      '->MISS %IF Q+2#LEN;->OK',
      'BOUND:->SIMPLE %UNLESS Q+15<=LEN %AND REC(Q+7)=1',
      '->MISS %IF ' + match('Q', [1, 6, 4, 1, null, 2, 2, 1, 2, 2, 1, 0, null, 2, 2]),
      'LOC=TAGS(REC(Q+4));->MISS %IF LOC=0 %OR LOC>>16>1 %OR REC(Q+12)>4095 %OR REC(Q+12)<0',
      "WORDTAG=X'58100000'!LOC;WORDTAG=X'48100000'!LOC&X'FFFF' %IF LOC>>16=1;INTEGER(BUFFER+SIZE)=WORDTAG;SIZE=SIZE+4",
      "WORDTAG=X'41101000'!REC(Q+12);Q=Q+15;->SEND",
      'SIMPLE:POSBOUND=1;->ATOM',
      'STORE:->MISS %IF LEN<29 %OR REC(3)#1 %OR REC(6)#1 %OR REC(2)#LEN-3',
      "DESC=TAGS(REC(5));->MISS %IF DESC>>16<4 %OR DESC>>16>=20;WIDTH=(DESC>>16)-3;WIDTH=WIDTH-8 %IF WIDTH>8;WORDTAG=X'58300000'!DESC&X'FFFF';SEND",
      'Q=7;POSBOUND=0;->NEGINDEX %IF REC(8)=7 %AND REC(9)=2',
      "ATOM;WORDTAG=LOADWORD!X'200000';SEND;->SCALE",
      'NEGINDEX:->MISS %IF REC(13)<0 %OR REC(13)>4095 %OR ' +
        match(7, [1, 7, 2, 2, 1, 0, null, 2, 2]),
      "WORDTAG=X'41200000'!REC(13);SEND;SHORTINTEGER(BUFFER+SIZE)=X'1322';SIZE=SIZE+2;Q=16",
      'SCALE:',
      "WORDTAG=X'89200001';SEND %IF WIDTH=2;WORDTAG=X'89200002';SEND %IF WIDTH=4",
      '->MISS %IF ' + match('Q', [2, 2, 1, 2]),
      'Q=Q+4;->NEGATIVE %IF REC(Q+1)=7 %AND REC(Q+2)=2',
      'ATOM;->MISS %IF Q+2#LEN %OR REC(Q)#2 %OR REC(Q+1)#4',
      "WORDTAG=LOADWORD!X'100000';SEND;->STORERESULT",
      'NEGATIVE:->MISS %IF Q+11#LEN %OR ' + match('Q', [1, 7, 2, 2, 1, 0, null, 2, 2, 2, 4]),
      '->MISS %IF REC(Q+6)<0 %OR REC(Q+6)>4095',
      "WORDTAG=X'41100000'!REC(Q+6);SEND;SHORTINTEGER(BUFFER+SIZE)=X'1311';SIZE=SIZE+2",
      'STORERESULT:',
      "WORDTAG=X'42123000';WORDTAG=X'40123000' %IF WIDTH=2;WORDTAG=X'50123000' %IF WIDTH=4;SEND",
      'OK:STATUS=26;%RETURN',
      'SEND:INTEGER(BUFFER+SIZE)=WORDTAG;SIZE=SIZE+4;BACK',
      // A recognised dynamic array that we cannot allocate must never
      // fall through as a no-op declaration and leave an invalid head.
      'MISS:SIZE=0;STATUS=1',
      '%RETURN %IF REC(1)#7 %OR REC(3)#2 %OR REC(4)#2 %OR REC(5)#1',
      '%RETURN %IF TAGS(REC(7))>>16<4',
      "SHORTINTEGER(BUFFER)=X'8000';SIZE=2;STATUS=20;GAPS=GAPS+1;FIRSTGAP=LINE %IF GAPS=1;%RETURN",
      ...atom.map((r) => r.replace(';BACK', ';->LOADED')),
      "LOADED:BACK %IF POSBOUND=0;WORDTAG=LOADWORD!X'100000';->SEND",
    ],
    runtime,
    'arrays',
  );
}

// Two zero-based dimensions. MINPERM fills in the stride and element count.
// The second upper bound may be a named SHORTINTEGER constant in the GLA.
export function matrices(runtime) {
  return bank(
    [
      '->CONST %IF REC(1)=17',
      '->MISS %IF LEN#47 %OR ' +
        match(3, [
          2,
          2,
          1,
          1,
          null,
          2,
          1,
          7,
          4,
          2,
          1,
          0,
          0,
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
          1,
          7,
          4,
          2,
          1,
          0,
          0,
          2,
          2,
          1,
          6,
          4,
          1,
          null,
          2,
          2,
          2,
          2,
          2,
        ]),
      'DESC=TAGS(REC(7));->MISS %IF DESC>>16<4 %OR REC(24)<0 %OR REC(24)>4095',
      "WIDTH=(DESC>>16)-3;DEST=(DESC&X'FFFF')-28",
      'LOC=TAGS(REC(41));->MISS %IF LOC=0 %OR LOC>>16>1',
      "WORDTAG=X'41100000'!WIDTH;SEND;WORDTAG=X'50100000'!DEST;SEND;WORDTAG=X'92020001'+DEST;SEND",
      "WORDTAG=X'41100000';SEND;WORDTAG=X'50100004'+DEST;SEND;WORDTAG=X'50100010'+DEST;SEND",
      "WORDTAG=X'41100000'!REC(24);SEND;WORDTAG=X'50100008'+DEST;SEND",
      "WORDTAG=X'58100000'!LOC;WORDTAG=X'48100000'!LOC&X'FFFF' %IF LOC>>16=1;SEND",
      "WORDTAG=X'50100014'+DEST;SEND;WORDTAG=X'41200000'!DEST;SEND;WORDTAG=X'5020D024';SEND",
      "WORDTAG=X'45F0C034';SEND;WORDTAG=X'90030000'!DESC&X'FFFF';SEND;->OK",
      'CONST:->MISS %IF LEN#15 %OR ' + match(2, [4, 1, 4, 1, 8, 1, null, 1, 4, 1, 0, null, 2]),
      'LOC=TAGS(REC(8));->MISS %IF LOC>>16#1 %OR REC(13)<0 %OR REC(13)>4095',
      "WORDTAG=X'41100000'!REC(13);SEND;WORDTAG=X'40100000'!LOC&X'FFFF';SEND",
      'OK:STATUS=27;%RETURN',
      'SEND:INTEGER(BUFFER+SIZE)=WORDTAG;SIZE=SIZE+4;BACK',
      'MISS:%RETURN',
    ],
    runtime,
    'matrix',
  );
}

// Fixed local arrays have their data immediately after each 16-byte head.
// Unlike P13 there is no separately allocated vector. The first two words
// address element zero and the lower bound respectively.
export function fixedArrays(runtime) {
  return bank(
    [
      '->MISS %IF REC(3)#2 %OR REC(4)#2 %OR REC(5)#1',
      'COUNTIDS=REC(6);Q=7+COUNTIDS;->MISS %IF LEN#Q+11 %OR ' +
        match('Q', [1, 1, null, 1, 0, null, 3, 1, 0, null, 2]),
      '->MISS %IF REC(Q+2)#2 %AND REC(Q+2)#3',
      '%CYCLE J=1,1,COUNTIDS',
      'DESC=TAGS(REC(6+J));->MISS %IF DESC>>16<4',
      "LOC=DESC&X'FFFF';WIDTH=(DESC>>16)-3;WIDTH=WIDTH-8 %IF WIDTH>8;LOWER=REC(Q+5)*WIDTH;->MISS %IF LOWER<0 %OR LOWER>4095",
      "INTEGER(BUFFER+SIZE)=X'41100010'+LOC;INTEGER(BUFFER+SIZE+4)=X'41200000'!LOWER",
      '->INLINE %IF DESC>>16<12',
      // Only the head fits in this frame. Allocate the data on R11.
      'EXTENT=(REC(Q+9)+1)*WIDTH-LOWER;EXTENT=EXTENT+LOWER*2 %IF REC(Q+2)=2',
      "INTEGER(BUFFER+SIZE)=X'4110B000';INTEGER(BUFFER+SIZE+4)=X'41B0B000'!((EXTENT+7)>>3<<3);SIZE=SIZE+4",
      "INTEGER(BUFFER+SIZE+4)=X'41200000'!LOWER",
      'INLINE:',
      "SHORTINTEGER(BUFFER+SIZE+8)=X'1801';SHORTINTEGER(BUFFER+SIZE+10)=X'1B02'",
      "SHORTINTEGER(BUFFER+SIZE+10)=X'1A02' %IF REC(Q+2)=2",
      "SHORTINTEGER(BUFFER+SIZE+12)=X'1B22';INTEGER(BUFFER+SIZE+14)=X'41300000'!WIDTH",
      "INTEGER(BUFFER+SIZE+18)=X'90030000'!LOC;SIZE=SIZE+22",
      '%REPEAT',
      'STATUS=31;%RETURN',
      'MISS:SIZE=0;%RETURN',
    ],
    runtime,
    'fixed arrays',
  );
}
