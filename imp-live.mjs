// The reconstructed parser and archive image both use absolute low addresses.
// Keep the parser's low 320 KiB at 2 MiB while the compiler is active.
// The switch runs entirely on System 4, including the analysis record copy.
import { assemble } from './docs/usercode.js';
import assert from 'node:assert/strict';

export function liveReader(lines, g, { slots: s }) {
  assert.match(lines[8577], /FETCH AR/);
  assert.match(lines[8585], /CSS\(STPTRS\(1\),1\)/);
  // PNAME accesses the compiler's own dictionary in the saved half of
  // the swap. Its identifiers therefore remain valid for this NNAMES.
  const code = assemble(` STM 8,15,REGS(10)
 L 5,OTHER(10)
 MVC ${s.OUTPTR}(4,5),OUT(10)
 L 1,${g.WORD}(9)
 AR 1,5
 ST 1,${s.WORD}(5)
 L 1,${g.LETT}(9)
 AR 1,5
 ST 1,${s.LETT}(5)
 MVC ${s.NEXT}(4,5),${g.NEXT}(9)
 MVC ${s.NNAMES}(4,5),${g.NNAMES}(9)
 MVC ${s.DSIZE}(2,5),${g.DSIZE}(9)
 BAL 7,SWAP(10)
 L 12,PBASE(10)
 L 11,PSTACK(10)
 L 1,START(10)
 BCR 15,1
RESUME BAL 7,SWAP(10)
 LM 8,15,REGS(10)
 L 5,OTHER(10)
 MVC ${g.NEXT}(4,9),${s.NEXT}(5)
 L 1,OUT(10)
 LH 2,0(1)
 LA 3,2
 CR 2,3
 BC 4,FAIL(10)
 LA 3,780
 CR 2,3
 BC 2,FAIL(10)
 L 3,${g.STMTSHELD}(9)
 LTR 3,3
 BC 8,COPYOK(10)
 LA 3,500
 CR 2,3
 BC 10,FAIL(10)
COPYOK ST 2,${g.R}(9)
 L 3,${g.LINE}(9)
 ST 3,${g.OLDLINE}(9)
 LH 3,2(1)
 ST 3,${g.LINE}(9)
 L 3,${g.STMTS}(9)
 LA 3,1(3)
 ST 3,${g.STMTS}(9)
 MVI ${g.HIT}(9),1
 L 3,${g.a}(9)
COPY LH 4,2(1)
 STH 4,0(3)
 LA 1,2(1)
 LA 3,2(3)
 BCT 2,COPY(10)
 STH 2,0(3)
 LM 8,15,32(8)
 BCR 15,15
SWAP SR 1,1
 L 2,OTHER(10)
 LA 3,1280
PAGE MVC TEMP(256,10),0(1)
 MVC 0(256,1),0(2)
 MVC 0(256,2),TEMP(10)
 LA 1,256(1)
 LA 2,256(2)
 BCT 3,PAGE(10)
 BCR 15,7
FAIL IDL 0(0),0
OTHER DC X'00200000'
OUT DC X'00140000'
PBASE DC X'00000000'
PSTACK DC X'00000000'
START DC X'00000000'
REGS DC X'00000000'
 ORG 512
TEMP DC X'00000000'`);
  const offset = (n) => code.symbols.get(n);
  assert.ok(offset('REGS') + 32 <= offset('TEMP'));
  return {
    reader: Buffer.from(code.bytes).toString('base64'),
    readerSlots: Object.fromEntries(
      ['PBASE', 'PSTACK', 'START', 'RESUME', 'OUT'].map((n) => [n, offset(n)]),
    ),
  };
}

