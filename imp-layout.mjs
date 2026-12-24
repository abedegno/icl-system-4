// Analysis-record layout pass. R12 addresses this bank, R7 calls helpers.
// Each scope holds inherited scalar tags, storage addresses and private
// (key,offset) label pairs. Offsets are relative to the current R10 section.
import assert from 'node:assert/strict';
import { compileSubset } from './imp-subset.mjs';
export const firstScope = 2097152,
  stride = 20480;
export function layout({ slot, put, m }, start, meta, entry) {
  for (const [name, value] of Object.entries({
    SCAN: start,
    ROW: meta,
    NEXTSCOPE: firstScope,
    STRIDE: stride,
    PAGE: 4096,
    GLOBALNEXT: 108,
    DRIVERENTRY: entry,
  }))
    put(name, value);
  Object.assign(slot('AR'), { ...slot('SCAN'), indirect: true, size: 2 });
  Object.assign(slot('WIDTHS'), { B: 0, D: 3300, size: 1 });
  m.set([0, 4, 4, 1, 2, 8], 3300);
  const calls = [];
  const plan = compileSubset(
    [
      'NEXT:->DONE %IF SCAN=LIMIT',
      'NWORDS=SHORTINTEGER(SCAN);SCAN=SCAN+2;ALT=AR(1);LINE=AR(0)',
      '->BEGINBLOCK %IF ALT=12',
      '->ROUTINE %IF ALT=9',
      '->DECLARE %IF ALT=7',
      '->GLOBAL %IF ALT=17',
      '->CLOSE %IF ALT=8 %AND AR(2)#4',
      '->NUMERIC %IF ALT=4',
      '->SAVE %UNLESS ALT=1 %AND NWORDS=11 %AND AR(2)=8 %AND AR(3)=1 %AND AR(10)=1',
      'KEY=AR(5)+PAGE*4;->LABEL',
      'NUMERIC:KEY=AR(2)',
      'OFFSET=0 %IF SCOPE=ROOTSCOPE %AND KEY=MAINLABEL',
      'LABEL:->BAD %IF LABNEXT>=STRIDE-44',
      'INTEGER(SCOPE+LABNEXT)=KEY;INTEGER(SCOPE+LABNEXT+4)=OFFSET;LABNEXT=LABNEXT+8;->SAVE',
      'BEGINBLOCK:BLOCK=1;BLOCK=0 %IF SCOPE=0;OPEN;->SAVE',
      'ROUTINE:POS=5;POS=7 %IF AR(2)=5;->SAVE %IF AR(POS)=1',
      'BLOCK=0;ACTIVEPROC=PROCS+AR(POS+1)*8 %IF FLAT=1;OPEN;POS=POS+2',
      'PARAM:->SAVE %UNLESS AR(POS)=1',
      'POS=POS+1;SCALAR=0;ALIGN=4;SPACE=4',
      '%IF AR(POS)=4 %THEN %START',
      'POS=POS+2',
      '%FINISH %ELSE %START',
      'TYPE=AR(POS+1);POS=POS+2;SCALARTYPE',
      '%FINISH',
      'GROUP',
      'POS=POS+1 %IF AR(POS)=1',
      '->PARAM',
      'DECLARE:TYPE=AR(2);POS=3;POS=5 %IF TYPE=6',
      '->ARRAY %IF AR(POS)#1',
      'POS=POS+1;SCALARTYPE;GROUP;->SAVE',
      'ARRAY:WIDTH=WIDTHS(TYPE);WIDTH=AR(POS-1)+1 %IF TYPE=6;POS=POS+3',
      'ARRAYGROUP:IDS=POS;POS=POS+AR(POS)+1;SPACE=16;ALIGN=4;SCALAR=0',
      '->DYNAMIC %IF AR(POS)#1',
      'POS=POS+2;LOWER=AR(POS+3);LOWER=0-LOWER %IF AR(POS)=2',
      'EXTENT=AR(POS+7)-LOWER+1;POS=POS+8',
      'ROOM=3072-DISP;ROOM=ROOM-512 %IF BASE=9',
      '%IF AR(IDS)*EXTENT*WIDTH<=ROOM %THEN %START',
      'SPACE=16+EXTENT*WIDTH;ALIGN=8',
      '%FINISH',
      'OWNLAYOUT',
      '->ALLOCARRAY',
      'DYNAMIC:POS=POS+1;DISP=DISP+4',
      'SCALAR=4+WIDTH %IF PASSNO#0 %AND BASE>=8 %AND (TYPE=3 %OR TYPE=4 %OR TYPE=1)',
      'DIMENSION:DISP=DISP+12',
      '%CYCLE BOUND=1,1,2',
      'POS=POS+1+AR(POS+1)',
      'POS=POS+7 %IF AR(POS)=1',
      'POS=POS+1',
      '%REPEAT',
      'POS=POS+1;->DIMENSION %IF AR(POS-1)=1',
      'ALLOCARRAY:AFTER=POS;POS=IDS;GROUP;DISP=(DISP+3)>>2<<2;POS=AFTER',
      '->SAVE %IF AR(POS)#1',
      'POS=POS+2;->ARRAYGROUP',
      'GLOBAL:TYPE=AR(4);POS=5;POS=7 %IF TYPE=6',
      'LOCALBASE=BASE;LOCALDISP=DISP;BASE=13;DISP=GLOBALNEXT',
      'WIDTH=WIDTHS(TYPE);WIDTH=AR(POS-1)+1 %IF TYPE=6;POS=POS+1',
      '->CONSTS %IF AR(POS-1)#2',
      // Uninitialised, zero-based OWN arrays keep a pointer and data in the GLA.
      'SPACE=4;ALIGN=4;SCALAR=0;COUNTIDS=1',
      'OWNLAYOUT',
      'ALLOC;->ENDGLOBAL',
      'CONSTS:OWNLAYOUT',
      'CONSTGROUP:AFTER=POS+AR(POS);POS=POS+1;GROUP;POS=AFTER+1;->CONSTGROUP %IF POS<=NWORDS %AND AR(POS-1)=1',
      'ENDGLOBAL:GLOBALNEXT=DISP;BASE=LOCALBASE;DISP=LOCALDISP;->SAVE',
      'CLOSE:INTEGER(ACTIVEPROC+4)=OFFSET+2 %IF FLAT=1 %AND ACTIVEPROC#0 %AND AR(2)=5;INTEGER(SCOPE+STRIDE-4)=LABNEXT',
      'SAVE:INTEGER(ROW)=SCOPE;INTEGER(ROW+4)=OFFSET;OFFSET=OFFSET+INTEGER(ROW+8)',
      '->ADVANCE %UNLESS ALT=8 %AND AR(2)#4',
      'STATE=SCOPE+STRIDE-28;SCOPE=INTEGER(STATE);BASE=INTEGER(STATE+4);DISP=INTEGER(STATE+8);LABNEXT=INTEGER(STATE+12)',
      'OFFSET=INTEGER(STATE+16) %IF INTEGER(STATE+20)=0 %AND FLAT=0',
      'ADVANCE:SCAN=SCAN+NWORDS*2;ROW=ROW+12;->NEXT',
      'DONE:->BAD %IF SCOPE#0;ENTER',
      'OPEN:->BAD %IF SCOPES>=200;SCOPES=SCOPES+1;STATE=NEXTSCOPE+STRIDE-28',
      'INTEGER(STATE)=SCOPE;INTEGER(STATE+4)=BASE;INTEGER(STATE+8)=DISP;INTEGER(STATE+12)=LABNEXT',
      'INTEGER(STATE+16)=OFFSET;INTEGER(STATE+20)=BLOCK',
      '%IF ALT=9 %AND AR(2)=3 %THEN %START',
      'INTEGER(STATE-4)=SCAN;INTEGER(STATE-16)=1024+SCOPES*4',
      'INTEGER(STATE-12)=INTEGER(SCOPE+STRIDE-36);INTEGER(SCOPE+STRIDE-36)=NEXTSCOPE',
      '%FINISH',
      '->ROOT %IF SCOPE=0',
      'SRC=SCOPE;DST=NEXTSCOPE',
      '%CYCLE PAGEINDEX=1,1,4',
      'COPYPAGE;SRC=SRC+PAGE;DST=DST+PAGE',
      '%REPEAT',
      '->NEWFRAME %IF BLOCK=0',
      'DISP=DISP+12;->OPENED',
      'ROOT:BASE=10',
      'NEWFRAME:BASE=BASE-1;DISP=64;OFFSET=0 %IF FLAT=0',
      'OPENED:SCOPE=NEXTSCOPE;NEXTSCOPE=NEXTSCOPE+STRIDE;LABNEXT=PAGE*4;%RETURN',
      'SCALARTYPE:WIDTH=WIDTHS(TYPE);WIDTH=AR(POS-2)+1 %IF TYPE=6;SPACE=WIDTH;SCALAR=0',
      'SPACE=4 %IF AR(POS)=2',
      'SCALAR=1 %IF AR(POS)#2 %AND TYPE=1 %AND BASE>=8',
      'SCALAR=2 %IF PASSNO#0 %AND AR(POS)#2 %AND TYPE=4 %AND BASE>=8',
      'SCALAR=3 %IF PASSNO#0 %AND AR(POS)#2 %AND TYPE=3 %AND BASE>=8',
      'SCALAR=4 %IF PASSNO#0 %AND AR(POS)#2 %AND TYPE=5 %AND BASE>=8',
      'ALIGN=SPACE;ALIGN=8 %IF ALIGN>8;POS=POS+1;%RETURN',
      'GROUP:COUNTIDS=AR(POS);POS=POS+1',
      'ALLOC:->BAD %IF COUNTIDS<=0 %OR POS+COUNTIDS>NWORDS',
      '%WHILE COUNTIDS>0 %CYCLE',
      'ID=AR(POS);->BAD %IF ID<0 %OR ID>=2048',
      'DISP=(DISP+ALIGN-1)&(0-ALIGN)',
      'DESC=BASE<<12+DISP;ADDRTAG=SCOPE+ID*4',
      'INTEGER(ADDRTAG)=0;INTEGER(ADDRTAG+PAGE*2)=DESC',
      'INTEGER(ADDRTAG)=DESC!(SCALAR-1)<<16 %IF SCALAR#0',
      'DISP=DISP+SPACE;POS=POS+1;COUNTIDS=COUNTIDS-1;DEFINED=DEFINED+1',
      '%REPEAT',
      '%RETURN',
    ],
    {
      slot,
      base: 12,
      external: { BAD: 4092 },
      call(name, emit) {
        if (name === 'OWNLAYOUT') {
          emit(0x58, 12, 0, 0, slot('OWNBASE').D);
          emit(5, 7, 12);
          emit(0x58, 12, 0, 0, slot('LAYOUTBASE').D);
          return;
        }
        if (name === 'ENTER') {
          emit(0x58, 1, 0, 0, slot('DRIVERENTRY').D);
          emit(7, 15, 1);
          return;
        }
        if (name === 'COPYPAGE') {
          emit(0x58, 1, 0, 0, slot('DST').D);
          emit(0x58, 2, 0, 0, slot('SRC').D);
          for (let j = 0; j < 4096; j += 256) emit(0xd2, 256, 1, j, 2, j);
          return;
        }
        calls.push([emit(0x45, 7, 0, 12, 0), name]);
      },
    },
  );
  for (const [op, name] of calls) {
    assert.ok(plan.labels.has(name), name);
    op[4] = plan.labels.get(name);
  }
  assert.ok(plan.pc < 4096, 'layout size ' + plan.pc);
  return plan.requests;
}

