import { bank, match, atom } from './imp-calls.mjs';
import { assemble } from './docs/usercode.js';
import assert from 'node:assert/strict';

// Analysis records carry the pool address written by CONSTLIST, split
// over two halfwords. Emit the address of element zero in the GLA.
export function initialisers(runtime) {
  runtime.put('GLAIMAGE', 1760000);
  return bank(
    [
      '->INLINE %IF REC(1)=24',
      '->WORDS %IF REC(5)=1',
      '->MISS %IF LEN#22 %OR REC(5)#2 %OR REC(16)#1',
      'DESC=TAGS(REC(6));->MISS %IF DESC>>16<20',
      "WIDTH=(DESC>>16)-19;LOC=INTEGER(RAW+38);->BAD %IF LOC<X'2BF20' %OR LOC+INTEGER(RAW+34)*WIDTH>X'46CD0'",
      'LOC=LOC-REC(11)*WIDTH',
      'INTEGER(GLAIMAGE+(DESC&4095))=LOC;STATUS=34;%RETURN',
      // Fullword OWN initialisers include both of PNAME's hash multipliers.
      'WORDS:->MISS %IF REC(2)#1 %OR REC(3)#1 %OR REC(4)#1',
      'Q=6',
      'GROUP:->MISS %IF Q+9>LEN %OR ' + match('Q', [8, 1, null, 1, 4, 1, null, null]),
      'LOC=TAGS(REC(Q+2));->MISS %IF LOC=0 %OR LOC>>16#0',
      'Q=Q+9;->GROUP %IF REC(Q-1)=1',
      '->MISS %IF Q#LEN %OR REC(Q-1)#2',
      'Q=6',
      'COPY:LOC=TAGS(REC(Q+2));INTEGER(GLAIMAGE+(LOC&4095))=INTEGER(RAW+Q*2+12)',
      'Q=Q+9;->COPY %IF REC(Q-1)=1',
      'STATUS=34;%RETURN',
      // **r,@array(i) loads the address. TOAR4 uses this to update A.
      'INLINE:->MISS %IF LEN#17 %OR ' +
        match(2, [1, null, 1, null, 1, 1, 6, 4, 1, null, 2, 2, 2, 2, 2]),
      'DESC=TAGS(REC(5));LOC=TAGS(REC(11));J=REC(3)',
      '->MISS %IF J<1 %OR J>15 %OR LOC=0 %OR LOC>>16#0 %OR DESC>>16#5',
      "INTEGER(BUFFER)=X'58000000'!J<<20!LOC;INTEGER(BUFFER+4)=X'89000001'!J<<20",
      "INTEGER(BUFFER+8)=X'5A000000'!J<<20!DESC&X'FFFF';SIZE=12;STATUS=33;%RETURN",
      'MISS:SIZE=0;%RETURN',
    ],
    runtime,
    'initialisers',
  );
}