// Statement queue, lines 8581–8615. The calls at 8578 and
// the generated STMTSHELD and STPTRS assignments still run in the image.
export function liveDispatch(lines, g) {
  assert.match(lines[8580], /A\(1\)<=6 %OR A\(1\)=14/);
  assert.match(lines[2398], /MARGIN=512/);
  // Keep both original MVC/EX loops. R10 addresses this section.
  function move(first, last, prefix) {
    return (
      lines
        .slice(first - 1, last)
        .flatMap((row) => row.split(';'))
        .map((row) =>
          row
            .trim()
            .replace(':', '')
            .replace('*', ' ')
            .replace('_', ' ')
            .replace(/<M(\d)>/g, 'M$1(10)')
            .replace(/\bM(\d)\b/g, prefix + '$1')
            .replace(/,(A|R|J|TOPPTR)$/, (m, k) =>
              k === 'J' ? ',SHIFT(10)' : ',' + g[k === 'A' ? 'a' : k] + '(9)',
            ),
        )
        .join('\n') +
      '\n' +
      prefix +
      '4 LR 0,0'
    );
  }
  const literals = [];
  let id = 0;
  function invoke(vector, count) {
    const label = 'DONE' + ++id;
    return ` LA 6,4092(8)
 STM 1,${count},64(6)
 LA 15,${label}(10)
 STM 8,15,32(6)
 LR 8,6
 L 10,${vector}(12)
 BCR 15,10
${label} LR 0,0`;
  }
  function word(hex, add = '') {
    const key = 'WORD' + literals.length;
    literals.push(key + " DC X'" + hex + "'");
    return ` L 1,${key}(10)
${add}
${invoke(1004, 1)}`;
  }
  // PLANT with room checked once on entry. PCONST handles fullwords.
  function half(hex) {
    const key = 'WORD' + literals.length;
    literals.push(key + " DC X'" + hex + "'");
    return ` LH 1,${key}(10)
 L 2,${g.CODE}(9)
 L 3,${g.PPCURR}(9)
 STH 1,0(3,2)
 LA 3,2(3)
 ST 3,${g.PPCURR}(9)
 L 3,${g.CA}(9)
 LA 3,2(3)
 ST 3,${g.CA}(9)`;
  }
  // SW(12) and RHEAD(-1) for the first source block, lines 2058–2080
  // and 4142–4222. Diagnostic stores use the saved workspace at N-4.
  assert.match(lines[1770], /SW\(7\)/);
  assert.match(lines[8054], /PTYPE<<16!LEVEL<<8!RBASE<<4!J/);
  const code = assemble(` BC 15,MAIN(10)
CSS LA 4,8
 CR 3,4
 BC 7,NEXTFORM(10)
 L 4,${g.a}(9)
 LH 4,4(4)
 LA 5,1
 CR 4,5
 BC 8,DECL(10)
 LA 5,4
 CR 4,5
 BC 4,FAIL(10)
 BC 15,DECL(10)
NEXTFORM LA 4,20
 CR 3,4
 BC 8,TRUST(10)
 LA 4,12
 CR 3,4
 BC 7,DECL(10)
 LA 4,1
 C 4,${g.LEVEL}(9)
 BC 7,DECL(10)
 C 4,${g.RLEVEL}(9)
 BC 7,FAIL(10)
 L 5,${g.LINE}(9)
 LTR 5,5
 BC 12,FAIL(10)
 LA 6,4095
 CR 5,6
 BC 2,FAIL(10)
 CLI ${g.SBFLAG}(9),0
 BC 7,FAIL(10)
 CLI ${g.DIAGS2}(9),0
 BC 8,READY(10)
 CLI ${g.LINENOS}(9),0
 BC 7,FAIL(10)
READY LA 6,196
 C 6,${g.PPCURR}(9)
 BC 4,FAIL(10)
 LA 6,64
 C 6,${g.N}(9)
 BC 7,FAIL(10)
 LA 6,9
 C 6,${g.RBASE}(9)
 BC 7,FAIL(10)
 LA 1,${g.LEVELINF}(9)
 L 2,${g.CODEBASE}(9)
 L 3,${g.NMAX}(9)
 SLL 3,16
 O 3,${g.N}(9)
 LH 4,${g.RNEXT}(9)
 SLL 4,16
 O 4,${g.FLAG}(9)
${invoke(1000, 4)}
 LA 1,2
 ST 1,${g.LEVEL}(9)
 SR 2,2
 BCTR 2,0
 L 3,${g.NAMES}(9)
 STH 2,4(3)
 MVI ${g.NMDECS}(9),0
${word('90AB9000', ` A 1,${g.N}(9)`)}
 L 2,${g.N}(9)
 LA 2,12(2)
 ST 2,${g.N}(9)
 L 1,${g.LINE}(9)
 L 2,${g.L}(9)
 STH 1,4(2)
 SR 1,1
 ST 1,${g.FLAG}(9)
 L 2,${g.M}(9)
 STH 1,4(2)
 L 1,${g.NEXT}(9)
 STH 1,${g.RNEXT}(9)
 CLI ${g.DIAGS1}(9),0
 BC 8,SETLINE(10)
${word('580D0014')}
${word('50009000', ` A 1,${g.N}(9)\n S 1,FOUR(10)`)}
${word('41000000', ` A 1,${g.LINE}(9)`)}
${word('4000D014')}
SETLINE MVI ${g.MONE}(9),1
 CLI ${g.LINENOS}(9),1
 BC 7,DEFINE(10)
${word('9200D017', ` L 2,${g.LINE}(9)\n SLL 2,24\n SRL 2,8\n OR 1,2`)}
${word('9200D016', ` L 2,${g.LINE}(9)\n SRL 2,8\n SLL 2,16\n OR 1,2`)}
 MVI ${g.MONE}(9),0
DEFINE MVI ${g.CPRMODE}(9),1
 LA 1,11
 SR 2,2
 SR 3,3
 LA 4,${g.MAINEP1 + 3}(9)
 BAL 15,2048(12)
${half('05A0')}
 L 1,${g.CA}(9)
 ST 1,${g.CODEBASE}(9)
 L 2,${g.GRINF}(9)
 ST 1,40(2)
 CLI ${g.CHECKSP}(9),0
 BC 8,RETURN(10)
${word('41000004')}
${word('9812D040')}
${half('1211')}
${word('47A0A008', ` A 1,${g.CA}(9)\n S 1,${g.CODEBASE}(9)`)}
${word('58202000')}
${half('19B2')}
${word('4720C054')}
 SR 1,1
 BCTR 1,0
 ST 1,${g.CCSTATE}(9)
 BC 15,RETURN(10)
TRUST LA 1,512
 ST 1,${g.MARGIN}(9)
 CLI ${g.CHECKSP}(9),0
 BC 7,RETURN(10)
 MVI ${g.COMPILER}(9),1
RETURN MVI ${g.LASTINST}(9),0
 LM 8,15,32(8)
 BCR 15,15
DECL L 11,1016(12)
 L 10,0(11)
 BCR 15,10
FOUR DC X'00000004'
MAIN L 1,${g.a}(9)
 LH 2,2(1)
 LA 3,6
 CR 2,3
 BC 12,QUEUE(10)
 LA 3,14
 CR 2,3
 BC 8,QUEUE(10)
 LA 1,1
 ST 1,${g.STOPSTM}(9)
QUEUE L 1,${g.STOPSTM}(9)
 LTR 1,1
 BC 7,DISPATCH(10)
 CLI ${g.CHECKSP}(9),0
 BC 7,DISPATCH(10)
 LA 1,14
 C 1,${g.STMTSHELD}(9)
 BC 12,DISPATCH(10)
 L 1,${g.R}(9)
 A 1,${g.TOPPTR}(9)
 LA 2,799
 CR 1,2
 BC 10,DISPATCH(10)
${move(8639, 8647, 'SAVE')}
 L 1,${g.TOPPTR}(9)
 LA 1,1(1)
 L 2,${g.STMTSHELD}(9)
 AR 2,2
 L 3,${g.STPTRS}(9)
 STH 1,0(2,3)
 A 1,${g.R}(9)
 ST 1,${g.TOPPTR}(9)
 L 1,SAVED(10)
 LA 1,1(1)
 ST 1,SAVED(10)
 BC 15,FETCH(10)
DISPATCH L 1,${g.STPTRS}(9)
 LH 2,2(1)
 L 3,${g.a}(9)
 ST 3,ORIGA(10)
 L 4,${g.R}(9)
 ST 4,ORIGR(10)
 L 4,${g.LINE}(9)
 ST 4,ORIGLINE(10)
 LA 4,1
 CR 2,4
 BC 8,CALLCSS(10)
 LH 4,4(1)
 LA 5,1
 CR 4,5
 BC 7,SPAN(10)
 L 4,${g.TOPPTR}(9)
 LA 4,1(4)
SPAN SR 4,2
 BCTR 4,0
 ST 4,${g.R}(9)
 BCTR 2,0
 AR 2,2
 AR 3,2
 ST 3,${g.a}(9)
 LH 4,0(3)
 ST 4,${g.LINE}(9)
CALLCSS LA 1,1
 LA 2,1
 LA 6,4092(8)
 STM 1,2,64(6)
 LA 15,AFTER(10)
 STM 8,15,32(6)
 LR 8,6
 LA 10,3200(12)
 BCR 15,10
AFTER L 1,ORIGA(10)
 ST 1,${g.a}(9)
 L 1,ORIGR(10)
 ST 1,${g.R}(9)
 L 1,ORIGLINE(10)
 ST 1,${g.LINE}(9)
 L 1,${g.STMTSHELD}(9)
 BCTR 1,0
 ST 1,${g.STMTSHELD}(9)
 LTR 1,1
 BC 8,EMPTY(10)
 LA 2,1
 CR 1,2
 BC 8,LAST(10)
 L 3,${g.STPTRS}(9)
 LH 2,4(3)
 SH 2,2(3)
 ST 2,SHIFT(10)
 L 1,${g.TOPPTR}(9)
 SR 1,2
 ST 1,${g.TOPPTR}(9)
${move(8604, 8612, 'MOVE')}
 L 1,${g.STMTSHELD}(9)
 BCTR 1,0
 L 2,${g.STPTRS}(9)
UPDATE LH 3,4(2)
 S 3,SHIFT(10)
 STH 3,2(2)
 LA 2,2(2)
 BCT 1,UPDATE(10)
 LA 1,1
 STH 1,2(2)
LATER L 1,SHIFTS(10)
 LA 1,1(1)
 ST 1,SHIFTS(10)
 BC 15,QUEUE(10)
LAST L 3,${g.STPTRS}(9)
 STH 2,2(3)
 LA 1,500
 ST 1,${g.TOPPTR}(9)
 BC 15,QUEUE(10)
EMPTY ST 1,${g.STOPSTM}(9)
 LA 1,500
 ST 1,${g.TOPPTR}(9)
 L 2,ORIGA(10)
 LH 3,2(2)
 LA 4,8
 CR 3,4
 BC 7,FETCH(10)
 LH 3,4(2)
 LA 4,1
 CR 3,4
 BC 7,FETCH(10)
 L 1,FINISHED(10)
 BCR 15,1
FINISHED DC X'0000FFFE'
FETCH L 10,1012(12)
 BCR 15,10
ORIGA DC X'00000000'
ORIGR DC X'00000000'
ORIGLINE DC X'00000000'
SHIFT DC X'00000000'
SHIFTS DC X'00000000'
SAVED DC X'00000000'
FAIL IDL 0(0),0
${literals.join('\n')}`);
  assert.equal(code.symbols.get('CSS'), 4);
  assert.ok(code.bytes.length < 4096);
  return {
    queueSlots: Object.fromEntries(
      ['AFTER', 'CALLCSS', 'SHIFTS', 'SAVED'].map((n) => [n, code.symbols.get(n)]),
    ),
    live: Buffer.from(code.bytes).toString('base64'),
    liveFail: code.symbols.get('FAIL'),
  };
}
