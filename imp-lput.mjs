// Local object workspace for the four-argument interface in ASSS and IMP 9/18.
// R1-R4 hold type, length, logical offset and source address. R15 is the link.
// Sections are separate, bounded buffers. The directory is kept verbatim.
// No assumption is made about the disk representation of an EMAS object.
import { assemble } from './docs/usercode.js';
import { atom, bank, match } from './imp-calls.mjs';
import assert from 'node:assert/strict';

export function objectService() {
  const code = assemble(` ORG 2048
 LTR 1,1
 BC 8,OPEN(12)
 CLI 3000(12),1
 BC 7,FAIL(12)
 LTR 2,2
 BC 4,FAIL(12)
 LTR 3,3
 BC 4,FAIL(12)
 LTR 4,4
 BC 4,FAIL(12)
 LA 5,12
 CR 1,5
 BC 10,LINK(12)
 LR 5,4
 AR 5,2
 BC 1,FAIL(12)
 C 5,3048(12)
 BC 2,FAIL(12)
 LA 5,11
 CR 1,5
 BC 8,MAINENTRY(12)
 LA 5,7
 CR 1,5
 BC 8,CLOSE(12)
 LA 5,5
 CR 1,5
 BC 8,PRIVATE(12)
 LA 5,4
 CR 1,5
 BC 3,FAIL(12)
 LTR 1,1
 BC 4,FAIL(12)
 LR 5,3
 AR 5,2
 BC 1,FAIL(12)
 C 5,3044(12)
 BC 2,FAIL(12)
 SLL 1,2
 C 5,3048(1,12)
 BC 12,DEST(12)
 ST 5,3048(1,12)
DEST L 6,3016(1,12)
WRITE AR 6,3
 LTR 2,2
 BCR 8,15
 LTR 4,4
 BC 7,COPY(12)
ZERO MVI 0(6),0
 LA 6,1(6)
 BCT 2,ZERO(12)
 BCR 15,15
COPY IC 5,0(4)
 STC 5,0(6)
 LA 6,1(6)
 LA 4,1(4)
 BCT 2,COPY(12)
 BCR 15,15
PRIVATE L 6,3116(12)
 LTR 6,6
 BC 8,FAIL(12)
 LR 5,3
 AR 5,2
 BC 1,FAIL(12)
 C 5,3044(12)
 BC 2,FAIL(12)
 C 5,3120(12)
 BC 12,WRITE(12)
 ST 5,3120(12)
 BC 15,WRITE(12)
LINK LA 5,21
 CR 1,5
 BC 2,FAIL(12)
 LA 5,17
 CR 1,5
 BC 8,FAIL(12)
 C 3,3044(12)
 BC 10,FAIL(12)
 L 6,3104(12)
 LTR 6,6
 BC 8,FAIL(12)
 C 6,3108(12)
 BC 10,FAIL(12)
 STM 1,3,0(6)
 LTR 4,4
 BC 8,RELOC(12)
 LA 5,9(4)
 C 5,3048(12)
 BC 2,FAIL(12)
 MVC 12(9,6),0(4)
 BC 15,LOG(12)
RELOC LTR 2,2
 BC 7,FAIL(12)
 XC 12(9,6),12(6)
LOG LA 6,24(6)
 ST 6,3104(12)
 BCR 15,15
MAINENTRY LTR 2,2
 BC 7,FAIL(12)
 LTR 3,3
 BC 7,LINK(12)
 LA 5,5(4)
 C 5,3048(12)
 BC 2,FAIL(12)
 CLC 0(5,4),GO(12)
 BC 7,LINK(12)
 MVC 3096(5,12),0(4)
 BCR 15,15
OPEN CLI 3000(12),0
 BC 7,FAIL(12)
 STM 1,4,3004(12)
 MVI 3000(12),1
 BCR 15,15
CLOSE LA 5,24
 CR 2,5
 BC 7,FAIL(12)
 LTR 3,3
 BC 7,FAIL(12)
 MVC 3072(24,12),0(4)
 MVI 3000(12),2
 BCR 15,15
FAIL IDL 0(0),0
GO DC X'045323474F'`);
  assert.ok(code.bytes.length < 3000);
  return Buffer.from(code.bytes.slice(2048)).toString('base64');
}