export function indexed(runtime) {
  return bank(
    [
      '->MISS %IF LEN<29 %OR REC(2)#LEN-3 %OR REC(3)#1 %OR REC(LEN-1)#4',
      '->COPY %IF REC(4)=13',
      '->OFFSET %IF REC(4)=20',
      '->MISS %IF REC(4)#4 %OR ' + match(6, [2, 2, 1, 2, 1, null, 4, 1, null, 1]),
      'DEST=TAGS(REC(5));->MISS %IF DEST=0 %OR DEST>>16#0',
      '->ADDRESS %IF REC(11)=25',
      'DESC=TAGS(REC(14));->MISS %IF DESC>>16<20 %OR REC(11)#LEN-14',
      'Q=16;ATOM;->MISS %IF Q+5#LEN %OR ' + match('Q', [2, 2, 2, 2, 4]),
      "INTEGER(BUFFER)=LOADWORD!X'200000';INTEGER(BUFFER+4)=X'58300000'!DESC&X'FFFF'",
      "SHORTINTEGER(BUFFER+8)=X'1B11';SIZE=10;WORDTAG=X'43123000'",
      '->LOAD %IF DESC>>16=20',
      "INTEGER(BUFFER+8)=X'89200001';WORDTAG=X'48123000';SIZE=12",
      '%IF DESC>>16=23 %THEN %START',
      "INTEGER(BUFFER+8)=X'89200002';WORDTAG=X'58123000'",
      '%FINISH',
      'LOAD:INTEGER(BUFFER+SIZE)=WORDTAG;SIZE=SIZE+4;->STORE',
      'ADDRESS:->MISS %IF LEN#39 %OR ' +
        match(16, [1, 16, 4, 1, null, 1, 1, 7, 4, 2, 1, 0, null, 2, 2, 2, 2, 2, 2, 2, 2, 2, 4]),
      'TEXTADDR=LETTPTR+SHORTINTEGER(WORDPTR+REC(14)*2)',
      "->MISS %IF INTEGER(TEXTADDR)#X'04414444' %OR INTEGER(TEXTADDR+1)#X'41444452'",
      'DESC=TAGS(REC(20));->MISS %IF DESC>>16#4 %OR REC(28)<0 %OR REC(28)>4095',
      "INTEGER(BUFFER)=X'58100000'!DESC&X'FFFF';INTEGER(BUFFER+4)=X'41101000'!REC(28);SIZE=8",
      "STORE:INTEGER(BUFFER+SIZE)=X'50100000'!DEST;SIZE=SIZE+4;->OK",
      // Byte array element copied from a table with a two-variable index.
      'COPY:->MISS %IF LEN#44 %OR ' +
        match(6, [
          1,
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
          1,
          2,
          1,
          21,
          4,
          1,
          null,
          1,
          1,
          6,
          4,
          1,
          null,
          2,
          2,
          1,
          2,
          1,
          null,
          2,
          2,
          2,
          2,
          2,
          2,
          2,
          4,
        ]),
      'DESC=TAGS(REC(23));LOC=TAGS(REC(29));KEY=TAGS(REC(35));->MISS %IF DESC>>16#20 %OR LOC=0 %OR KEY=0 %OR (LOC!KEY)>>16#0',
      "INTEGER(BUFFER)=X'58200000'!LOC;INTEGER(BUFFER+4)=X'5A200000'!KEY;INTEGER(BUFFER+8)=X'58300000'!DESC&X'FFFF'",
      "INTEGER(BUFFER+12)=X'43123000';SIZE=16;NUMVAL=0;->BYTE",
      'OFFSET:->MISS %IF LEN#37 %OR ' +
        match(6, [
          1,
          1,
          6,
          4,
          1,
          null,
          2,
          2,
          1,
          2,
          2,
          1,
          0,
          null,
          2,
          2,
          2,
          2,
          1,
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
          2,
          4,
        ]),
      'NUMVAL=REC(19);->MISS %IF NUMVAL<0 %OR NUMVAL>4095 %OR REC(32)<0 %OR REC(32)>255',
      "INTEGER(BUFFER)=X'41100000'!REC(32);SIZE=4",
      'BYTE:DEST=TAGS(REC(5));LOC=TAGS(REC(11));->MISS %IF DEST>>16#4 %OR LOC=0 %OR LOC>>16#0',
      "INTEGER(BUFFER+SIZE)=X'58200000'!LOC;INTEGER(BUFFER+SIZE+4)=X'58300000'!DEST&X'FFFF'",
      "INTEGER(BUFFER+SIZE+8)=X'42123000'!NUMVAL;SIZE=SIZE+12",
      'OK:STATUS=35;%RETURN',
      ...atom,
      'MISS:SIZE=0;%RETURN',
    ],
    runtime,
    'indexed',
  );
}