export function ownLayout({ slot }) {
  const plan = compileSubset(
    [
      '%IF ALT=7 %THEN %START',
      'SCALAR=4+WIDTH %IF PASSNO#0 %AND BASE>=8 %AND EXTENT>0 %AND SPACE>16 %AND (TYPE=1 %OR TYPE=3 %OR TYPE=4)',
      'SCALAR=12+WIDTH %IF PASSNO#0 %AND BASE=9 %AND (TYPE=1 %OR TYPE=3 %OR TYPE=4) %AND SPACE=16 %AND EXTENT>0 %AND EXTENT*WIDTH<=4088',
      '%RETURN',
      '%FINISH',
      '->OWNARRAY %IF AR(POS-1)=2',
      'SPACE=WIDTH;ALIGN=WIDTH;ALIGN=8 %IF ALIGN>8;SCALAR=0;SCALAR=1 %IF TYPE=1',
      '%RETURN %IF PASSNO=0 %OR NWORDS#15 %OR TYPE#4 %OR AR(2)#4 %OR AR(3)#1 %OR AR(5)#1',
      '%RETURN %IF AR(6)#8 %OR AR(7)#1 %OR AR(9)#1 %OR AR(10)#4 %OR AR(11)#1 %OR AR(12)#0',
      'SCALAR=2 %IF AR(13)>=0 %AND AR(13)<=4095 %AND AR(14)=2;%RETURN',
      'OWNARRAY:->UNINIT %IF PASSNO=0 %OR NWORDS#22 %OR AR(3)#1 %OR AR(5)#2 %OR AR(16)#1',
      '->UNINIT %IF AR(7)#1 %OR AR(8)#3 %OR AR(9)#1 %OR AR(10)#0 %OR AR(11)<0',
      'SCALAR=20+WIDTH %IF TYPE=1 %OR TYPE=3 %OR TYPE=4',
      '%RETURN',
      'UNINIT:%RETURN %IF PASSNO=0 %OR NWORDS#22 %OR AR(2)#1 %OR AR(3)#1 %OR AR(5)#2',
      '%RETURN %IF AR(7)#1 %OR AR(8)#3 %OR AR(9)#1 %OR INTEGER(SCAN+20)#0',
      '%RETURN %IF AR(12)#3 %OR AR(13)#1 %OR AR(14)#0 %OR AR(15)<0 %OR AR(16)#2',
      '%RETURN %UNLESS TYPE=1 %OR TYPE=3 %OR TYPE=4',
      'SPACE=4+WIDTH*(AR(15)+1);->BAD %IF DISP+SPACE>3072;SCALAR=4+WIDTH',
      '%RETURN',
    ],
    { slot, base: 12, external: { BAD: 4092 } },
  );
  assert.ok(plan.pc < 4096);
  return plan.requests;
}