export function objectCalls(runtime) {
  runtime.put('LPUTID', -1);
  return bank(
    [
      '->CONST %IF REC(1)=17',
      '->SPEC %IF REC(1)=9',
      '->MISS %IF REC(5)#LPUTID %OR REC(3)#1 %OR REC(2)#LEN-3 %OR REC(4)#LEN-7',
      // Preserve explicit gaps for the unsupported relocation and link requests.
      '->MISS %IF LEN<16 %OR (REC(8)=7 %AND REC(13)>4 %AND REC(13)#7)',
      'Q=6',
      '%CYCLE ARGNO=1,1,4',
      '->MISS %IF Q+9>LEN %OR REC(Q)#1;Q=Q+1',
      '->SHIFT %IF REC(Q+1)=6 %AND REC(Q+7)=1',
      'ATOM;INTEGER(BUFFER+SIZE)=LOADWORD!ARGNO<<20;SIZE=SIZE+4;->NEXT',
      // Shift and add a literal to a byte variable. The initial mode expression
      // uses IMPS, set from COMREG(27), and produces either 1 or 3.
      'SHIFT:->MISS %IF Q+22>LEN %OR ' +
        match('Q', [1, 6, 4, 1, null, 2, 2, 1, 11, 2, 1, 0, null, 2, 1, 2, 2, 1, 0, null, 2, 2]),
      'LOC=TAGS(REC(Q+4));->MISS %IF LOC>>16#2 %OR REC(Q+12)<0 %OR REC(Q+12)>31 %OR REC(Q+19)<0 %OR REC(Q+19)>4095',
      "SHORTINTEGER(BUFFER+SIZE)=X'1B00'!ARGNO<<4!ARGNO",
      "INTEGER(BUFFER+SIZE+2)=X'43000000'!ARGNO<<20!LOC&X'FFFF'",
      "INTEGER(BUFFER+SIZE+6)=X'89000000'!ARGNO<<20!REC(Q+12)",
      "INTEGER(BUFFER+SIZE+10)=X'41000000'!ARGNO<<20!ARGNO<<12!REC(Q+19)",
      'SIZE=SIZE+14;Q=Q+22',
      'NEXT:%REPEAT',
      '->MISS %IF Q+5#LEN %OR ' + match('Q', [2, 2, 2, 2, 4]),
      "INTEGER(BUFFER+SIZE)=X'45F0C800';SIZE=SIZE+4;STATUS=28;%RETURN",
      'SPEC:->MISS %IF LEN#17 %OR ' +
        match(2, [3, 1, 1, 1, null, 1, 2, 1, 3, 4, null, null, null, null, 2]),
      'ID=REC(6);TEXTADDR=LETTPTR+SHORTINTEGER(WORDPTR+ID*2)',
      "->MISS %IF INTEGER(TEXTADDR)#X'044C5055' %OR INTEGER(TEXTADDR+1)#X'4C505554'",
      'LPUTID=ID;STATUS=0;%RETURN',
      // Initialisers for simple fullword integer constant groups, e.g. RELEASE,VERSION.
      'CONST:->MISS %IF LEN<15 %OR ' + match(2, [4, 1, 1, 1]),
      'Q=6',
      'GROUP:->MISS %IF Q+9>LEN %OR ' + match('Q', [8, 1, null, 1, 4, 1, 0, null]),
      'LOC=TAGS(REC(Q+2));NUMVAL=REC(Q+7);->MISS %IF LOC=0 %OR LOC>>16#0 %OR NUMVAL<0 %OR NUMVAL>4095',
      "INTEGER(BUFFER+SIZE)=X'41100000'!NUMVAL;INTEGER(BUFFER+SIZE+4)=X'50100000'!LOC;SIZE=SIZE+8",
      'Q=Q+9;->GROUP %IF REC(Q-1)=1',
      '->MISS %IF REC(Q-1)#2 %OR Q#LEN;STATUS=29;%RETURN',
      ...atom,
      'MISS:SIZE=0;STATUS=1;%RETURN',
    ],
    runtime,
    'LPUT',
  );
}