// Pre-test loop. Resolve the matching repeat via the statement size pass,
// keeping a distinct marker on the existing nested loop stack.
export function whileLoops(runtime) {
  return bank(
    [
      '->ENDLOOP %IF REC(1)=3',
      '->MISS %IF LEN#26 %OR CURRENT>4081 %OR ' +
        match(2, [1, 22, 1, 1, 6, 4, 1, null, 2, 2, 2, 6, 1, 7, 4, 2, 1, 0, null, 2, 2, 2, 3, 1]),
      'LOC=TAGS(REC(9));->MISS %IF LOC=0 %OR LOC>>16#0 %OR REC(20)<0 %OR REC(20)>4095',
      'LOOK=AUDIT;NEXTROW=META+12;K=1',
      'SEEK:->MISS %IF LOOK>=LIMIT',
      'FORM=SHORTINTEGER(LOOK+4);->MISS %IF FORM=8 %OR FORM=9',
      'K=K+1 %IF FORM=2 %OR FORM=6;K=K-1 %IF FORM=3',
      'LOOK=LOOK+2+SHORTINTEGER(LOOK)*2;NEXTROW=NEXTROW+12;->SEEK %IF K#0',
      'DEST=INTEGER(NEXTROW+4);LEVELPTR=LOOPS+NEST*12;NEST=NEST+1',
      'INTEGER(LEVELPTR)=0;INTEGER(LEVELPTR+4)=CURRENT;INTEGER(LEVELPTR+8)=0-1',
      '->FAR %IF DEST>4095',
      "INTEGER(BUFFER)=X'58100000'!LOC;INTEGER(BUFFER+4)=X'41200000'!REC(20)",
      "SHORTINTEGER(BUFFER+8)=X'1912';INTEGER(BUFFER+10)=X'47B0A000'!DEST;SIZE=14;STATUS=12;%RETURN",
      "FAR:SHORTINTEGER(BUFFER)=X'8000';SIZE=14;STATUS=20;GAPS=GAPS+1;FIRSTGAP=LINE %IF GAPS=1;%RETURN",
      'ENDLOOP:->MISS %IF NEST=0;LEVELPTR=LOOPS+(NEST-1)*12;->MISS %IF INTEGER(LEVELPTR)#0 %OR INTEGER(LEVELPTR+8)#0-1',
      "NEST=NEST-1;INTEGER(BUFFER)=X'47F0A000'!INTEGER(LEVELPTR+4);SIZE=4;STATUS=13",
      'MISS:%RETURN',
    ],
    runtime,
    'while',
  );
}

// Specialise RHEAD for the synthetic outer %BEGIN. KK=-1, FLAGP=10000,
// PTYPE=LINE=0. Nested entries and monitor calls must still trap.
function outerBegin(lines, g) {
  assert.match(lines[2058], /PTYPE=0; RHEAD\(-1\)/);
  assert.match(lines[4143], /FLAGP=10000 %IF RLEVEL=0/);
  const op = lines[4198].match(/PRR\(X'([0-9A-F]+)',RBASE,WSPR/)[1];
  const wsp = Number(lines[97].match(/WSPR *=([0-9]+)/)[1]);
  const adjust = lines[4205].match(/PCONST\(X'([0-9A-F]+)'/)[1];
  const map = lines.slice(67, 69).join('').split('=')[1].split(';')[0].split(',').map(Number);
  assert.equal(map.length, 15);
  // The caller saves R8-R15 in the new frame. The original generated
  // PUSH123 and PCONST bodies restore them and return through R15.
  function call(vector, count, label) {
    return ` LA 6,4092(8)
 STM 1,${count},64(6)
 LA 15,${label}(10)
 STM 8,15,32(6)
 LR 8,6
 L 10,${vector}(12)
 BCR 15,10
${label} LR 0,0`;
  }
  return `BEGIN L 1,64(8)
 LA 3,1
 CR 1,3
 BC 7,UNIMPLEMENTED(10)
 L 1,${g.a}(9)
 LH 1,0(1)
 LTR 1,1
 BC 7,UNIMPLEMENTED(10)
 L 1,LEVEL(9)
 O 1,RLEVEL(9)
 LTR 1,1
 BC 7,UNIMPLEMENTED(10)
 L 5,REGISTER(9)
 L 1,36(5)
 LTR 1,1
 BC 7,UNIMPLEMENTED(10)
 LA 1,LEVELINF(9)
 SR 2,2
 IC 2,NMDECS(9)
 SLL 2,24
 O 2,CODEBASE(9)
 SR 3,3
 IC 3,SBFLAG(9)
 SLL 3,15
 O 3,N(9)
 L 4,NMAX(9)
 SLL 4,16
 OR 3,4
 LH 4,RNEXT(9)
 SLL 4,16
 O 4,FLAG(9)
${call(1000, 4, 'SAVED')}
 LA 1,1
 ST 1,LEVEL(9)
 ST 1,RLEVEL(9)
 LA 2,9
 ST 2,RBASE(9)
 SR 3,3
 SR 3,1
 L 4,NAMES(9)
 STH 3,2(4)
 L 4,REGISTER(9)
 ST 3,36(4)
 SR 1,1
 L 4,GRUSE(9)
 ST 1,36(4)
 L 4,GRINF(9)
 ST 1,36(4)
 MVI NMDECS(9),0
 L 4,CODE(9)
 L 5,PPCURR(9)
 LA 6,254
 CR 5,6
 BC 10,UNIMPLEMENTED(10)
 LA 6,${parseInt(op, 16)}
 SLL 6,8
 SLL 2,4
 AR 6,2
 LA 6,${wsp}(6)
 STH 6,0(5,4)
 LA 5,2(5)
 ST 5,PPCURR(9)
 L 5,CA(9)
 LA 5,2(5)
 ST 5,CA(9)
 L 4,L(9)
 STH 1,2(4)
 L 4,M(9)
 STH 1,2(4)
 L 2,NEXT(9)
 STH 2,RNEXT(9)
 ST 1,FLAG(9)
 L 4,SET(9)
 LA 5,2(5)
 ST 5,4(4)
 L 1,ADJUST(10)
${call(1004, 1, 'ALLOCATED')}
 LA 1,64
 ST 1,N(9)
 ST 1,NMAX(9)
 L 1,REGISTER(9)
 L 2,GRUSE(9)
 L 3,GRINF(9)
 LA 4,REGMAP(10)
 LA 5,15
 SR 6,6
CLEAR SR 7,7
 IC 7,0(4)
 SLL 7,2
 L 0,0(7,1)
 LTR 0,0
 BC 7,KEEP(10)
 ST 6,0(7,2)
 ST 6,0(7,3)
KEEP LA 4,1(4)
 BCT 5,CLEAR(10)
 LA 1,1
 SR 6,1
 ST 6,CCSTATE(9)
 MVI MONE(9),1
 CLI LINENOS(9),1
 BC 7,FINISHED(10)
 CLI DIAGS2(9),0
 BC 7,UNIMPLEMENTED(10)
 L 1,LOWLINE(10)
${call(1004, 1, 'LODONE')}
 L 1,HIGHLINE(10)
${call(1004, 1, 'HIDONE')}
 MVI MONE(9),0
FINISHED MVI LASTINST(9),0
 LM 8,15,32(8)
 BCR 15,15
ADJUST DC X'${adjust}'
LOWLINE DC X'9200D017'
HIGHLINE DC X'9200D016'
REGMAP DC X'${Buffer.from(map).toString('hex').toUpperCase()}'`.replace(
    /\b([A-Z][A-Z0-9]*)\(9\)/g,
    (_, n) => {
      assert.ok(Number.isInteger(g[n]) && g[n] >= 0 && g[n] < 4096, n);
      return g[n] + '(9)';
    },
  );
}

// CSS 1315, SW(12) and SW(19).
// R10 addresses this section. PUSH123 receives a real short-integer lvalue.
export function specialCSS(lines, globals) {
  const { a, tags, snum } = globals;
  const type = Number(lines[95].match(/SNPT=(\d+)/)[1]);
  const bits = lines[2388].match(/SNPT<<16!X'([A-F0-9]+)'/)[1];
  assert.match(lines[2388], /PUSH123\(TAGS\(A\(P\+1\)\)/);
  assert.match(lines[2389], /SNUM=SNUM\+1/);
  const code = assemble(` L 1,64(8)
 AR 1,1
 L 2,${a}(9)
 AR 2,1
 LH 3,0(2)
 L 5,${a}(9)
 LH 4,0(5)
 LTR 4,4
 BC 12,STARTUP(10)
 L 10,1020(12)
 BC 15,4(10)
STARTUP LA 4,12
 CR 3,4
 BC 8,BEGIN(10)
 LA 4,19
 CR 3,4
 BC 7,UNIMPLEMENTED(10)
 LH 1,2(2)
 AR 1,1
 A 1,${tags}(9)
 L 2,TYPEWORD(10)
 SR 3,3
 L 4,${snum}(9)
 SLL 4,16
 LA 6,4092(8)
 STM 1,4,64(6)
 LA 15,RETURN(10)
 STM 8,15,32(6)
 LR 8,6
 L 10,1000(12)
 BCR 15,10
RETURN L 1,${snum}(9)
 LA 1,1(1)
 ST 1,${snum}(9)
 LM 8,15,32(8)
 BCR 15,15
UNIMPLEMENTED IDL 0(0),0
TYPEWORD DC X'${type.toString(16).toUpperCase() + bits}'
${outerBegin(lines, globals)}`);
  assert.ok(code.bytes.length < 800);
  return {
    special: Buffer.from(code.bytes).toString('base64'),
    a,
    globals,
    unsupported: code.symbols.get('UNIMPLEMENTED'),
  };
}
