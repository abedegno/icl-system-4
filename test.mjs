import test from 'node:test';
import assert from 'node:assert/strict';
import { checkLetters } from './examples/checksum.mjs';

import {Machine, program, input, output} from './docs/machine.js';

function execute(s) {
  const cpu=new Machine(s);
  while(!cpu.done && cpu.steps<150) cpu.step();
  assert.equal(cpu.done,true);
  assert.equal(cpu.steps,program.length+13*5);
  assert.equal(cpu.letters,checkLetters(s));
  return cpu;
}
test('machine executes the worked example from encoded memory',()=>{
  const cpu=execute('EXAMP002290QZ9');
  assert.equal(cpu.memory[input],0xc5);
  assert.equal(cpu.regs[5],26552);
  assert.equal(cpu.regs[7],121);
  assert.deepEqual([...cpu.regs.slice(8,10)],[6,5]);
  assert.deepEqual([...cpu.memory.slice(output,output+2)],[0xc7,0xc6]);
  const corrupt=new Machine('EXAMP002290QZ9');
  corrupt.memory[0]=0xff;
  assert.throws(()=>corrupt.step(),/Unsupported/);
});
test('emulator agrees with calculator for all 523 residues',()=>{
  const seen=new Set();
  let seed=523;
  for(let i=0;i<12000 && seen.size<523;i++){
    let s='';
    for(let j=0;j<14;j++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      s+=(seed>>>16).toString(36).slice(-1).toUpperCase();
    }
    seen.add(execute(s).regs[7]);
  }
  assert.equal(seen.size,523);
});

// Hand-encoded independently of the program builder. Page references are to
// RCA 70-35-601 (March 1966), printed pagination. See VERIFICATION.md.
function instruction(...bytes) {
  const cpu = new Machine('00000000000000');
  cpu.memory.set(bytes);
  cpu.cc = 2;
  return cpu;
}

test('LR, AR, SR preserve or update condition codes and wrap signed words (111, 118, 121)', () => {
  const cpu = instruction(0x18, 0x12, 0x1a, 0x13, 0x1b, 0x13, 0x1b, 0x12, 0x1b, 0x13);
  cpu.regs[2] = 0x7fffffff;
  cpu.regs[3] = 1;
  cpu.cc = 1;
  for (const [word, cc] of [[2147483647,1],[-2147483648,3],[2147483647,3],[0,0],[-1,1]]) {
    cpu.step();
    assert.deepEqual([cpu.regs[1], cpu.cc], [word, cc]);
  }
  assert.equal(cpu.pc, 10);
});

test('DR uses a signed double word and truncates towards zero (128)', () => {
  const cpu = instruction(0x1d, 0x46);
  cpu.regs.set([-1, -17, 5], 4);
  cpu.step();
  assert.deepEqual([...cpu.regs.slice(4, 7)], [-2, -3, 5]);
  assert.equal(cpu.cc, 2);
  for (const [pair, high, divisor] of [[0x46,1,1],[0x46,0,0],[0x36,0,1]]) {
    const bad = instruction(0x1d, pair);
    bad.regs[4] = high;
    bad.regs[6] = divisor;
    assert.throws(() => bad.step(), /Invalid register pair|Quotient overflow/);
  }
});

test('IC and STC transfer only the low byte, LA wraps at 24 bits (162–164)', () => {
  const cpu = instruction(0x43,0x12,0x31,0x23, 0x42,0x10,0x01,0x50, 0x41,0x42,0x30,0x01);
  cpu.regs.set([100, 0x12345678, 2, 16]);
  cpu.memory[0x135] = 0xc1;
  cpu.step();
  assert.equal(cpu.regs[1], 0x123456c1);
  cpu.step();
  assert.equal(cpu.memory[0x150], 0xc1);
  cpu.regs[3] = 0xffffff;
  cpu.step();
  assert.deepEqual([cpu.regs[4], cpu.pc, cpu.cc], [2,12,2]);
});

test('BCT decrements before testing and never reads an unused target (180)', () => {
  for (const [count, next] of [[0,32],[1,4],[2,32]]) {
    const cpu = instruction(0x46,0x20,0x00,0x20);
    cpu.regs[2] = count;
    cpu.step();
    assert.deepEqual([cpu.regs[2],cpu.pc,cpu.cc], [count-1,next,2]);
  }
  const cpu = instruction(0x46,0x20,0x30,0x00);
  cpu.regs[2] = 1;
  cpu.regs[3] = 0x1000;
  cpu.step();
  assert.equal(cpu.pc, 4);
});

test('an out-of-range branch target fails on the following instruction fetch', () => {
  const cpu = instruction(0x46,0x20,0x30,0x00);
  cpu.regs[2] = 2;
  cpu.regs[3] = 0x1000;
  cpu.step();
  assert.equal(cpu.pc, 0x1000);
  assert.throws(() => cpu.step(), /Unmapped instruction/);
});

import { assemble } from './docs/usercode.js';

test('Usercode reproduces every byte of the demonstration', () => {
  const listing = program.map(row => (row.address === 4 ? 'LOOP ' : '     ') + row.asm).join('\n');
  const image = assemble(listing);
  assert.deepEqual([...image.bytes], program.flatMap(row => row.bytes));
  assert.equal(image.codeEnd, image.bytes.length);
});

test('EMAS DXB index, explicit base, aligned literal and branch aliases', () => {
  const image = assemble(`LINK EQU 15
     IC 2,0(1)
     IC 2,0(0,1)
     N 2,=F'-2'
     BZ DONE
DONE BR LINK`);
  assert.deepEqual([...image.bytes], [
    0x43,0x21,0,0, 0x43,0x20,0x10,0, 0x54,0x20,0,24,
    0x47,0x80,0,16, 7,0xff, 0,0,0,0,0,0, 255,255,255,254
  ]);
  const cpu = new Machine(image);
  cpu.regs[1] = 512;
  cpu.regs[15] = image.codeEnd;
  cpu.memory[512] = 9;
  for (let i=0; i<5; i++) cpu.step();
  assert.ok(cpu.done);
  assert.equal(cpu.regs[2],8);
});

test('EX changes CLC length for one execution only', () => {
  const image = assemble(`     EX 4,CMP
CMP  CLC 0(1,1),0(2)`);
  const cpu = new Machine(image);
  cpu.regs[1]=100;
  cpu.regs[2]=200;
  cpu.regs[4]=1;
  cpu.memory[201]=255;
  cpu.step();
  assert.equal(cpu.cc,1);
  cpu.step();
  assert.equal(cpu.cc,0);
  assert.ok(cpu.done);
});

test('LM and SRDA prepare signed register pairs', () => {
  const cpu = new Machine(assemble(' LM 2,3,0(2)\n SRDA 2,32'));
  cpu.regs[2]=128;
  new DataView(cpu.memory.buffer).setInt32(128,-13);
  cpu.step();
  cpu.step();
  assert.deepEqual([cpu.regs[2],cpu.regs[3],cpu.cc],[-1,-13,1]);
});

test('Usercode reports invalid input with source line numbers', () => {
  for (const line of [' B NOPE',' LA 1,4096',' LR 16,0',' LM 1,2,0(1,2)','A EQU 3',' BAD 1']){
    assert.throws(()=>assemble('A EQU *\n'+line),/Line 2/);
  }
});

test('USING selects a forward base and DROP restores the previous one', () => {
  const image = assemble(`MOD START
    DC A(FIN-MOD)
    USING CODE,12
CODE LA 1,ITEM
    USING AREA,4
    L 2,ITEM
    DROP 4
    ST 2,ITEM
    ORG CODE+20
AREA DS 1F
ITEM DC F'-1'
FIN DS 0D
    END`);
  assert.deepEqual([...image.bytes.slice(0,16)],[
    0,0,0,32, 0x41,0x10,0xc0,24, 0x58,0x20,0x40,4, 0x50,0x20,0xc0,24
  ]);
  assert.equal(new DataView(image.bytes.buffer).getInt32(28),-1);
});

test('MVC copies a disjoint 256-byte page and preserves the condition code', () => {
  const cpu = new Machine(assemble(' MVC 768(256,0),512(0)'));
  for (let i = 0; i < 256; i++) cpu.memory[512 + i] = i;
  cpu.cc = 2;
  cpu.step();
  assert.equal(cpu.cc, 2);
  assert.deepEqual(cpu.memory.slice(768, 1024), Uint8Array.from({length: 256}, (_, i) => i));
});

test('EX propagates a byte through overlapping MVC with a zero length template', () => {
  const image = assemble(`     EX 2,MOVE
MOVE MVC 101(0,0),100(0)`);
  const cpu = new Machine(image);
  cpu.memory[100]=65;
  cpu.regs[2]=3;
  cpu.step();
  assert.deepEqual([...cpu.memory.slice(100,106)],[65,65,65,65,65,0]);
  assert.equal(cpu.memory[5],0);
});

test('LTORG preserves first use order and aligns each literal', () => {
  const image=assemble(`    SH 1,=H'12'
    N 2,=F'-2'
    SH 3,=H'12'
    LTORG`);
  assert.deepEqual([...image.literals.values()],[16,20]);
  assert.deepEqual([...image.bytes.slice(16)],[0,12,0,0,255,255,255,254]);
});

test('BAL captures status and the following address before branching', () => {
  const cpu = new Machine(assemble(' BAL 15,8(12)\n B 0\n BR 15'));
  cpu.cc=2;
  cpu.step();
  assert.equal(cpu.regs[15]>>>0,0xa0000004);
  assert.equal(cpu.pc,8);
  cpu.step();
  assert.equal(cpu.pc,4);
});

test('Compiler halfword operations truncate, sign extend and shift logically', () => {
  const cpu = new Machine(assemble(' STH 1,100\n AH 2,100\n SRL 2,1'));
  cpu.regs[1]=0x1fffe;
  cpu.step();
  cpu.step();
  assert.equal(cpu.regs[2],-2);
  cpu.step();
  assert.equal(cpu.regs[2],0x7fffffff);
});

test('BXLE increments before signed comparison and preserves the condition code', () => {
  const image = assemble('LOOP BXLE 1,2,LOOP');
  assert.deepEqual([...image.bytes], [0x87, 0x12, 0, 0]);
  const cpu = new Machine(image);
  cpu.cc = 3;
  cpu.regs[1] = -3;
  cpu.regs[2] = 2;
  cpu.regs[3] = -1;
  cpu.step();
  assert.deepEqual([cpu.regs[1], cpu.pc, cpu.cc], [-1, 0, 3]);
  cpu.step();
  assert.deepEqual([cpu.regs[1], cpu.pc, cpu.cc], [1, 4, 3]);
});

import {readFileSync} from 'node:fs';
import {imp, examples} from './docs/imp-browser.js';

test('Pages examples match the source files and compile in the packaged engine', () => {
  for (const [name, source] of Object.entries(examples)) {
    assert.equal(source, readFileSync(new URL('examples/'+name+'.imp',import.meta.url),'utf8'));
  }
  const run = source => imp.execute(imp.compile(source).bytes).output;
  assert.equal(run(examples.hello),'Hello, Swansea!');
  assert.equal(run(examples.squares),'Sum of squares = 385');
  assert.equal(run(examples.squares.replace('1,1,10','1,1,3')),'Sum of squares = 14');
  assert.throws(()=>imp.compile(examples.squares.replace('1,1,10','1,0,10')),/cycle bounds/);
});

test('Pages checksum goes through MINPERM and stops after 584 steps', () => {
  const p=imp.compile(examples.checksum);
  assert.deepEqual([p.bytes.length,p.steps,p.grammarSteps],[580,5158,30]);
  const it=imp.run(p.bytes,'EXAMP002290QZ9',p.slots);
  let step=0, prints=0;
  for (;;) {
    const frame=it.next();
    assert.equal(frame.value.cpu.steps,step);
    if(frame.done){
      assert.equal(frame.value.output,'GF');
      assert.equal(frame.value.values.TOTAL,26552);
      assert.deepEqual([step,prints,frame.value.reads,frame.value.divisions],[584,2,14,3]);
      break;
    }
    if(frame.value.cpu.pc===imp.addressOf('P14'))prints++;
    step++;
  }
  assert.throws(()=>imp.execute(p.bytes,'SHORT'),/End of input/);
});

test('Pages IMP output agrees with the calculator at every residue', () => {
  const p=imp.compile(examples.checksum);
  const seen=new Set();
  let seed=523;
  for(let i=0;i<12000&&seen.size<523;i++){
    let s='';
    for(let j=0;j<14;j++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      s+=(seed>>>16).toString(36).slice(-1).toUpperCase();
    }
    const run=imp.execute(p.bytes,s,p.slots);
    assert.equal(run.output,checkLetters(s));
    seen.add(run.values.REM);
  }
  assert.equal(seen.size,523);
});

test('Expanded memory supports READ LINE operations beyond the first 64 KiB', () => {
  const image=assemble(` LNR 3,1
 OI 0(1),128
 XI 1(1),1
 EX 2,TAG
TAG OC 2(0,1),4(1)`);
  const c=new Machine(image,131072);
  c.regs[1]=65536;
  c.regs[2]=1;
  c.memory.set([65,1,66,67,128,128],65536);
  c.step();
  assert.equal(c.regs[3],-65536);
  assert.equal(c.cc,1);
  c.step();
  assert.equal(c.cc,1);
  c.step();
  assert.equal(c.cc,0);
  c.step();
  assert.equal(c.cc,1);
  assert.deepEqual([...c.memory.slice(65536,65540)],[193,0,194,195]);
  assert.equal(new Machine(image).memory.length,4096);
  assert.throws(()=>new Machine(image,0x1000001),/memory size/);
});

test('EX follows register and indexed branches embedded in the IMP grammar', () => {
  for (const [instruction, target] of [['BCR 15,3', 42], ['BC 15,8(3)', 50]]) {
    const cpu = new Machine(assemble(' EX 0,4\n ' + instruction));
    cpu.regs[3] = 42;
    cpu.step();
    assert.equal(cpu.pc, target);
  }
});

test('UNPK expands signed packed fields and pads or truncates on the left', () => {
  const cpu = new Machine(assemble(' UNPK 128(6),160(3)\n UNPK 144(2),160(3)'));
  cpu.memory.set([0x12, 0x34, 0x5d], 160);
  cpu.step();
  assert.deepEqual([...cpu.memory.slice(128, 134)], [0xf0, 0xf1, 0xf2, 0xf3, 0xf4, 0xd5]);
  cpu.step();
  assert.deepEqual([...cpu.memory.slice(144, 146)], [0xf4, 0xd5]);
});

test('PACK and CVB convert zoned label digits with a dynamic length', () => {
  const cpu = new Machine(assemble(' EX 1,8\n CVB 4,128\n PACK 128(8),160(1)'));
  cpu.memory.set([0xf1, 0xf2, 0xf3], 160);
  cpu.regs[1] = 2;
  cpu.step();
  assert.deepEqual([...cpu.memory.slice(128,136)], [0,0,0,0,0,0,0x12,0x3f]);
  cpu.step();
  assert.equal(cpu.regs[4], 123);
});

import { literal, list } from './imp-builtins.mjs';
test('IMP packed characters and numeric literals preserve their bits', () => {
  assert.equal(literal("M'CNOP'").value, 0x434e4f50);
  assert.equal(literal("M''''").value, 39);
  assert.equal(literal("M'ABCDE'"), undefined);
  assert.equal(literal("X'80000000'").value, -2147483648);
  assert.equal(literal("K'77'").value, 63);
  assert.equal(literal("B'1001'").value, 9);
  assert.equal(literal("X'GG'"), undefined);
  assert.equal(literal('0.5').real, 0x4080000000000000n);
});
test('IMP array data handles repeats, continuation, signed words and fixed strings', () => {
  assert.equal(list("M'AB',\n-1(2);", 4).data.toString('hex'), '00004142ffffffffffffffff');
  assert.equal(list('65535,-2', 2).data.toString('hex'), 'fffffffe');
  assert.equal(list("'AB'(2)", -3).data.toString('hex'), '0241420002414200');
  assert.equal(list('256', 1), undefined);
  assert.equal(list('1(0)', 1), undefined);
});

import { analyse } from './imp-semantics.mjs';
test('IMP lexical lookup, label fixups and displacement checks', () => {
  const records = [
    [1,12], [2,7,1,1,3,1,1], [3,9,3,4,1,2,2,2], [4,7,1,1,3,1,1],
    [5,24,3,2,71,15,1,2,1,42,2], [6,4,42], [7,24,3,1,7,15,15],
    [8,8,5], [9,8,1],
  ].map(record => ({record}));
  const model = analyse(records, ['', 'X', 'SUB']);
  assert.equal(model.variable(records[1].scope,1).B,9);
  assert.equal(model.variable(records[4].scope,1).B,8);
  assert.deepEqual(model.resolve(records[4],7),{B:10,D:4,p:10});
  const operand = record => model.resolve({...records[4], record},0);
  assert.equal(operand([1,1,2,4]).D,60);
  assert.equal(operand([3,1,8]).D,8);
  assert.throws(()=>operand([1,1,1,4032]),/range/);
  assert.throws(()=>operand([2,1,43]),/label/);
  assert.throws(()=>operand([1,2,3]),/unbound/);
});

import { compileSubset, encode } from './imp-subset.mjs';
test('IMP subset translates indexing, arithmetic, guarded calls and loops', () => {
  const slots = {I:512,TOTAL:516,OUT:520};
  const {requests,pc}=compileSubset([
    'TOTAL=0',
    '%CYCLE I=1,1,4',
    'OUT(I)=I*2+1',
    'TOTAL=TOTAL+OUT(I) %UNLESS I=2',
    '%REPEAT',
    '%IF TOTAL=19 %AND I>4 %THEN SAVE(TOTAL,1) %ELSE TOTAL=0',
  ], {
    slot(name){ return {B:0,D:slots[name],size:4}; },
    call(name,emit,n){
      assert.equal(name,'SAVE');
      assert.equal(n,2);
      emit(0x45,6,0,0,800);
    },
  });
  const cpu=new Machine({bytes:Uint8Array.from(requests.flatMap(encode)),codeEnd:pc});
  cpu.memory.set([0x50,0x10,0x03,0x00,0x07,0xf6],800);
  while(!cpu.done && cpu.steps<500)cpu.step();
  assert.ok(cpu.done);
  assert.equal(new DataView(cpu.memory.buffer).getInt32(768),19);
  assert.equal(new DataView(cpu.memory.buffer).getInt32(536),9);
});
test('IMP subset fails on missing destinations or incomplete control flow',()=>{
  assert.throws(()=>compileSubset(['->MISSING'],{}),/MISSING/);
  assert.throws(()=>compileSubset(['%CYCLE'],{}));
});

test('IMP dispatch checks both switch bounds and runs pre- and post-test loops', () => {
  const { requests, pc } = compileSubset([
    '->CHOICE(I)',
    'OK:%WHILE I<3 %CYCLE',
    'I=I+1',
    '%REPEAT',
    '%UNTIL I=3 %CYCLE',
    'I=I+1',
    '%IF I=4 %THEN %START',
    'INTEGER(768)=I',
    '%FINISH %ELSE %START',
    'INTEGER(768)=0',
    '%FINISH',
    'I=I-1',
    '%REPEAT',
  ], {
    slot: () => ({ B: 0, D: 512, size: 4 }),
    switches: { CHOICE: { 1: 'OK' } },
    external: { UNSUPPORTED: 900 },
  });
  for (const index of [-1, 0, 1, 2]) {
    const cpu = new Machine({ bytes: Uint8Array.from(requests.flatMap(encode)), codeEnd: pc });
    const memory = new DataView(cpu.memory.buffer);
    memory.setInt32(512, index);
    while (!cpu.done && cpu.pc !== 900 && cpu.steps < 200) cpu.step();
    assert.equal(cpu.pc, index === 1 ? pc : 900);
    assert.equal(memory.getInt32(768), index === 1 ? 4 : 0);
  }
});

test('System 4 XR sets the logical condition code', () => {
  const cpu = new Machine({ bytes: Uint8Array.of(0x17, 0x12, 0x17, 0x11), codeEnd: 4 });
  cpu.regs[1] = 23;
  cpu.regs[2] = 5;
  cpu.step();
  assert.equal(cpu.regs[1], 18);
  assert.equal(cpu.cc, 1);
  cpu.step();
  assert.equal(cpu.regs[1], 0);
  assert.equal(cpu.cc, 0);
});

import { prepareControl, fixControl, vectors } from './imp-control.mjs';

test('IMP section branches use final offsets and reject chains ending in a trap', () => {
  const names = ['', 'COMPARE', 'PNAME'];
  for (const callee of [2, 1]) {
    const rows = [
      [1, 12],
      [2, 9, 1, 1, 1, 2, 1, 2],
      [3, 1, 4, 2, 1, 8, 4],
      [4, 4, 8],
      [5, 1, 4, 2, 1, 9, 4],
      [6, 4, 9],
      [7, 1, 8, 1, 4, callee, 2, 2, 2, 2, 4],
      [8, 8, 2],
      [9, 8, 1],
    ];
    const seed = rows.map(record => ({ record }));
    const model = analyse(seed, names, { layoutOnly: true });
    const records = rows.map(record => ({ record, dispatch: { status: 'OTHER' } }));
    prepareControl(records, seed, model, names);
    analyse(records, names, { native: true });
    const counts = fixControl(records);
    if (callee === 2) {
      assert.deepEqual(counts, { branch: 2, call: 1 });
      assert.deepEqual(records[2].ops, [[0x47, 15, 0, 10, 4]]);
      assert.deepEqual(records[4].ops, [[0x47, 15, 0, 10, 8]]);
      assert.deepEqual(records[6].ops, [[0x45, 15, 0, 12, vectors.PNAME]]);
    } else {
      assert.deepEqual(counts, {});
      for (const i of [2, 4, 6]) assert.equal(records[i].kind, 'gap');
    }
  }
});

test('IMP shifts bind more tightly than multiplication in the archived hexadecimal scanner', () => {
  const { requests, pc } = compileSubset(['S=S<<4+I&15+9*I>>6'], {
    slot: (name) => ({ B: 0, D: name === 'I' ? 512 : 516, size: 4 }),
  });
  const cpu = new Machine({ bytes: Uint8Array.from(requests.flatMap(encode)), codeEnd: pc });
  const data = new DataView(cpu.memory.buffer);
  for (const digit of '01ABCDEF') {
    data.setInt32(512, digit.charCodeAt(0));
    cpu.pc = 0;
    while (!cpu.done && cpu.steps < 500) cpu.step();
    assert.ok(cpu.done);
  }
  assert.equal(data.getUint32(516), 0x01abcdef);
});

test('XC clears a field and reports whether any result byte is nonzero', () => {
  const cpu = new Machine(assemble(' XC 256(4),260\n XC 256(4),256'));
  cpu.memory.set([0xff, 0, 0x33, 0, 0xff, 0x81, 0x33, 0], 256);
  cpu.step();
  assert.deepEqual([...cpu.memory.slice(256, 260)], [0, 0x81, 0, 0]);
  assert.equal(cpu.cc, 1);
  cpu.step();
  assert.deepEqual([...cpu.memory.slice(256, 260)], [0, 0, 0, 0]);
  assert.equal(cpu.cc, 0);
});

test('System 4 long hexadecimal conversion, comparison and cancellation', () => {
  const cpu = new Machine(assemble(` SDR 0,0
 AD 0,512
 STD 0,528
 LD 2,520
 CDR 0,2
 ADR 0,2
 SD 0,520
 CD 0,520
 LDR 4,0
 AW 4,520`));
  const v = new DataView(cpu.memory.buffer);
  v.setBigUint64(512, 0x4e00000000000001n);
  v.setBigUint64(520, 0xc110000000000000n);
  for (let i = 0; i < 5; i++) cpu.step();
  assert.equal(v.getBigUint64(528), 0x4110000000000000n);
  assert.equal(cpu.cc, 2);
  cpu.step();
  assert.equal(cpu.fp[0], 0n);
  assert.equal(cpu.cc, 0);
  while (!cpu.done) cpu.step();
  assert.equal(cpu.fp[0], 0x4110000000000000n);
  assert.equal(cpu.fp[2], 0n);
  assert.throws(() => new Machine(assemble(' LD 1,512')).step(), /floating-point register/);
});

test('MD and DD normalise long hexadecimal fractions and preserve CC', () => {
  const cpu = new Machine(assemble(' LD 0,512\n MD 0,520\n DD 0,520\n DD 0,528\n DD 0,536'));
  const v = new DataView(cpu.memory.buffer);
  v.setBigUint64(512, 0x4110000000000000n);
  v.setBigUint64(520, 0xc080000000000000n);
  v.setBigUint64(528, 0x4130000000000000n);
  cpu.cc = 3;
  for (const result of [0x4110000000000000n, 0xc080000000000000n, 0x4110000000000000n, 0x4055555555555555n]) {
    cpu.step();
    assert.equal(cpu.fp[0], result);
    assert.equal(cpu.cc, 3);
  }
  assert.throws(() => cpu.step(), /division by zero/);
});

test('MVN copies numeric nibbles and preserves the zone and CC', () => {
  const cpu = new Machine(assemble(' MVN 128(3),160'));
  cpu.memory.set([0x12, 0xab, 0xff], 128);
  cpu.memory.set([0xeb, 0xc3, 0x40], 160);
  cpu.cc = 2;
  cpu.step();
  assert.deepEqual([...cpu.memory.slice(128, 131)], [0x1b, 0xa3, 0xf0]);
  assert.equal(cpu.cc, 2);
});

test('Memory multiply and divide share signed pair semantics with MR and DR', () => {
  const program = assemble(' M 2,64\n D 2,68');
  const m = new Machine({ bytes: program.bytes, codeEnd: 8 });
  const v = new DataView(m.memory.buffer);
  v.setInt32(64, 11);
  v.setInt32(68, 4);
  m.regs[3] = -7;
  m.cc = 3;
  m.step();
  assert.deepEqual([...m.regs.slice(2, 4)], [-1, -77]);
  m.step();
  assert.deepEqual([...m.regs.slice(2, 4)], [-1, -19]);
  assert.equal(m.cc, 3);
  m.pc = 4;
  v.setInt32(68, 0);
  assert.throws(() => m.step(), /divisor/);
});

test('SLR distinguishes borrow, equality and positive difference, X reports zero', () => {
  const program = assemble(' SLR 1,2\n X 1,64');
  for (const [a, b, difference, cc] of [[0, 1, -1, 1], [5, 5, 0, 2], [-1, 1, -2, 3]]) {
    const m = new Machine({ bytes: program.bytes, codeEnd: 6 });
    m.regs[1] = a;
    m.regs[2] = b;
    m.step();
    assert.deepEqual([m.regs[1], m.cc], [difference, cc]);
    new DataView(m.memory.buffer).setInt32(64, difference);
    m.step();
    assert.deepEqual([m.regs[1], m.cc], [0, 0]);
  }
});

import { compile918, run918 } from './docs/imp-self.js';
import { frame as impFrame } from './docs/imp-object.js';

function finish918(program, stream) {
  const execution = run918(program, stream);
  let result;
  do { result = execution.next(); } while (!result.done);
  return result.value;
}

test('Self-compiled IMP 9/18 emits and runs the checksum for all 523 residues', () => {
  const program = compile918(examples.checksum);
  assert.match(program.log, /IMPS COMPILER RELEASE 9 VERSION 18/);
  assert.equal(program.count, 20);
  assert.equal(program.bytes.length, 248);
  const result = finish918(program, 'EXAMP002290QZ9');
  assert.equal(result.output, 'GF');
  assert.equal(result.reads, 14);
  assert.equal(result.divisions, 3);
  const view = new DataView(result.cpu.memory.buffer);
  assert.deepEqual(Array.from({length:8}, (_,i)=>view.getInt32(impFrame+76+4*i)),
    [14,57,3199,26552,402,121,5,6]);
  assert.throws(()=>finish918(program,'SHORT'), /End of input/);
  const seen = new Set();
  let seed = 523;
  for (let i=0;i<12000 && seen.size<523;i++) {
    let input = '';
    for(let j=0;j<14;j++) {
      seed = (Math.imul(seed,1664525)+1013904223)>>>0;
      input += (seed>>>16).toString(36).slice(-1).toUpperCase();
    }
    const expected = checkLetters(input);
    if(seen.has(expected)) continue;
    assert.equal(finish918(program,input).output,expected,input);
    seen.add(expected);
  }
  assert.equal(seen.size,523);
});

test('IMP 9/18 compiles edits, preserves registers across PRINTTEXT and rejects syntax errors', () => {
  const run = source => finish918(compile918(source)).output;
  assert.equal(run(examples.hello),'Hello, Swansea!');
  assert.equal(run(examples.squares),'Sum of squares = 385');
  assert.equal(run(examples.squares.replace('1,1,10','1,1,3')),'Sum of squares = 14');
  assert.throws(()=>compile918('%begin\nbad\n%endofprogram'),/FAULT|SYNTAX|UNDECLARED/);
});

import { rebuild918 } from './docs/imp-self.js';

test('Browser rebuild verifies the archive and executes the next generation', async () => {
  const source = readFileSync(new URL('docs/imp918s.txt',import.meta.url));
  await assert.rejects(rebuild918(source.subarray(1),async()=>{}), /digest mismatch/);
  let last = 0;
  const next = await rebuild918(source,async (steps,state)=>{
    assert.ok(state.line>0 && state.line<=9420);
    assert.ok(state.stack>0 && state.routine.length>0);
    if(steps===20000000) assert.equal(state.code,42708);
    assert.ok(steps>last);
    last = steps;
  });
  assert.ok(last>0 && last<next.steps);
  assert.equal(next.steps,47970365);
  assert.equal(next.count,9024);
  assert.equal(next.hash,'99e10f4f4ff08b5d22b4fd2c7b077a4ac6e5be86877c3a743ef6a572122729b9');
  assert.deepEqual(next.sizes,[102080,1256,0,7184,1528,112048]);
  assert.equal(next.links.length,87);
  const checksum = compile918(examples.checksum,next);
  assert.equal(finish918(checksum,'EXAMP002290QZ9').output,'GF');
  assert.equal(finish918(compile918(examples.squares,next)).output,'Sum of squares = 385');
});

import { arrayLocations } from './docs/imp-debug.js';
import { origin as impOrigin } from './docs/imp-object.js';

test('IMP listing, physical source positions and compiler symbol table follow edits', () => {
  const source = examples.squares.replaceAll('total','sum').replace('%cycle','\n    %cycle');
  const program = compile918(source);
  assert.match(program.log,/SUM = SUM \+ I\*I/);
  assert.match(program.log,/CODE\s+104 BYTES/);
  assert.equal(program.slots.get('SUM'),80);
  assert.equal(program.slots.has('TOTAL'),false);
  const hits = [];
  for (const {cpu} of run918(program)) {
    const line = program.addresses.get(cpu.pc - impOrigin);
    if (line) hits.push(line);
  }
  assert.equal(hits.filter(n=>n===6).length,10);
  assert.throws(()=>compile918('%begin\nbad\n%endofprogram'),
    e=>e instanceof Error && typeof e.log==="string" && /FAULT 16.*BAD/.test(e.log));
});

test('Constant array inspection follows relocated descriptors and statement locations', () => {
  const program = compile918(examples.checksum);
  assert.equal(program.addresses.get(54),17);
  const cpu = run918(program,'EXAMP002290QZ9').next().value.cpu;
  const arrays = arrayLocations(new DataView(cpu.memory.buffer),program.arrays);
  assert.equal(cpu.memory[arrays.get('EBCDIC(0:90)')+65],193);
  const at = arrays.get('LETTERS(0:22)');
  assert.equal(String.fromCharCode(...cpu.memory.slice(at,at+23)),'ABCDEFGHJKLMNPRSTUVWXYZ');
});

import { initialLoad, sampleDisc, decodeCommand } from './docs/ipl.js';

function coldMachine() {
  return new Machine({bytes:new Uint8Array(),codeEnd:0x2410},65536);
}
test('IPL fetches the second command from the newly read record and executes the loaded code',()=>{
  const cpu=coldMachine(), v=new DataView(cpu.memory.buffer);
  v.setUint32(72,0xffffffff);
  const load=initialLoad(cpu,sampleDisc(),0x120);
  load.next();
  load.next();
  assert.equal(v.getUint32(72),0);
  assert.equal(v.getBigUint64(0),0x0500000040000018n);
  load.next();
  assert.equal(v.getUint32(0),0x2400);
  assert.equal(v.getUint32(8),0xa5002400);
  assert.equal([...load].length,4);
  assert.equal(v.getBigUint64(88),0x2000001848010000n);
  assert.equal(cpu.pc,0x2400);
  for(let i=0;i<5;i++)cpu.step();
  assert.ok(cpu.done);
  assert.equal(v.getUint32(0x2410),42);
});
test('IPL refuses incomplete transfers and unsupported channel modes before entry',()=>{
  const cpu=coldMachine();
  assert.equal(decodeCommand(new DataView(cpu.memory.buffer),0).count,65536);
  for(const [offset,word,error] of [[4,1,/interrupt/],[8,0xa500fffc,/exceeds/],
    [12,0x80000008,/flag/],[16,0x77002408,/command/],[0,1,/entry/]]){
    const records=sampleDisc();
    new DataView(records[0].buffer).setUint32(offset,word);
    assert.throws(()=>[...initialLoad(cpu,records,0x120)],error);
  }
  assert.throws(()=>[...initialLoad(cpu,sampleDisc().slice(0,2),0x120)],/Missing/);
  assert.throws(()=>[...initialLoad(cpu,[new Uint8Array(23)],0x120)],/requires 24/);
  assert.equal(cpu.steps,0);
  assert.equal(cpu.pc,0);
});
test('long addition observes the exponent of zero and drops the alignment digit',()=>{
  const cpu=new Machine(assemble(' LD 0,512\n AW 0,520\n LTDR 2,0\n LD 0,528\n SD 0,536'));
  const v=new DataView(cpu.memory.buffer);
  v.setBigUint64(512,0x41a0000000000000n);
  v.setBigUint64(520,0x4e00000000000000n);
  v.setBigUint64(528,0x4110000000000000n);
  v.setBigUint64(536,0x40ffffffffffffffn);
  cpu.step();cpu.step();cpu.cc=0;cpu.step();
  assert.equal(cpu.fp[1],0x4e0000000000000an);
  assert.equal(cpu.cc,2);
  cpu.step();cpu.step();
  assert.equal(cpu.fp[0],0x3410000000000000n);
});
test('SLDA uses six count bits and preserves the sign on overflow',()=>{
  const cpu=new Machine(assemble(' SLDA 0,96\n SLDA 0,1\n SLDA 0,1'));
  cpu.regs[1]=3;
  cpu.step();
  assert.deepEqual([...cpu.regs.slice(0,2)],[3,0]);
  assert.equal(cpu.cc,2);
  cpu.regs[0]=0x40000000;
  cpu.step();
  assert.equal(cpu.regs[0],0);
  assert.equal(cpu.cc,3);
  cpu.regs[0]=-1;
  cpu.step();
  assert.equal(cpu.regs[0],-2);
  assert.equal(cpu.cc,1);
});

import { coldBoot, systemDisc, stop, newstart, deposit } from './docs/reloader.js';

function supervisorMachine() {
  return new Machine({ bytes: [], codeEnd: stop }, 65536);
}

test('SDV requires an attached controller and uses the base and displacement', () => {
  const cpu = new Machine(assemble(' SDV 32(3),0'));
  assert.deepEqual([...cpu.memory.slice(0,4)], [0x9c,0,0x30,0x20]);
  assert.throws(() => cpu.step(), /supervisor/);
  cpu.regs[3] = 256;
  cpu.startDevice = device => {
    assert.equal(device,0x120);
    return 2;
  };
  cpu.step();
  assert.equal(cpu.cc,2);
});

test('cold load runs both disc chains, enters NEWSTART and publishes the table addresses', () => {
  const cpu = supervisorMachine(), records = systemDisc();
  const v = new DataView(cpu.memory.buffer);
  cpu.memory.fill(0xff, deposit, deposit + 12);
  const transfers = [];
  for (const event of coldBoot(cpu,records)) {
    if (event.title.includes('SDV')) {
      assert.equal(v.getUint32(72),0x2440);
      assert.equal(v.getUint32(newstart),0);
      assert.deepEqual(cpu.memory.slice(0x2440,0x2460),records[1].slice(96));
    }
    if (event.title === 'Channel complete') transfers.push(v.getBigUint64(88));
    if (cpu.pc === newstart) {
      assert.deepEqual(cpu.memory.slice(newstart,newstart+64),Uint8Array.from([...records[2],...records[3]]));
      assert.equal(v.getUint32(deposit),0xffffffff);
    }
  }
  assert.deepEqual(transfers,[0x2000001048010000n,0x2000246048010000n]);
  assert.equal(cpu.steps,17);
  assert.equal(cpu.done,true);
  assert.equal(cpu.startDevice,undefined);
  assert.deepEqual([0,4,8].map(i=>v.getUint32(deposit+i)),[0x2834,0x2838,0x283c]);
});

test('a short chain, missing block or rejected SDV cannot enter the supervisor', () => {
  for (const fault of ['early','missing','device']) {
    const cpu=supervisorMachine(), records=systemDisc();
    if(fault==='early') records[1][116]=0; // clear chain flag on the first supervisor read
    if(fault==='missing') records.pop();
    assert.throws(()=>{
      for(const event of coldBoot(cpu,records,fault==='device'?0x121:0x120))
        assert.ok(cpu.pc<newstart,event.title);
    },fault==='missing'?/Missing data record 4/:/operator control/);
    assert.equal(cpu.startDevice,undefined);
    assert.equal(cpu.memory.slice(deposit,deposit+12).some(Boolean),false);
  }
});

import { StateMachine, flags } from './docs/states.js';
import { processDisc, processProgram, startProcess, locations } from './docs/process.js';

function processMachine() {
  return new StateMachine({bytes:[],codeEnd:processProgram.stop},65536);
}

test('PC saves the operand, SVC saves the next instruction and indirect PC restores P1',()=>{
  const code=assemble(' PC 12,6\n ORG 12\n PC 12,1\n ORG 32\n SVC 203');
  assert.deepEqual([...code.bytes.slice(0,4)],[0x82,6,0,12]);
  assert.deepEqual([...code.bytes.slice(32)],[10,203]);
  const cpu=new StateMachine(code);
  cpu.regs[0]=flags.svc;
  cpu.regs[2]=0x26000020;
  cpu.cc=1;
  cpu.step();
  assert.equal(cpu.state,1);
  assert.equal(cpu.cc,2);
  assert.equal(cpu.scratch[0x2a]>>>0,0x9000000c);
  cpu.step();
  assert.equal(cpu.state,3);
  assert.equal(cpu.pc,12);
  assert.equal(cpu.cc,1);
  assert.equal(cpu.regs[15],80);
  assert.equal(cpu.regs[1]&255,203);
  assert.equal(cpu.regs[2],0x66000022);
  assert.equal(cpu.regs[9]>>>29,3);
  cpu.step();
  assert.equal(cpu.state,1);
  assert.equal(cpu.pc,34);
  assert.equal(cpu.cc,2);
});

test('masked clock waits, machine check enters P4 and the pending flag survives',()=>{
  const cpu=new StateMachine(assemble(' LR 7,7\n LR 7,7\n ORG 32\n PC 32,1'));
  cpu.regs[10]=16;
  cpu.scratch[0x0e]=32;
  cpu.request(flags.clock);
  cpu.step();
  assert.equal(cpu.state,3);
  assert.equal(cpu.regs[3],flags.clock);
  cpu.regs[8]=flags.machine|flags.clock;
  cpu.request(flags.machine);
  cpu.step();
  assert.equal(cpu.state,4);
  assert.equal(cpu.regs[15],4);
  assert.equal(cpu.scratch[0x23],flags.clock);
  cpu.step();
  assert.equal(cpu.state,3);
  assert.equal(cpu.regs[15],72);
  assert.equal(cpu.pc,4);
  assert.equal(cpu.regs[3],0);
});

test('P1 privilege check suppresses a device operation and delivers weight 84',()=>{
  const cpu=new StateMachine(assemble(' PC 8,6\n SDV 288,0'));
  cpu.regs[0]=flags.privileged;
  cpu.regs[1]=0x400;
  cpu.regs[2]=4;
  cpu.startDevice=()=>assert.fail('privileged transfer');
  cpu.step();
  cpu.step();
  assert.equal(cpu.state,3);
  assert.equal(cpu.interruptWeight,84);
  assert.equal(cpu.regs[2]&0xffffff,8);
});

for(const clock of [false,true])test('one saved process resumes after SVC'+(clock?' with a simultaneous clock interrupt':''),()=>{
  const cpu=processMachine(),v=new DataView(cpu.memory.buffer);
  const states=[],weights=[];
  for(const event of startProcess(cpu)){
    if(clock && cpu.pc===0x3206)cpu.request(flags.clock);
    if(event.transition)states.push(cpu.state);
    if(cpu.interruptWeight!==undefined)weights.push(cpu.interruptWeight);
    if(cpu.pc===0x3208)assert.equal(cpu.regs[1],40);
  }
  assert.deepEqual(states,clock?[2,3,2,3,1,3,3,1,3]:[2,3,2,3,1,3,1,3]);
  assert.deepEqual(weights,clock?[72,80,80]:[80,80]);
  assert.equal(cpu.steps,clock?158:148);
  assert.equal(cpu.done,true);
  assert.equal(cpu.scratch[0x23],0);
  assert.equal(cpu.scratch[0x22]&0xffffff,0x3214);
  assert.equal(v.getUint32(locations.length),4);
  assert.equal(v.getUint32(locations.current),0x3200);
  assert.equal(v.getUint32(locations.queue),0);
  assert.equal(v.getUint32(locations.pid),1);
  assert.equal(v.getUint32(locations.result),42);
  assert.equal(v.getUint32(locations.ticks),Number(clock));
  assert.equal(cpu.bank(1)[1],42);
});

test('DISCSTART and CREATOR2 reject wrong volume, process or entry before P1',()=>{
  for(const offset of [0,7,11]){
    const records=processDisc(),cpu=processMachine();
    records[4][offset]^=1;
    assert.throws(()=>{
      for(const event of startProcess(cpu,records))assert.notEqual(cpu.state,1,event.title);
    },offset===0?/DISCSTART/:/CREATOR2/);
    assert.equal(cpu.memory[0x3200],0);
    assert.equal(cpu.startDevice,undefined);
  }
});

test('PROTECT halts on an unsupported recovery cause before queuing DISCSTART',()=>{
  const cpu=processMachine(),records=processDisc();
  records[3][locations.cause-0x2810]=0xff;
  assert.throws(()=>[...startProcess(cpu,records)],/CONTROL3/);
  assert.equal(new DataView(cpu.memory.buffer).getUint32(locations.queue),0);
  assert.equal(cpu.memory[0x3200],0);
});

test('the result comes from the restored disc bytes',()=>{
  const cpu=processMachine(),records=processDisc();
  assert.equal(records[4][21],40);
  records[4][21]=41;
  for(const event of startProcess(cpu,records)) {
    if(cpu.pc===0x3208)assert.equal(cpu.regs[1],41,event.title);
  }
  assert.equal(new DataView(cpu.memory.buffer).getUint32(locations.result),43);
});

import { ImpJob, archived } from './docs/paged-imp.js';

// A real PC instruction switches from physical P3 to virtual P1.
// P4 R4 points at the indirect PC used to retry a failed instruction.
function pagingFixture() {
  const cpu = new StateMachine(assemble(' PC 12,6\n ORG 12\n PC 12,1'),65536);
  const view = new DataView(cpu.memory.buffer);
  cpu.scratch[0]=256;
  cpu.scratch[4]=12;
  cpu.regs[1]=0x600;
  cpu.regs[2]=0;
  view.setUint32(256,512);
  const map=(page,frame)=>view.setUint32(512+page*4,0x80000000|(page<<12)|frame);
  return {cpu,view,map};
}

test('page tables check segment bounds, page numbers, presence and frame range',()=>{
  const {cpu,map}=pagingFixture();
  const mmu=cpu.paging;
  assert.throws(()=>mmu.translate(0x10000),/Segment limit/);
  assert.throws(()=>mmu.translate(0x1abc),/Page absent/);
  map(1,16);
  assert.throws(()=>mmu.translate(0x1000),/Frame outside/);
  map(1,0x2003);
  assert.throws(()=>mmu.translate(0x1000),/Page number/);
  map(1,5);
  assert.equal(mmu.translate(0x1abc),0x5abc);
});

test('eight associative cells promote a hit and evict the least recent translation',()=>{
  const {cpu,map}=pagingFixture();
  for(let i=0;i<9;i++)map(i,i+1);
  const mmu=cpu.paging;
  for(let i=0;i<8;i++)mmu.translate(i*4096);
  mmu.translate(10);
  mmu.translate(8*4096);
  assert.deepEqual([...mmu.cache.keys()],[2,3,4,5,6,7,0,8]);
  map(0,12);
  assert.equal(mmu.translate(10),4106);
  mmu.flush();
  assert.equal(mmu.translate(10),12*4096+10);
});

test('page turning rolls back a straddling MVC and restarts it across non-adjacent frames',()=>{
  const {cpu,map}=pagingFixture();
  map(0,6);
  cpu.memory.set(assemble(' MVC 4094(4,0),256(0)').bytes,0x6000);
  cpu.memory.set([11,22,33,44],0x6100);
  cpu.step();
  cpu.step();
  assert.equal(cpu.state,3);
  assert.equal(cpu.pc,12);
  assert.equal(cpu.scratch[5],0x1000);
  assert.equal(cpu.pageFault.entry,516);
  assert.equal(cpu.scratch[0x22]&0xffffff,0);
  assert.equal(cpu.scratch[0x23],0);
  assert.deepEqual([...cpu.memory.slice(0x6ffe,0x7000)],[0,0]);
  map(1,3);
  cpu.step();
  cpu.step();
  assert.equal(cpu.pc,6);
  assert.deepEqual([...cpu.memory.slice(0x6ffe,0x7000)],[11,22]);
  assert.deepEqual([...cpu.memory.slice(0x3000,0x3002)],[33,44]);
});

test('a page fault during LM restores modified registers before retry',()=>{
  const {cpu,map,view}=pagingFixture();
  map(0,6);
  cpu.memory.set(assemble(' LM 4,5,4092').bytes,0x6000);
  view.setUint32(0x6ffc,17);
  cpu.step();
  cpu.regs[4]=99;
  cpu.step();
  assert.equal(cpu.bank(1)[4],99);
  map(1,8);
  view.setUint32(0x8000,18);
  cpu.step();
  cpu.step();
  assert.deepEqual([...cpu.regs.slice(4,6)],[17,18]);
});

test('IMP 9/18 code runs through P2 page transfers, P1 Director and MINPERM',()=>{
  const job=new ImpJob(examples.squares);
  const faults=[];
  let director=false;
  for(const event of job.run()){
    if(job.cpu.pageFault)faults.push(job.cpu.pageFault.address>>>12);
    if(job.cpu.state===1&&job.inDirector)director=true;
  }
  assert.equal(job.cpu.done,true);
  assert.equal(job.cpu.state,3);
  assert.deepEqual(faults,[488,6,8,427,0]);
  assert.equal(director,true);
  assert.equal(job.services,2);
  assert.equal(job.output,'Sum of squares = 385');
  assert.throws(()=>job.cpu.paging.translate(0x10000),/Page absent/);
  const changed=new ImpJob(examples.squares.replace('1,1,10','1,1,3'));
  Array.from(changed.run());
  assert.equal(changed.output,'Sum of squares = 14');
});

test('Director reads 14 characters and writes both check letters via SVC',()=>{
  const input='EXAMP002290QZ9';
  const job=new ImpJob(examples.checksum,input);
  Array.from(job.run());
  assert.equal(job.output,checkLetters(input));
  assert.equal(job.services,16);
  assert.throws(()=>Array.from(new ImpJob(examples.checksum,'X').run()),/End of Director input/);
});

test('archived ERCS07 programs preserve the newline and numeric field widths',()=>{
  for(const [source,output] of [[archived.prstring,'HELLO\n'],[archived.writeint,'  1024\n -1024\n']]){
    const job=new ImpJob(source);
    Array.from(job.run());
    assert.equal(job.output,output);
    assert.equal(job.cpu.done,true);
  }
});

import {TimeShare} from './docs/timeshare.js';

function drain(system) {
  for(let i=0;i<20000;i++)if(!system.runSlice())return;
  assert.fail('Queue did not settle');
}

test('a one-instruction quantum preserves interrupted Director calls across eviction',()=>{
  const system=new TimeShare(1,4);
  const a=system.submit('sum',examples.squares);
  const b=system.submit('letters',examples.checksum,'EXAMP002290QZ9');
  assert.equal(system.runSlice(),a);
  assert.equal(system.runSlice(),b);
  for(let i=0;i<10000&&!b.director;i++)system.runSlice();
  assert.equal(b.director,true);
  system.control(b,'hold');
  const saved=b.instructions;
  drain(system);
  assert.equal(a.output,'Sum of squares = 385');
  assert.equal(b.instructions,saved);
  system.control(b,'resume');
  drain(system);
  assert.equal(b.output,'GF');
  for(const j of [a,b]){
    assert.equal(j.status,'finished',j.error);
    assert.ok(j.evictions&&j.writebacks&&j.clock);
  }
  assert.ok(system.frames.every(f=>!f));
});

test('cancel and exhausted input leave neighbouring jobs intact',async()=>{
  const system=new TimeShare(25,5);
  await assert.rejects(system.rebuild(new Uint8Array(12)));
  assert.equal(system.jobs.length,0);
  const cancelled=system.submit('cancel',examples.squares,'',true);
  const short=system.submit('short',examples.checksum,'X');
  const hello=system.submit('hello',examples.hello);
  system.runSlice();
  assert.ok(system.frames.some(f=>f?.job===cancelled));
  system.control(cancelled,'cancel');
  assert.ok(!system.frames.some(f=>f?.job===cancelled));
  drain(system);
  assert.equal(cancelled.status,'cancelled');
  assert.equal(short.status,'failed');
  assert.match(short.error,/stream exhausted/);
  assert.equal(hello.output,'Hello, Swansea!');
});

test('three paged compilers produce the same objects as flat IMP 9/18',()=>{
  const system=new TimeShare(512,24);
  const outputs={hello:'Hello, Swansea!',squares:'Sum of squares = 385',checksum:'GF'};
  for(const name of Object.keys(outputs))system.submit(name,examples[name],'EXAMP002290QZ9',true);
  drain(system);
  for(const j of system.jobs){
    assert.equal(j.status,'finished',j.error);
    assert.equal(j.output,outputs[j.name]);
    assert.ok(j.faults&&j.clock&&j.evictions);
    const flat=compile918(examples[j.name]);
    for(const key of ['sections','links','sizes','main'])assert.deepEqual(j.result[key],flat[key]);
  }
});

import {q,queue,queueBase,records,stride} from './docs/runq.js';
import {supervisor} from './docs/paged-imp.js';

test('LSP and SSP use word counts and transfer a range through a base register',()=>{
  const obj=assemble(' LSP 96(2),0(9)\n SSP 96(2),8(9)\n SSP 97(1),16(9)');
  assert.deepEqual([...obj.bytes.slice(0,12)],[0xd8,1,0,96,0x90,0,0xd0,1,0,96,0x90,8]);
  const cpu=new StateMachine(obj);
  const v=new DataView(cpu.memory.buffer);
  cpu.regs[9]=1280;
  v.setUint32(1280,0xffeeddcc);
  v.setUint32(1284,0x12345678);
  cpu.cc=2;
  cpu.step();
  assert.equal(cpu.bank(1)[0]>>>0,0xffeeddcc);
  cpu.step();
  cpu.step();
  assert.equal(v.getBigUint64(1288),0xffeeddcc12345678n);
  assert.equal(v.getUint32(1296),0x12345678);
  assert.equal(cpu.cc,2);
  const bad=new StateMachine(assemble(' SSP 96(1),257'));
  bad.regs[8]=flags.address;
  bad.step();
  assert.equal(bad.interruptWeight,92);
  assert.equal(bad.regs[10]>>>0,0xc0000006);
});

test('both scratchpad transfers trap before touching memory in restricted P1',()=>{
  for(const name of ['LSP','SSP']){
    const cpu=new StateMachine(assemble(' PC 10,6\n '+name+' 96(1),256'));
    cpu.regs[0]=flags.privileged;
    cpu.regs[1]=0x400;
    cpu.regs[2]=4;
    cpu.bank(1)[0]=42;
    cpu.step();
    cpu.step();
    assert.equal(cpu.interruptWeight,84);
    assert.equal(cpu.bank(1)[0],42);
    assert.equal(cpu.memory[259],0);
    assert.equal(cpu.regs[2]&0xffffff,10);
  }
});

test('P2 changes the links for hold, cancellation, resume and new arrivals',()=>{
  const sys=new TimeShare(30,8);
  assert.equal(sys.runSlice(),undefined);
  const add=()=>sys.submit('program',examples.squares);
  const a=add(),b=add(),c=add();
  assert.deepEqual(sys.runQueue,[1,2,3]);
  assert.equal(sys.runSlice(),a);
  assert.equal(sys.grant,20);
  assert.deepEqual(sys.runQueue,[2,3,1]);
  sys.control(c,'hold');
  sys.control(a,'hold');
  assert.deepEqual(sys.runQueue,[2]);
  assert.equal(sys.runSlice(),b);
  assert.equal(sys.grant,30);
  sys.control(b,'cancel');
  assert.equal(sys.runSlice(),undefined);
  const d=add();
  sys.control(c,'resume');
  sys.control(a,'resume');
  assert.deepEqual(sys.runQueue,[d.id,3,1]);
  assert.equal(sys.runSlice(),d);
  drain(sys);
  assert.deepEqual(sys.runQueue,[]);
  for(const label of ['CURRENT','HEAD','TAIL','OP'])
    assert.equal(new DataView(sys.cpu.memory.buffer).getUint32(q(label)),0);
});

test('guest P3 clock handler and P2 CPUGIVE switch contexts without host selection',()=>{
  const sys=new TimeShare(1,8);
  const a=sys.submit('first',examples.squares),b=sys.submit('second',examples.hello);
  const {cpu}=sys,v=new DataView(cpu.memory.buffer);
  assert.ok(queueBase+queue.bytes.length<=supervisor.st);
  assert.equal(records+28*stride,supervisor.pt);
  v.setBigUint64(a.record+88,0x4055555555555555n);
  v.setBigUint64(b.record+88,0x4011111111111111n);
  const seen=new Set(),step=cpu.step.bind(cpu);
  cpu.step=()=>{seen.add(cpu.state+'@'+cpu.pc);step()};
  assert.equal(sys.runSlice(),a);
  for(const addr of ['SWITCH3','OTHER'])assert.ok(seen.has('3@'+supervisor.k(addr)));
  assert.ok(seen.has('2@'+q('CPUGIVE')));
  assert.equal(v.getUint32(q('TIMELEFT')),0);
  assert.equal(v.getUint32(a.record+16)&0xffffff,0x3202);
  assert.equal(v.getBigUint64(a.record+88),0x4055555555555555n);
  assert.equal(cpu.pc,q('WAIT'));
  for(let i=0;i<100&&cpu.pc!==q('SELECTED');i++)step();
  assert.equal(cpu.pc,q('SELECTED'));
  assert.equal(v.getUint32(q('CURRENT')),b.record);
  assert.equal(cpu.fp[0],0x4011111111111111n);
  assert.equal(cpu.scratch[0x22]&0xffffff,0x3200);
  assert.equal(v.getUint32(q('TIMELEFT')),1);
});

test('P2 maps compiler page 16 once across successive dispatches',()=>{
  const sys=new TimeShare(1,5);
  const job=sys.submit('compiler',examples.squares,'',true);
  // Step a tiny probe from the compiler's ordinary page at the Director address.
  new DataView(sys.cpu.memory.buffer).setUint32(job.record+16,0x10000);
  job.memory.set(assemble(' LA 4,1\n LA 4,2').bytes,0x10000);
  sys.runSlice();
  sys.runSlice();
  assert.equal(job.faults,1);
  assert.equal(sys.cpu.bank(1)[4],2);
  assert.equal(sys.frames.filter(f=>f?.page===16).length,1);
  assert.equal(sys.frames.find(f=>f?.page===16).history,3);
});

test('COREMEM ages the bootstrap over eight unused slices and CORETAKE preserves dirty pages',()=>{
  const sys=new TimeShare(24,24);
  const job=sys.submit('sum',examples.squares,'',true);
  const bootstrap=()=>sys.frames.find(f=>f?.page===3);
  for(let i=0;i<8;i++){
    sys.runSlice();
    assert.equal(bootstrap()?.history,1<<i);
  }
  sys.runSlice();
  assert.equal(bootstrap(),undefined);
  assert.ok(job.pruned>0);
  const dirty=sys.frames.filter(f=>f?.dirty).length;
  assert.ok(dirty>0);
  const writes=job.writebacks;
  sys.control(job,'hold');
  assert.equal(job.writebacks,writes+dirty);
  assert.ok(sys.frames.every(f=>!f));
  sys.control(job,'resume');
  drain(sys);
  assert.equal(job.output,'Sum of squares = 385');
  assert.deepEqual(job.result.sections,compile918(examples.squares).sections);
});

test('guest P2 requests device transfers, evicts across jobs and only writes dirty frames',()=>{
  const sys=new TimeShare(100,5);
  const jobs=[sys.submit('letters',examples.checksum,'EXAMP002290QZ9'),sys.submit('sum',examples.squares)];
  const io=sys.cpu.startDevice,seen=new Set(),step=sys.cpu.step.bind(sys.cpu);
  let reads=0,writes=0;
  sys.cpu.startDevice=selector=>{
    assert.equal(sys.cpu.state,2);
    if(selector===289)reads++;
    else {
      assert.equal(selector,290);
      const v=new DataView(sys.cpu.memory.buffer);
      assert.equal(v.getUint8(v.getUint32(q('REQUEST'))+28),1);
      writes++;
    }
    return io(selector);
  };
  sys.cpu.step=()=>{if(sys.cpu.state===2)seen.add(sys.cpu.pc);step()};
  // A held job must keep its dirty pages. Exiting jobs can discard them.
  sys.runSlice();
  sys.control(jobs[0],'hold');
  sys.control(jobs[0],'resume');
  drain(sys);
  for(const name of ['PAGETURN2','TOCORE','FROMCORE','CORETAKE','COREMEM','MAPCORE','EVICT','TERMINATE','DISCARD'])
    assert.ok(seen.has(q(name)),name);
  assert.deepEqual(jobs.map(j=>j.output),['GF','Sum of squares = 385']);
  assert.equal(writes,jobs[0].writebacks+jobs[1].writebacks);
  assert.equal(reads,jobs[0].faults+jobs[1].faults);
  assert.ok(reads>writes&&writes>0);
});

test('a failed read does not publish a mapping or strand a frame',()=>{
  const sys=new TimeShare(10,4);
  const bad=sys.submit('read failure',examples.squares);
  const good=sys.submit('survivor',examples.hello);
  const io=sys.cpu.startDevice;
  sys.cpu.startDevice=()=>3;
  sys.runSlice();
  assert.match(bad.error,/Page transfer failed/);
  assert.ok(sys.frames.every(f=>!f));
  sys.cpu.startDevice=io;
  drain(sys);
  assert.equal(good.output,'Hello, Swansea!');
});

test('channel 2 wakes a blocked compiler while the other executes P1',()=>{
  const sys=new TimeShare(512,24,8),io=sys.storage;
  const a=sys.submit('squares',examples.squares,'',true);
  const b=sys.submit('letters',examples.checksum,'EXAMP002290QZ9',true);
  assert.equal(sys.runSlice(),a);
  assert.equal(a.waiting,true);
  assert.equal(a.clock,0);
  assert.deepEqual(sys.runQueue,[b.id]);
  assert.equal(sys.runSlice(),b);
  assert.deepEqual(sys.runQueue,[]);
  assert.equal(io.pending,2);
  assert.equal(io.interrupts,0);
  const cpu=sys.cpu,step=cpu.step.bind(cpu);
  let interrupts=0,overlap=false;
  cpu.step=()=>{
    if(cpu.state===3&&cpu.pc===supervisor.k('CHANNEL')){
      assert.equal(cpu.regs[15],16);
      interrupts++;
    }
    const other=cpu.state===1&&io.next?.waiting&&io.next.record!==new DataView(cpu.memory.buffer).getUint32(q('CURRENT'));
    step();
    if(other&&!cpu.pageFault)overlap=true;
  };
  drain(sys);
  assert.ok(overlap&&io.overlaps>0&&io.preemptions>0&&io.idle>0);
  assert.equal(interrupts,io.interrupts);
  assert.equal(interrupts,a.waits+b.waits);
  assert.equal(interrupts,a.faults+b.faults);
  assert.ok(io.hits&&io.discReads&&io.discWrites);
  assert.equal(io.resident+io.pending,0);
  assert.equal(a.output,'Sum of squares = 385');
  assert.equal(b.output,'GF');
  assert.deepEqual(a.result.sections,compile918(examples.squares).sections);
  assert.deepEqual(b.result.sections,compile918(examples.checksum).sections);
});

test('holding and cancelling outstanding reads cannot wake a reused process slot',()=>{
  const sys=new TimeShare(30,8,1);
  const a=sys.submit('cancel',examples.squares);
  const b=sys.submit('hold',examples.hello);
  sys.runSlice();
  sys.runSlice();
  const slot=a.record;
  sys.control(a,'cancel');
  sys.control(b,'hold');
  assert.equal(sys.storage.pending,0);
  assert.equal(sys.runSlice(),undefined);
  const c=sys.submit('reuse',examples.checksum,'EXAMP002290QZ9');
  assert.equal(slot,c.record);
  sys.control(b,'resume');
  drain(sys);
  assert.equal(b.output,'Hello, Swansea!');
  assert.equal(c.output,'GF');
  assert.equal(a.status,'cancelled');
  assert.equal(sys.storage.interrupts,b.faults+c.faults);
});

test('a single drum site can be reused without corrupting a completed read',()=>{
  const sys=new TimeShare(64,8,1);
  const a=sys.submit('sum',examples.squares),b=sys.submit('hello',examples.hello);
  const io=sys.storage;
  const data=new Uint8Array(4096).fill(77);
  io.write(a,4096,data);
  data.fill(88);
  io.start(a,4096,0);
  io.complete();
  io.write(b,4096,data);
  assert.equal(io.resident,1);
  assert.equal(io.discWrites,1);
  assert.equal(a.memory[4096],77);
  assert.equal(io.take(a)[0],77);
  io.release(b,true);
  assert.equal(b.memory[4096],88);
});

import {Director} from './docs/director.js';
import {Terminal,systemSources,systemCommands} from './docs/terminal.js';

test('file calls enter P3 through SVC 254 with the DSN in FPR0 and parameters at byte 12',()=>{
  const d=new Director(),cpu=d.cpu,step=cpu.step.bind(cpu);
  const services=[];
  cpu.step=()=>{
    step();
    if(cpu.interruptWeight!==80)return;
    assert.equal(cpu.state,3);
    const svc=cpu.regs[1]&255;
    assert.ok([253,254,80].includes(svc));
    if(svc!==254)return;
    services.push(Number(cpu.fp[0]>>48n));
    if(services.at(-1)===162)assert.equal(cpu.fp[1]&0xffffffffn,0x03494d50n);
  };
  d.write('IMP','first');
  assert.equal(d.read('imp'),'first');
  assert.deepEqual(d.files(),['IMP']);
  assert.deepEqual(services,[162,169,170,169,170,173]);
  assert.equal(d.command('IM'),undefined);
  assert.equal(d.command('IMP'),'IMP');
});

test('Director enforces connected-file flags, lengths and unshared access',()=>{
  const d=new Director();
  assert.equal(d.call(162,'ONE'),0);
  assert.equal(d.call(162,'ONE'),3);
  assert.equal(d.call(169,'ONE','',7),1);
  assert.equal(d.call(169,'ONE'),0);
  assert.equal(d.call(169,'ONE'),5);
  assert.equal(d.call(163,'ONE'),3);
  assert.equal(d.call(164,'ONE','NEXT'),3);
  // Altering the connection window in read mode must leave the file unchanged.
  d.system.transfer(d.process,32*65536+3,Uint8Array.of(3),true);
  assert.equal(d.call(170,'ONE'),0);
  assert.equal(d.read('ONE'),'');
  assert.equal(d.call(170,'ONE'),2);
  d.write('TWO','second');
  assert.equal(d.call(164,'ONE','TWO'),4);
  assert.equal(d.call(164,'ONE','NEXT'),0);
  assert.equal(d.call(163,'NEXT'),0);
  assert.deepEqual(d.files(),['TWO']);
  assert.throws(()=>d.write('TOOLONG99','x'),/eight/);
  assert.throws(()=>d.write('TWO','x'.repeat(458749)),/segment/);
  assert.equal(d.read('TWO'),'second');
});

test('terminal login, compile-only, reload and independent paged execution',async()=>{
  const t=new Terminal();
  await t.line('GUEST1');
  assert.equal(await t.line('wrong'),'INVALID PASSWORD');
  assert.equal(t.phase,'name');
  await t.line('guest1');
  assert.match(await t.line('DEMO'),/PROCESS STARTED/);
  await t.line('new maths');
  for(const line of examples.squares.trim().split('\n'))await t.line(line);
  await t.line('.END');
  assert.match(await t.line('imp maths,mathobj'),/9 STATEMENTS/);
  assert.equal(t.last.output,'');
  assert.ok(t.last.waits>0);
  assert.equal(t.last.result,undefined);
  assert.deepEqual(t.director.library('MATHOBJ').sections,compile918(examples.squares).sections);
  await t.line('DESTROY MATHS');
  await t.line('LOGOFF');
  const session=new Terminal(t.snapshot());
  await session.line('GUEST1');
  await session.line('DEMO');
  assert.equal(await session.line('run mathobj'),'Sum of squares = 385');
  assert.deepEqual(session.system.jobs,[session.director.process,session.last]);
  assert.equal(session.director.process.status,'input');
  const jobs=await session.line('jobs');
  assert.match(jobs,/1 +TERMINAL +input wait/);
  assert.match(jobs,/2 +MATHOBJ +finished/);
  assert.equal(session.last.result,undefined);
  assert.ok(session.last.waits>0);
});

test('an unsuccessful edit or compilation preserves the previous program',async()=>{
  const t=new Terminal();
  for(const cmd of ['GUEST1','DEMO','IMP CHECK,KEY','EDIT CHECK'])await t.line(cmd);
  assert.equal(t.draft,examples.checksum);
  await t.line('.CANCEL');
  assert.equal(await t.line('LIST CHECK'),examples.checksum);
  for(const cmd of ['EDIT CHECK','%begin','bad','%endofprogram','.END'])await t.line(cmd);
  await assert.rejects(t.line('IMP CHECK,KEY'),/FAULT|SYNTAX|UNDECLARED/);
  assert.equal(await t.line('RUN KEY EXAMP002290QZ9'),'GF');
  await assert.rejects(t.line('IMP SUM,CHECK'),/overwrite/);
  await assert.rejects(t.line('RUN SUM'),/object/);
});

test('terminal sleeps at its saved counter and competes with IMP on the same CPU',()=>{
  const sys=new TimeShare(64,5,4);
  const d=new Director(sys),tty=d.process,cpu=sys.cpu;
  assert.equal(d.cpu,cpu);
  const record=tty.record,view=new DataView(cpu.memory.buffer);
  const parked=()=>{
    assert.equal(tty.status,'input');
    assert.equal(tty.record,record);
    assert.equal(view.getUint8(record+125),3);
    assert.equal(view.getUint32(record+16)&0xffffff,2);
    assert.ok(!sys.runQueue.includes(tty.id));
  };
  parked();
  const before=tty.instructions;
  assert.equal(sys.runSlice(),undefined);
  assert.equal(tty.instructions,before);
  const child=sys.submit('squares',examples.squares,'',true);
  let service=false,returned=false;
  const step=cpu.step.bind(cpu);
  cpu.step=()=>{
    if(cpu.state===1&&cpu.pc===0x10000&&view.getUint32(q('CURRENT'))===record){
      service=true;
      assert.equal(cpu.memory[supervisor.k('ACTIVE')],1);
    }
    step();
    if(service&&cpu.state===1&&cpu.pc<1024&&view.getUint32(q('CURRENT'))===record){
      returned=true;
      assert.equal(cpu.memory[supervisor.k('ACTIVE')],0);
    }
  };
  assert.deepEqual(d.parse('rUn\tTEST MiXeD 23'),{action:'RUN',arg:'TEST MiXeD 23'});
  assert.ok(child.instructions>0);
  const payload='S'+'ABcd'.repeat(3500);
  d.write('MULTI',payload);
  assert.ok(service&&returned);
  assert.ok(tty.clock&&tty.waits&&tty.evictions);
  assert.equal(child.status,'ready');
  parked();
  const slept=tty.instructions;
  drain(sys);
  assert.equal(tty.instructions,slept);
  assert.ok(sys.storage.overlaps>0);
  assert.equal(child.output,'Sum of squares = 385');
  assert.equal(d.read('MULTI'),payload);
  parked();
  assert.equal(sys.jobs.length,2);
});

test('a one-instruction grant preserves terminal calls across simultaneous clocks',()=>{
  const sys=new TimeShare(1,6),d=new Director(sys);
  assert.equal(d.command('abcdefghij'),undefined);
  assert.equal(d.command('files'),'FILES');
  assert.deepEqual(d.listing(),[]);
  d.write('T','survives');
  assert.equal(d.read('T'),'survives');
  assert.ok(d.process.clock>100);
  assert.equal(d.process.status,'input');
  assert.equal(sys.runSlice(),undefined);
});

test('ordinary application records cannot invoke terminal-only supervisor calls',()=>{
  for(const svc of [253,254]){
    const sys=new TimeShare(32,8);
    const job=sys.submit('probe',examples.hello);
    job.memory.set(assemble(' SVC '+svc).bytes,0x3200);
    drain(sys);
    assert.equal(job.status,'failed');
    assert.match(job.error,/Supervisor request rejected/);
  }
});

test('resident BCI enters IMP and issues compile and load requests through Director',async()=>{
  const t=new Terminal(),d=t.director,cpu=d.cpu;
  await t.line('GUEST1');
  await t.line('DEMO');
  let entries=0;
  const requests=[],step=cpu.step.bind(cpu);
  cpu.step=()=>{
    const entering=cpu.state===1 && cpu.pc===impOrigin+externalLoader.symbols.get('MAIN') && !t.active;
    if(cpu.state===1 && cpu.pc===0x10000){
      const service=Number(cpu.fp[0]>>48n);
      if(service===240||service===241)requests.push(service);
    }
    step();
    if(entering && cpu.state===1)entries++;
  };
  assert.match(await t.line('iMp( sum , ABCDEFGH )'),/9 STATEMENTS/);
  assert.equal(await t.line('run(abcdefgh)'),'Sum of squares = 385');
  assert.deepEqual(requests,[240,241]);
  assert.equal(entries,3); // IMP resumes inside its original call, then RUN and BUILD
  assert.equal(t.revision,1);
  assert.equal(d.interpret('run(ABCDEFGH,MiXeD (23))').input,'MiXeD (23)');
  assert.equal(d.interpret('RUN ABCDEFGH  x').input,' x');
  assert.equal(d.interpret('help()').job,0);
});

test('BCI validates operands before requesting a service and preserves the directory on errors',async()=>{
  const t=new Terminal(),d=t.director;
  await t.line('GUEST1');
  await t.line('DEMO');
  const before=t.snapshot();
  for(const line of ['IMP(SUM,sum)','IMP(SUM,X','IMP SUM,','DESTROY(SUM) extra',
    'RENAME(SUM,TOOLONG99)','RUN','RUN()','LIST@SUM','FILES(SUM)','DESTROY SUM,HELLO']){
    await assert.rejects(t.line(line),undefined,line);
  }
  assert.equal(t.system.jobs.length,1);
  assert.equal(t.revision,0);
  assert.equal(t.snapshot(),before);
  assert.equal(await t.line('rename(hello,h)'),'HELLO renamed H');
  assert.equal(d.calls.at(-1),164);
  await assert.rejects(t.line('RENAME(H,SUM)'),/exists/);
  assert.equal(await t.line('destroy(h)'),'H destroyed');
  assert.equal(d.calls.at(-1),163);
  assert.equal(t.revision,2);
  assert.deepEqual(d.files(),['CHECK','IMP918','SUM']);
});

import {loader as externalLoader} from './docs/linkage.js';
import {objectService} from './imp-lput.mjs';
import {image as compilerRuntime} from './docs/imp-self-image.js';

const greetingLibrary=`%externalroutine first
%printtext 'First'
%end
%externalroutine greet(%string(255) name)
%printtext 'Hello '
printstring(name)
%end
%endoffile`;

test('LPUT preserves both external offsets and the packed service matches its Usercode',()=>{
  const service=Buffer.from(objectService(),'base64');
  assert.deepEqual(Buffer.from(compilerRuntime.perm,'base64').subarray(2048,2048+service.length),service);
  const o=compile918(greetingLibrary);
  const entries=o.links.filter(l=>l.kind===11);
  assert.deepEqual(entries.map(l=>l.name),['FIRST','GREET']);
  assert.equal(entries[0].offset,0);
  assert.ok(entries[1].offset>0 && entries[1].offset<o.bytes.length);
});

test('BCI finds named routines across rename and reload and rejects ambiguous names',async()=>{
  let t=new Terminal();
  for(const s of ['GUEST1','DEMO','NEW LIB',...greetingLibrary.split('\n'),'.END','IMP(LIB,OBJ)'])await t.line(s);
  assert.equal(await t.line('first()'),'First');
  assert.equal(await t.line('greet(MiXeD, Ed)'),'Hello MiXeD, Ed');
  await t.line('RENAME OBJ,LIBRARY');
  t=new Terminal(t.snapshot());
  await t.line('guest1');
  await t.line('DEMO');
  assert.equal(await t.line('GREET(again)'),'Hello again');
  await assert.rejects(t.line('RUN LIBRARY'),/by name/);
  await t.line('IMP LIB,SECOND');
  await assert.rejects(t.line('GREET(A)'),/Ambiguous/);
  await t.line('DESTROY LIBRARY');
  assert.equal(await t.line('GREET(B)'),'Hello B');
  await t.line('IMP SUM,SECOND');
  await assert.rejects(t.line('GREET(C)'),/Unknown command/);
});

test('static and dynamic imports load a second module once and call it twice under paging',()=>{
  const lib=compile918(greetingLibrary);
  for(const mode of ['external','dynamic']){
    const main=compile918(`%begin
%${mode}routinespec greet(%string(255) s)
greet("One")
greet("Two")
%endofprogram`);
    const sys=new TimeShare(32,7,4);
    const job=sys.submit(mode,{...main,libraries:[lib]});
    const cpu=sys.cpu,step=cpu.step.bind(cpu),trace=[];
    const marks=new Map(['MAIN','BIND','INSTALL'].map(s=>[impOrigin+externalLoader.symbols.get(s),s]));
    marks.set(impOrigin+externalLoader.symbols.get('COPY'),'copy');
    cpu.step=()=>{
      const mark=cpu.state===1&&marks.get(cpu.pc);
      step();
      if(mark&&!cpu.pageFault&&trace.at(-1)!==mark)trace.push(mark);
    };
    drain(sys);
    assert.equal(job.output,'Hello OneHello Two',job.error);
    assert.ok(job.waits>0 && job.evictions>0);
    assert.deepEqual(trace,mode==='dynamic'?['copy','MAIN','BIND','copy','INSTALL']:['copy','MAIN']);
  }
});

test('missing dynamic routine fails only if invoked',()=>{
  for(const call of [false,true]){
    const program=compile918('%begin\n%dynamicroutinespec absent\n'+(call?'absent':'%printtext \'OK\'')+'\n%endofprogram');
    const sys=new TimeShare(64,10);
    const j=sys.submit('test',{...program,libraries:[]});
    drain(sys);
    if(call)assert.match(j.error,/Unresolved dynamic/);
    else assert.equal(j.output,'OK');
  }
});

test('RUN resolves a stored dynamic import after the calling program was compiled',async()=>{
  const t=new Terminal();
  for(const line of ['GUEST1','DEMO','NEW MAIN','%begin',
    '%dynamicroutinespec greet(%string(255) s)','greet("One")','greet("Two")',
    '%endofprogram','.END','IMP(MAIN,APP)'])await t.line(line);
  await assert.rejects(t.line('RUN APP'),/Unresolved dynamic/);
  for(const line of ['NEW LIB',...greetingLibrary.split('\n'),'.END','IMP LIB,OBJ'])await t.line(line);
  assert.equal(await t.line('RUN APP'),'Hello OneHello Two');
  assert.equal(await t.line('GREET('+'z'.repeat(255)+')'),'Hello '+'z'.repeat(255));
  await assert.rejects(t.line('GREET('+'z'.repeat(256)+')'),/255/);
});

import { commandStart } from './docs/linkage.js';

test('resident commands reuse bound code across other commands and evictions',async()=>{
  const t=new Terminal();
  for(const s of ['GUEST1','DEMO','NEW LIB',...greetingLibrary.split('\n'),'.END','IMP LIB,OBJ'])await t.line(s);
  const tty=t.director.process,record=tty.record,jobs=t.system.jobs.length;
  const cpu=t.system.cpu,step=cpu.step.bind(cpu);
  const seen=[];
  const markers=new Map(['MAIN','BIND','INSTALL'].map(k=>[commandStart+externalLoader.symbols.get(k),k]));
  cpu.step=()=>{
    const mark=cpu.state===1&&markers.get(cpu.pc);
    step();
    if(mark&&!cpu.pageFault){
      assert.equal(new DataView(cpu.memory.buffer).getUint32(q('CURRENT')),record);
      seen.push(mark);
    }
  };
  assert.equal(await t.line('GREET(Edinburgh)'),'Hello Edinburgh');
  assert.deepEqual(seen,['MAIN','BIND','INSTALL']);
  const evictions=tty.evictions;
  assert.equal(await t.line('FIRST()'),'First');
  await t.line('FILES');
  assert.ok(tty.evictions>evictions);
  const calls=t.director.calls.length;
  assert.equal(await t.line('greet(Again)'),'Hello Again');
  assert.deepEqual(seen,['MAIN','BIND','INSTALL','MAIN']);
  assert.deepEqual(t.director.calls.slice(calls),[242]);
  assert.equal(t.last,tty);
  assert.equal(t.system.jobs.length,jobs);
  assert.equal(tty.record,record);
  assert.equal(tty.status,'input');
  for(const s of ['EDIT LIB',...greetingLibrary.replace('Hello ','Hi ').split('\n'),'.END','IMP LIB,OBJ'])await t.line(s);
  assert.equal(await t.line('GREET(new)'),'Hi new');
  assert.deepEqual(seen.slice(-3),['MAIN','BIND','INSTALL']);
  for(const s of ['LOGOFF','guest1','DEMO'])await t.line(s);
  assert.equal(await t.line('GREET(back)'),'Hi back');
  assert.equal(seen.filter(s=>s==='BIND').length,3);
});

test('a failed or stopped resident routine returns to the same terminal with files intact',async()=>{
  const t=new Terminal();
  for(const s of ['GUEST1','DEMO','NEW LIB','%externalroutine bad','integer(8192)=0','%end',
    '%externalroutine slow','1: ->1','%end','%externalroutine fail','%dynamicroutinespec gone',
    'gone','%end',...greetingLibrary.split('\n'),'.END','IMP LIB,OBJ'])await t.line(s);
  const tty=t.director.process,record=tty.record,volume=t.snapshot();
  await assert.rejects(t.line('BAD()'),/overwrite terminal memory/);
  await assert.rejects(t.line('FAIL()'),/Unresolved dynamic routine/);
  const running=t.line('SLOW()');
  assert.equal(t.active,tty);
  t.stop();
  await assert.rejects(running,/Command stopped/);
  assert.equal(tty.record,record);
  assert.equal(tty.status,'input');
  assert.equal(t.snapshot(),volume);
  assert.equal(await t.line('GREET(after)'),'Hello after');
  assert.equal(t.system.jobs.length,2);
  assert.equal(t.system.storage.pending,0);
});

import {fileCommands} from './docs/file-commands.js';
import {bciSource} from './docs/bci.js';

test('IMP file commands use real external entries and return through Director in job 1',async()=>{
  const expected=['DESTROY','EDIT','FILES','IMP','LIBRARY','LIST','LOADOBJ','NEW','RENAME','RUN','SAVE'];
  assert.deepEqual(compile918(fileCommands).links.filter(l=>l.kind===11).map(l=>l.name).sort(),expected);
  assert.deepEqual(compile918(bciSource).links.filter(l=>l.kind===12&&!l.name.includes('#')).map(l=>l.name).sort(),['BUILD',...expected]);
  const t=new Terminal('[]'),d=t.director,tty=d.process;
  await t.line('guest1');
  await t.line('DEMO');
  const cpu=d.cpu,step=cpu.step.bind(cpu),services=[];
  cpu.step=()=>{
    if(cpu.state===1&&cpu.pc===0x10000){
      assert.equal(new DataView(cpu.memory.buffer).getUint32(q('CURRENT')),tty.record);
      services.push(Number(cpu.fp[0]>>48n));
    }
    step();
  };
  // These host helpers are available for the loader and browser storage only.
  for(const key of ['read','write','files','listing','call'])d[key]=()=>assert.fail(key);
  assert.equal(await t.line('FILES'),'No files');
  await t.line('NEW(ABCDEFGH)');
  const source='Ab'.repeat(7999);
  await t.line(source);
  assert.equal(await t.line('.END'),'ABCDEFGH saved');
  assert.equal(await t.line('LIST ABCDEFGH'),source+'\n');
  await t.line('EDIT ABCDEFGH');
  assert.equal(t.draft,source+'\n');
  await t.line('.CANCEL');
  assert.equal(await t.line('RENAME(ABCDEFGH,A)'),'ABCDEFGH renamed A');
  assert.equal(await t.line('DESTROY A'),'A destroyed');
  assert.deepEqual(services,[173,173,162,169,170,169,170,169,170,164,163]);
  assert.deepEqual(d.calls,services);
  assert.equal(t.revision,3);
  assert.equal(tty.status,'input');
  assert.equal(t.system.jobs.length,1);
});

test('FILES sorts names and reports types with one request, including a full directory', async()=>{
  const names=Array.from({length:80},(_,i)=>'F'+(79-i));
  const t=new Terminal(JSON.stringify(names.map(name=>[name,'Shello'])));
  await t.line('GUEST1');
  await t.line('DEMO');
  t.director.calls.length=0;
  const lines=(await t.line('FILES')).split('\n');
  assert.deepEqual(lines,names.sort().map(n=>n.padEnd(10)+'SOURCE    16 pages'));
  assert.deepEqual(t.director.calls,[173]);
  await assert.rejects(t.line('NEW F0'),/already exists/);
  await t.line('NEW EXTRA');
  await assert.rejects(t.line('.END'),/index full/);
  await t.line('.CANCEL');
  assert.equal(await t.line('LIST F0'),'hello');
  assert.equal(t.revision,0);
});

test('file commands disconnect object files on type errors and preserve source on failed edits',async()=>{
  const t=new Terminal();
  for(const line of ['GUEST1','DEMO','IMP SUM,OBJ'])await t.line(line);
  assert.match(await t.line('FILES'),/OBJ +OBJECT +16 pages/);
  await assert.rejects(t.line('EDIT OBJ'),/Source file required/);
  assert.deepEqual(t.director.calls.slice(-2),[169,170]);
  assert.equal(t.phase,'command');
  await assert.rejects(t.line('LIST ABSENT'),/File not found/);
  assert.equal(await t.line('LIST SUM'),examples.squares);
  assert.equal(await t.line('RUN OBJ'),'Sum of squares = 385');
});

test('resident IMP and RUN own file transfers and the child installs even a standalone object',async()=>{
  const t=new Terminal(),d=t.director,cpu=t.system.cpu,step=cpu.step.bind(cpu);
  for(const line of ['GUEST1','DEMO'])await t.line(line);
  for(const key of ['files','read','write','listing','call','saveObject'])d[key]=()=>assert.fail(key);
  d.calls.length=0;
  let copies=0;
  cpu.step=()=>{
    const copying=cpu.state===1 && t.active?.name==='ABCDEFGH' &&
      cpu.pc===impOrigin+externalLoader.symbols.get('COPY');
    step();
    if(copying&&!cpu.pageFault)copies++;
  };
  assert.match(await t.line('IMP(SUM,ABCDEFGH)'),/9 STATEMENTS/);
  assert.deepEqual(d.calls,[173,169,170,169,170,240,173,162,169,170]);
  assert.equal(t.last.result,undefined);
  const saved=compile918(examples.squares);
  assert.equal(await t.line('RUN ABCDEFGH'),'Sum of squares = 385');
  assert.deepEqual(d.calls.slice(-3),[169,170,241]);
  assert.equal(copies,saved.sections.reduce((sum,b,i)=>i===2?sum:sum+b.length,0));
  assert.equal(t.revision,1);
  assert.equal(t.system.jobs.length,3);
  assert.equal(d.process.status,'input');
});

test('guest rejects invalid compiler and loader inputs before requesting a child',async()=>{
  const t=new Terminal(),d=t.director;
  for(const line of ['guest1','DEMO','NEW LIB',...greetingLibrary.split('\n'),'.END','IMP LIB,LIBRARY'])await t.line(line);
  const count=t.system.jobs.length,revision=t.revision;
  d.calls.length=0;
  await assert.rejects(t.line('IMP MISSING,TEST'),/File not found/);
  await assert.rejects(t.line('IMP SUM,HELLO'),/overwrite/);
  await assert.rejects(t.line('IMP LIBRARY,TEST'),/Source file required/);
  await assert.rejects(t.line('RUN SUM'),/object/);
  await assert.rejects(t.line('RUN LIBRARY'),/by name/);
  assert.ok(!d.calls.includes(240)&&!d.calls.includes(241));
  assert.equal(t.system.jobs.length,count);
  assert.equal(t.revision,revision);
  assert.equal(await t.line('GREET(again)'),'Hello again');
  await t.line('IMP SUM,LIBRARY');
  await assert.rejects(t.line('GREET(stale)'),/Unknown command/);
  assert.equal(await t.line('RUN LIBRARY'),'Sum of squares = 385');
});

test('guest SAVE rechecks the target and rejects oversize results before replacing an object',async()=>{
  const t=new Terminal(),d=t.director;
  for(const line of ['guest1','DEMO','IMP HELLO,OBJ'])await t.line(line);
  const before=t.snapshot();
  const o=compile918(examples.hello);
  assert.throws(()=>d.saveObject('HELLO',o),/overwrite/);
  assert.throws(()=>d.saveObject('OBJ',{...o,sections:[new Uint8Array(130816),...o.sections.slice(1)]}),/segment/);
  assert.throws(()=>d.saveObject('OBJ',{sections:o.sections,links:Array(114).fill({kind:11,name:'NAME',offset:0})}),/Too many/);
  assert.equal(t.snapshot(),before);
  assert.equal(await t.line('RUN OBJ'),'Hello, Swansea!');
});

function storedProgram(t){return Uint8Array.from(Buffer.from(JSON.parse(t.snapshot())[0][1].slice(1),'base64'))}

test('PACKOBJ writes aligned program files and preserves compiler sections and links',()=>{
  const t=new Terminal('[]'),d=t.director;
  for(const source of [examples.checksum,greetingLibrary,'%begin\n%dynamicroutinespec greet\ngreet\n%endofprogram']){
    const o=compile918(source);
    assert.ok(d.saveObject('OBJ',o));
    const bytes=storedProgram(t),v=new DataView(bytes.buffer,bytes.byteOffset);
    assert.equal(v.getUint32(0),bytes.length);
    assert.equal(v.getUint32(4),0);
    assert.equal(v.getUint32(8),16+o.sections[0].length+o.sections[3].length);
    const l=v.getUint32(12);
    assert.equal(v.getUint32(l),7);
    const result=d.library('OBJ');
    assert.deepEqual(result.sections,o.sections);
    assert.deepEqual(new Set(result.links),new Set(o.links));
    const snapshot=t.snapshot();
    assert.deepEqual(storedProgram(new Terminal(snapshot)),bytes);
    const first=v.getUint32(l+4);
    v.setUint32(l+first,first);
    assert.throws(()=>d.restoreObject('OBJ',bytes),/Invalid System/);
    assert.equal(t.snapshot(),snapshot);
  }
});

test('old browser object saves migrate through PACKOBJ and run after reload',async()=>{
  const {sections,links}=compile918(examples.squares);
  const legacy='O'+JSON.stringify({sections:sections.map(s=>Buffer.from(s).toString('base64')),links});
  const volume=new Terminal(JSON.stringify([['OBJ',legacy]])).snapshot();
  assert.ok(!volume.includes('sections'));
  const t=new Terminal(volume);
  await t.line('GUEST1');
  await t.line('DEMO');
  assert.equal(await t.line('RUN OBJ'),'Sum of squares = 385');
});

test('guest UNPACK rejects damaged browser files before publication',async()=>{
  const t=new Terminal('[]'),d=t.director;
  d.saveObject('OLD',compile918(examples.squares));
  const before=t.snapshot(),bytes=storedProgram(t),v=new DataView(bytes.buffer);
  const g=v.getUint32(8),l=v.getUint32(12),ref=g+v.getUint32(l+8);
  const entry=l+v.getUint32(l+4),rel=l+v.getUint32(l+28);
  assert.ok(ref>g&&entry>l&&rel>l);
  const reject=data=>assert.throws(()=>d.restoreObject('OLD',data),/Invalid System 4 program file/);
  reject(bytes.slice(0,-1));
  reject(new Uint8Array(bytes.length+8));
  for(const [at,value] of [
    [4,1],[8,0xfffffff8],[12,l+1],[g+12,0x7ffffff8],[l,6],[l+16,8],
    [l+4,0x80000000],[entry+20,0x09424344],[entry+12,1],[ref,ref-g],
    [ref+32,0xfffffffc],[l+12,ref-g],[l+24,0],[l+28,entry-l],
    [rel+4,22],[rel+12,3],[rel,0]
  ]){
    const damaged=bytes.slice();
    new DataView(damaged.buffer).setUint32(at,value);
    reject(damaged);
  }
  assert.equal(t.snapshot(),before);
  await t.line('GUEST1');
  await t.line('DEMO');
  assert.equal(await t.line('RUN OLD'),'Sum of squares = 385');
});

test('RUN and LOADOBJ visit the guest map clear routine and expose only decoded sections',async()=>{
  const t=new Terminal('[]'),d=t.director;
  d.saveObject('SUM',compile918(examples.squares));
  d.saveObject('LIB',compile918(greetingLibrary));
  await t.line('GUEST1');
  await t.line('DEMO');
  const cpu=d.cpu,step=cpu.step.bind(cpu);
  let clears=0;
  cpu.step=()=>{
    const hit=cpu.state===1 && cpu.pc===448;
    step();
    if(hit&&!cpu.pageFault)clears++;
  };
  assert.equal(await t.line('RUN SUM'),'Sum of squares = 385');
  assert.equal(clears,1);
  assert.equal(await t.line('GREET(World)'),'Hello World');
  assert.equal(clears,3); // command caller and its library
});

for(const capacity of [65536,131072]) test('UNPACK accepts the last linkage doubleword at '+capacity,()=>{
  const t=new Terminal('[]'),d=t.director,o=compile918(examples.squares);
  d.saveObject('FULL',o);
  const padding=capacity-storedProgram(t).length;
  o.sections[4]=new Uint8Array(o.sections[4].length+padding).fill(0x55);
  d.saveObject('FULL',o);
  assert.equal(storedProgram(t).length,capacity);
  const restored=new Terminal(t.snapshot());
  assert.deepEqual(restored.director.library('FULL').sections,o.sections);
  assert.equal(restored.snapshot(),t.snapshot());
});

test('guest BUILD closes cycles once and promotes a dynamic library reached by a static path',async()=>{
  const t=new Terminal('[]'),d=t.director;
  d.saveObject('APP',compile918(`%begin
%dynamicroutinespec alpha
%externalroutinespec beta
alpha
beta
%endofprogram`));
  d.saveObject('ALIB',compile918(`%externalroutine alpha
%externalroutinespec beta
%printtext 'A'
%end
%endoffile`));
  d.saveObject('BLIB',compile918(`%externalroutine beta
%externalroutinespec alpha
%printtext 'B'
alpha
%end
%endoffile`));
  await t.line('GUEST1');
  await t.line('DEMO');
  for(const method of ['call','library','read','files'])d[method]=()=>assert.fail(method);
  const cpu=d.cpu,step=cpu.step.bind(cpu);
  let connections=0,started=false,lateCopies=0;
  cpu.step=()=>{
    const pc=cpu.pc,user=cpu.state===1;
    const connect=user&&pc===0x10000&&Number(cpu.fp[0]>>48n)===169;
    step();
    if(!user||cpu.pageFault)return;
    if(connect)connections++;
    if(t.active?.name!=='APP')return;
    if(pc===impOrigin+externalLoader.symbols.get('MAIN'))started=true;
    if(started&&pc===impOrigin+externalLoader.symbols.get('COPY'))lateCopies++;
  };
  assert.equal(await t.line('RUN APP'),'ABA');
  assert.equal(connections,3);
  assert.ok(started);
  assert.equal(lateCopies,0);
  assert.equal(await t.line('BETA()'),'BA');
  assert.equal(connections,5);
  assert.equal(await t.line('BETA()'),'BA');
  assert.equal(connections,5);
});

test('BUILD diagnoses unresolved and ambiguous indirect imports before launching a child',async()=>{
  const t=new Terminal('[]'),d=t.director;
  d.saveObject('APP',compile918('%begin\n%externalroutinespec middle\nmiddle\n%endofprogram'));
  d.saveObject('MID',compile918('%externalroutine middle\n%externalroutinespec first\nfirst\n%end\n%endoffile'));
  await t.line('GUEST1');
  await t.line('DEMO');
  await assert.rejects(t.line('RUN APP'),/Unresolved external FIRST/);
  const o=compile918(greetingLibrary);
  d.saveObject('ONE',o);
  d.saveObject('TWO',o);
  await assert.rejects(t.line('RUN APP'),/Ambiguous external FIRST/);
  assert.equal(t.system.jobs.length,1);
  await t.line('DESTROY TWO');
  assert.equal(await t.line('RUN APP'),'First');
});

test('P2 scans all 28 records and reinitialises a freed slot before admission',()=>{
  const sys=new TimeShare(),o=compile918(examples.hello),cpu=sys.cpu;
  const step=cpu.step.bind(cpu);
  let creates=0,inits=0;
  cpu.step=()=>{
    if(cpu.state===2&&cpu.pc===q('CREATEP'))creates++;
    if(cpu.state===2&&cpu.pc===q('INITREC'))inits++;
    step();
  };
  const jobs=Array.from({length:28},(_,i)=>sys.submit('job'+i,o));
  const order=sys.runQueue;
  assert.throws(()=>sys.submit('overflow',o),/All process records/);
  assert.deepEqual(sys.runQueue,order);
  const slot=jobs[13].record;
  sys.control(jobs[13],'cancel');
  cpu.memory.fill(0xaa,slot+24,slot+stride);
  const replacement=sys.submit('replacement',o);
  assert.equal(replacement.record,slot);
  assert.equal(sys.runQueue.at(-1),replacement.id);
  assert.ok(cpu.memory.subarray(slot+24,slot+stride).every(b=>!b));
  assert.equal(creates,30);
  assert.equal(inits,29);
});

test('P2 transfers a multi-page image before admission and rolls back a failed write',async()=>{
  const t=new Terminal('[]'),d=t.director,sys=t.system,cpu=sys.cpu;
  const o=compile918(examples.hello);
  o.sections[3]=new Uint8Array(8192);
  d.saveObject('APP',o);
  await t.line('GUEST1');
  await t.line('DEMO');
  const device=cpu.startDevice,view=new DataView(cpu.memory.buffer),writes=[];
  let fail=true;
  cpu.startDevice=selector=>{
    if(selector===293){
      assert.equal(cpu.state,2);
      assert.equal(view.getUint32(records+stride+4),0);
      assert.deepEqual(sys.runQueue,[]);
      writes.push([cpu.regs[5],cpu.regs[7]]);
      if(fail&&writes.length===4)return 3;
    }
    return device(selector);
  };
  await assert.rejects(t.line('RUN APP'),/Child image transfer failed/);
  assert.equal(sys.jobs.length,1);
  assert.equal(cpu.pc,q('WAIT'));
  assert.equal(view.getUint32(records+stride+4),0);
  fail=false;
  writes.length=0;
  assert.equal(await t.line('RUN APP'),'Hello, Swansea!');
  assert.equal(writes[0][0],impOrigin);
  assert.deepEqual(writes.slice(2,4),[[0x80000,4096],[0x81000,4096]]);
  assert.ok(writes[4][1]>0&&writes[4][1]<4096);
});

test('IMP installs commands, reclaims the cache when full and invalidates it on logout',async()=>{
  const t=new Terminal('[]'),d=t.director,sys=t.system;
  d.saveObject('LIB',compile918(greetingLibrary));
  await t.line('GUEST1');
  await t.line('DEMO');
  const transfer=sys.transfer.bind(sys);
  const cached=()=>{
    const slot=new Uint8Array(16);
    transfer(d.process,0x18000,slot);
    return String.fromCharCode(...slot.slice(1,1+slot[0]));
  };
  sys.transfer=(job,at,bytes,write)=>{
    if(write&&job===d.process){
      assert.ok(at<0x18000||at>=1750000,'host wrote cache or command storage');
    }
    return transfer(job,at,bytes,write);
  };
  assert.equal(await t.line('GREET(A)'),'Hello A');
  assert.equal(cached(),'GREET');
  // Leave eight bytes free below MINPERM to exercise the second layout pass.
  const cursor=new Uint8Array(4);
  new DataView(cursor.buffer).setUint32(0,1750000-8);
  transfer(d.process,1416,cursor,true);
  assert.equal(await t.line('FIRST()'),'First');
  assert.equal(cached(),'FIRST');
  assert.equal(await t.line('GREET(B)'),'Hello B');
  await t.line('LOGOFF');
  assert.equal(cached(),'');
});

test('Node Buffer compiler sources enter the self-build path',async()=>{
  const sys=new TimeShare(5000,48,64);
  const job=await sys.rebuild(readFileSync(new URL('docs/imp918s.txt',import.meta.url)));
  assert.ok(job.compiler?.rebuild);
  for(let i=0;i<8;i++)assert.equal(sys.runSlice(),job);
  assert.equal(job.status,'ready',job.error);
  sys.control(job,'cancel');
});

test('SVC 2 retires the child in P2 and the terminal receives its result after slot reuse',()=>{
  const sys=new TimeShare(64,8,4),d=new Director(sys),tty=d.process;
  d.saveObject('APP',compile918(examples.hello));
  assert.equal(d.interpret('RUN APP').job,241);
  const job=sys.submit('APP',d.buildProgram()),slot=job.record;
  assert.equal(tty.status,'child');
  assert.equal(sys.cpu.memory[tty.record+125],4);
  const cpu=sys.cpu,step=cpu.step.bind(cpu),trace=[];
  const points=new Map([[supervisor.k('ENDJOB'),'SVC2'],[q('TERMINATE'),'exit'],
    [q('RETIRE'),'retire'],[q('NOTIFY'),'notify'],[640,'receipt']]);
  cpu.step=()=>{
    const at=points.get(cpu.pc);
    step();
    if(at&&!cpu.pageFault)trace.push(at);
  };
  while(job.status==='ready')assert.ok(sys.runSlice());
  assert.equal(job.output,'Hello, Swansea!');
  assert.deepEqual(trace,['SVC2','exit','retire','notify']);
  assert.equal(job.status,'finished');
  assert.equal(job.record,0);
  assert.ok(cpu.memory.subarray(slot,slot+stride).every(b=>!b));
  assert.ok(!sys.frames.some(f=>f?.job===job));
  assert.deepEqual(sys.runQueue,[tty.id]);
  const replacement=sys.submit('next',examples.squares);
  assert.equal(replacement.record,slot);
  drain(sys);
  assert.equal(trace.filter(s=>s==='receipt').length,1);
  assert.equal(tty.status,'input');
  assert.deepEqual(d.completion(),{id:job.id,outcome:1});
  assert.equal(replacement.output,'Sum of squares = 385');
});

test('P2 cancels an outstanding child read without waking an unrelated terminal',()=>{
  const sys=new TimeShare(50,8,4),a=new Director(sys),b=new Director(sys);
  a.write('SRC','S'+examples.squares);
  assert.equal(a.interpret('IMP SRC,OBJ').job,240);
  const child=sys.submit('IMP',{imageParent:a.process,compiler:true});
  const slot=child.record;
  assert.equal(sys.runSlice(),child);
  assert.equal(child.waiting,true);
  assert.equal(sys.storage.pending,1);
  const calls=[],device=sys.cpu.startDevice;
  sys.cpu.startDevice=selector=>{
    if(selector===294)calls.push([sys.cpu.state,sys.cpu.regs[1],sys.cpu.regs[9]]);
    return device(selector);
  };
  sys.control(child,'cancel');
  assert.deepEqual(calls,[[2,slot,3]]);
  assert.deepEqual(sys.runQueue,[a.process.id]);
  assert.equal(sys.storage.pending,0);
  drain(sys);
  assert.equal(child.status,'cancelled');
  assert.deepEqual(a.completion(),{id:child.id,outcome:3});
  assert.deepEqual(b.completion(),{id:0,outcome:0});
  assert.equal(sys.storage.pending,0);
  assert.equal(a.process.status,'input');
});

test('the terminal receives compiler and runtime failures and can launch another child',async()=>{
  const t=new Terminal('[]'),d=t.director;
  for(const s of ['GUEST1','DEMO','NEW BAD','%begin','a=2','%endofprogram','.END'])await t.line(s);
  await assert.rejects(t.line('IMP BAD,OBJ'));
  assert.deepEqual(d.completion(),{id:t.last.id,outcome:2});
  d.saveObject('OBJ',compile918('%begin\n%dynamicroutinespec absent\nabsent\n%endofprogram'));
  await assert.rejects(t.line('RUN OBJ'),/Unresolved dynamic/);
  assert.deepEqual(d.completion(),{id:t.last.id,outcome:2});
  d.saveObject('OBJ',compile918(examples.squares));
  assert.equal(await t.line('RUN OBJ'),'Sum of squares = 385');
  assert.deepEqual(d.completion(),{id:t.last.id,outcome:1});
  assert.equal(d.process.status,'input');
  assert.deepEqual(t.system.runQueue,[]);
});

test('resident IMP sleeps once and resumes to save a multi-page result through the image channel',async()=>{
  const t=new Terminal('[]'),d=t.director,sys=t.system,cpu=sys.cpu;
  const source=['%begin',...Array(110).fill("%printtext '"+"MiXeD".repeat(9)+"'"),'%endofprogram'].join('\n');
  d.write('SRC','S'+source);
  await t.line('GUEST1');
  await t.line('DEMO');
  const step=cpu.step.bind(cpu),io=cpu.startDevice,events=[],pages=[];
  cpu.step=()=>{
    const pc=cpu.pc,user=cpu.state===1;
    step();
    if(!user||cpu.pageFault)return;
    if(pc===768)events.push('wait');
    if(pc===3500)events.push('return');
    if(pc===640)events.push('wake');
  };
  cpu.startDevice=selector=>{
    if(selector===295){
      assert.equal(cpu.state,2);
      pages.push(cpu.regs[7]);
    }
    return io(selector);
  };
  const submit=sys.submit.bind(sys);
  sys.submit=(name,request,...args)=>{
    assert.equal(request.imageParent,d.process);
    assert.equal(request.compiler,true);
    const job=submit(name,request,...args);
    assert.equal(job.compiler,undefined,'guest must start without a host compiler task');
    return job;
  };
  d.saveObject=()=>assert.fail('host object save');
  assert.match(await t.line('IMP SRC,OBJ'),/STATEMENTS COMPILED SUCCESSFULLY/);
  assert.deepEqual(events,['wait','return','wake']);
  assert.equal(pages[0],4096);
  assert.ok(pages.length>1);
  const observed=d.library('OBJ'),expected=compile918(source);
  assert.deepEqual(observed.sections,expected.sections);
  assert.deepEqual(new Set(observed.links),new Set(expected.links));
});

test('compiler channel failure or missing end marker cannot replace an existing program',async()=>{
  const t=new Terminal(),cpu=t.system.cpu;
  for(const s of ['GUEST1','DEMO','IMP SUM,OBJ','NEW BAD','%begin','.END'])await t.line(s);
  const before=t.snapshot(),jobs=t.system.jobs.length;
  await assert.rejects(t.line('IMP BAD,OBJ'),/Missing %ENDOFPROGRAM/);
  assert.equal(t.system.jobs.length,jobs);
  const io=cpu.startDevice;
  cpu.startDevice=selector=>selector===295?3:io(selector);
  await assert.rejects(t.line('IMP HELLO,OBJ'),/transfer failed/);
  cpu.startDevice=io;
  assert.equal(t.snapshot(),before);
  assert.equal(await t.line('RUN OBJ'),'Sum of squares = 385');
  assert.match(await t.line('IMP HELLO,OBJ'),/STATEMENTS COMPILED/);
  assert.equal(await t.line('RUN OBJ'),'Hello, Swansea!');
});

test('stored IMP918 crosses the image channel after reload and a bad replacement fails before launch',async()=>{
  const t=new Terminal(new Terminal().snapshot()),d=t.director;
  await t.line('GUEST1');
  await t.line('DEMO');
  assert.match(await t.line('FILES'),/IMP918 +OBJECT +32 pages/);
  const cpu=t.system.cpu,io=cpu.startDevice,received=[];
  cpu.startDevice=selector=>{
    if(selector===293 && cpu.regs[5]>=impOrigin && cpu.regs[5]<impOrigin+131072)
      received.push([cpu.regs[5],cpu.regs[7]]);
    return io(selector);
  };
  assert.match(await t.line('IMP SUM,OBJ'),/9 STATEMENTS/);
  let next=impOrigin;
  for(const [at,n] of received){
    assert.equal(at,next);
    next+=n;
  }
  assert.equal(next-impOrigin,102080+7184);
  assert.equal(await t.line('RUN OBJ'),'Sum of squares = 385');
  await t.line('RENAME IMP918,OLD');
  d.saveObject('IMP918',compile918(examples.hello));
  const jobs=t.system.jobs.length;
  await assert.rejects(t.line('IMP SUM,OBJ'),/Invalid System 4 program file/);
  assert.equal(t.system.jobs.length,jobs);
  await t.line('DESTROY IMP918');
  await t.line('RENAME OLD,IMP918');
  assert.match(await t.line('IMP HELLO,OBJ'),/STATEMENTS COMPILED/);
  assert.equal(await t.line('RUN OBJ'),'Hello, Swansea!');
});

test('two-slot objects grow atomically, run across a segment and release slots on shrink and destroy',async()=>{
  const t=new Terminal('[]'),d=t.director,small=compile918(examples.squares);
  const large={...small,sections:small.sections.slice()};
  large.sections[0]=new Uint8Array(70000);
  large.sections[0].set(small.sections[0]);
  d.saveObject('OBJ',small);
  for(let i=0;i<79;i++)d.write('S'+i,'S'+i);
  assert.throws(()=>d.saveObject('OBJ',large),/index full/);
  assert.deepEqual(d.library('OBJ').sections,small.sections);
  await t.line('GUEST1');
  await t.line('DEMO');
  await t.line('DESTROY S7');
  assert.throws(()=>d.saveObject('NEW',large),/index full/);
  assert.equal(d.files().length,79);
  d.saveObject('OBJ',large);
  assert.equal(d.read('S8'),'S8');
  assert.throws(()=>d.write('MORE','S1'),/index full/);
  assert.equal(await t.line('RUN OBJ'),'Sum of squares = 385');
  d.saveObject('OBJ',small);
  d.write('MORE','S1');
  assert.equal(d.files().length,80);
  await t.line('DESTROY MORE');
  d.saveObject('OBJ',large);
  await t.line('DESTROY OBJ');
  d.write('ONE','S1');
  d.write('TWO','S2');
  assert.equal(d.files().length,80);
});

test('seven-segment source imports are exact, persistent and refuse replacement',async()=>{
  const t=new Terminal('[]');
  await t.line('GUEST1');
  await t.line('DEMO');
  const bytes=readFileSync(new URL('docs/imp918s.txt',import.meta.url));
  await assert.rejects(t.importCompilerSource(bytes.subarray(1)),/digest/);
  assert.equal(t.revision,0);
  assert.equal(await t.importCompilerSource(bytes),'IMP918S saved');
  await assert.rejects(t.importCompilerSource(bytes),/already exists/);
  assert.equal(t.revision,1);
  assert.match(await t.line('FILES'),/IMP918S +SOURCE +112 pages/);
  const restored=new Terminal(t.snapshot());
  assert.equal(restored.director.read('IMP918S'),'S'+bytes.toString());
  await t.line('EDIT IMP918S');
  assert.equal(t.draft,bytes.toString());
  await t.line('.CANCEL');
  assert.equal(await t.line('LIST IMP918S'),bytes.toString());
});

test('editor fills seven segments and can shrink and grow across every source boundary',async()=>{
  const t=new Terminal('[]'),d=t.director;
  await t.line('GUEST1');
  await t.line('DEMO');
  await t.line('NEW FULL');
  await assert.rejects(t.line('A'.repeat(458747)),/458,747/);
  await t.line('A'.repeat(458746));
  await t.line('.END');
  assert.equal((await t.line('LIST FULL')).length,458747);
  for(const count of [1,3,4,5,6,7,2,1]){
    const size=count*65536-5;
    const text='X'.repeat(size-1)+'Z';
    d.saveSource('FULL',text);
    assert.equal(await t.line('LIST FULL'),text);
    assert.ok((await t.line('FILES')).endsWith(' '+count*16+' pages'));
  }
});

test('large source folding preserves literals and accepts a directive after a segment boundary',async()=>{
  const t=new Terminal('[]');
  await t.line('GUEST1');
  await t.line('DEMO');
  const text='%BEGIN\n'+'! PADDING\n'.repeat(6700)+"%printtext 'MiXeD'\n%ENDOFPROGRAM\n";
  t.director.saveSource('BIG',text);
  assert.match(await t.line('IMP BIG,OBJ'),/STATEMENTS COMPILED/);
  assert.equal(await t.line('RUN OBJ'),'MiXeD');
  t.director.saveSource('BIG',text.slice(0,-14));
  await assert.rejects(t.line('IMP BIG,OBJ'),/Missing/);
});

test('partial allocation of a seven-slot source rolls back every reservation',()=>{
  const d=new Director();
  d.saveSource('OLD','Original');
  for(let i=0;i<74;i++) d.write('S'+i,'S');
  assert.throws(()=>d.saveSource('OLD','A'.repeat(395243)),/index full/);
  assert.equal(d.read('OLD'),'SOriginal');
  for(let i=74;i<79;i++) d.write('S'+i,'S');
  assert.equal(d.files().length,80);
});

test('P1 connects the three boot files and enters the BCI before its first console wait',()=>{
  const sys=new TimeShare(256,12,16),cpu=sys.cpu;
  const attach=sys.attachTerminal.bind(sys);
  sys.attachTerminal=image=>{
    assert.ok(!image.space.subarray(impOrigin,impOrigin+65536).some(Boolean));
    assert.ok(!image.space.subarray(1750000,1754096).some(Boolean));
    return attach(image);
  };
  const events=[],step=cpu.step.bind(cpu);
  cpu.step=()=>{
    const pc=cpu.state===1?cpu.pc:-1;
    step();
    if(cpu.pageFault)return;
    if(pc===0x10000){
      const args=Buffer.alloc(16);
      args.writeBigUInt64BE(BigInt.asUintN(64,cpu.fp[1]));
      args.writeBigUInt64BE(BigInt.asUintN(64,cpu.fp[2]),8);
      events.push([Number(cpu.fp[0]>>48n),args.toString('ascii',5,5+args[4])]);
    }
    if(pc===impOrigin)events.push('loader');
    if(pc===impOrigin+externalLoader.symbols.get('MAIN'))events.push('BCI');
    if(pc===0 && cpu.interruptWeight===80)events.push('wait');
  };
  const d=new Director(sys);
  assert.deepEqual(events,[
    [169,'#PERM'],[170,'#PERM'],[169,'#CALL'],[170,'#CALL'],
    [169,'#BCI'],[170,'#BCI'],'loader','BCI','wait'
  ]);
  assert.equal(d.process.status,'input');
  assert.deepEqual(d.files(),[]);
});

test('missing or mislabelled system files stop the boot before login',()=>{
  for(const file of ['#PERM','#CALL','#BCI']){
    const sys=new TimeShare(512,16,8),attach=sys.attachTerminal.bind(sys);
    sys.attachTerminal=image=>{
      const directory=Buffer.from(image.space.buffer,8192+80*24,4*24);
      const at=directory.indexOf(file)-1;
      assert.ok(at>=0);
      if(file==='#CALL')image.space[directory.readUInt32BE(at+20)+1]=0;
      else directory[at]=0;
      return attach(image);
    };
    assert.throws(()=>new Director(sys),/failed to boot/);
  }
});

test('P2 supplies both runtime pages to initially blank compiler and application jobs',async()=>{
  const t=new Terminal(),cpu=t.system.cpu,device=cpu.startDevice,writes=[];
  cpu.startDevice=selector=>{
    if(selector===293)writes.push([cpu.regs[5],cpu.regs[7]]);
    return device(selector);
  };
  await t.line('GUEST1');
  await t.line('DEMO');
  for(const cmd of ['IMP SUM,OBJ','RUN OBJ']){
    writes.length=0;
    await t.line(cmd);
    assert.deepEqual(writes.slice(-2),[[0,4096],[1750000,4096]]);
  }
});

test('BCI source import protects existing files and rescue bypasses a damaged interpreter',async()=>{
  const t=new Terminal('[]');
  await t.line('GUEST1');
  await t.line('DEMO');
  t.director.saveSource('PREPS','original');
  const before=t.snapshot();
  assert.throws(()=>t.importInterpreterSources(),/already exist/);
  assert.equal(t.snapshot(),before);
  const corrupt=JSON.stringify([...JSON.parse(before),['#BCI','BAAAA']]);
  assert.throws(()=>new Terminal(corrupt),/interpreter/);
  assert.equal(new Terminal(corrupt,true).snapshot(),before);
  await assert.rejects(t.line('INSTALL MISSING'));
  assert.equal(t.snapshot(),before);
  assert.equal(await t.line('DIR'),await t.line('FILES'));
});

test('system source import checks IMP918S and reuses the standalone listing',async()=>{
  const t=new Terminal('[]');
  await t.line('GUEST1');
  await t.line('DEMO');
  const kit=Object.fromEntries(systemSources.map(name=>[name,
    readFileSync(new URL('docs/'+name.toLowerCase()+'.txt',import.meta.url),'utf8')]));
  assert.ok(systemCommands.includes('IMP IMP918S,SYS918'));
  await assert.rejects(t.importSystemSources({...kit,IMP918S:kit.IMP918S+' '}),/digest mismatch/);
  assert.deepEqual(t.director.files(),[]);
  t.director.saveSource('IMP918S','local changes');
  await assert.rejects(t.importSystemSources(kit),/differs from the archive/);
  assert.equal(t.director.read('IMP918S'),'Slocal changes');
  await t.line('DESTROY IMP918S');
  await t.importCompilerSource(Buffer.from(kit.IMP918S));
  await t.importSystemSources(kit);
  assert.deepEqual(t.director.files().sort(),[...systemSources].sort());
  assert.ok(t.director.read('IMP918S')==='S'+kit.IMP918S);
});

test('system source import protects the recovery build target',async()=>{
  const t=new Terminal('[]');
  await t.line('GUEST1');
  await t.line('DEMO');
  t.director.saveSource('SYS918','keep this file');
  const before=t.snapshot();
  await assert.rejects(t.importSystemSources({}),/already exist for SYS918/);
  assert.equal(t.snapshot(),before);
});

test('system source import leaves an existing SINTS record file intact',async()=>{
  const t=new Terminal('[]');
  await t.line('GUEST1');
  await t.line('DEMO');
  t.director.saveSource('SINTR','keep this file');
  const before=t.snapshot();
  await assert.rejects(t.importSystemSources({}),/already exist for SINT/);
  assert.equal(t.snapshot(),before);
});

test('system source import protects existing output names and rescue ignores both boot overrides',async()=>{
  const t=new Terminal('[]');
  await t.line('GUEST1');
  await t.line('DEMO');
  t.director.saveSource('CALLO','keep this file');
  const before=t.snapshot();
  await assert.rejects(t.importSystemSources({}),/already exist for CALL/);
  assert.equal(t.snapshot(),before);
  const damaged=JSON.stringify([...JSON.parse(before),['#SYS','VAAAA'],['#BCI','BAAAA']]);
  assert.throws(()=>new Terminal(damaged),/system volume length/);
  assert.equal(new Terminal(damaged,true).snapshot(),before);
  await assert.rejects(t.bootSystem(),/File not found/);
  assert.equal(t.snapshot(),before);
});

test('1971 Director name slots and file information cross the P3 gate',()=>{
  const d=new Director();
  assert.equal(d.systemName(0),'GUEST1');
  assert.equal(d.systemName(1),'#BCI');
  assert.throws(()=>d.systemName(0,'CHANGE'),/Invalid/);
  assert.equal(d.systemName(7,'ABCDEFGHIJKLMNO'),'ABCDEFGHIJKLMNO');
  assert.equal(d.systemName(7),'ABCDEFGHIJKLMNO');
  assert.equal(d.systemName(2),'');
  assert.equal(d.call(172,'MISSING'),3);
  assert.equal(d.call(162,'TRIPLE','',2,48),0);
  assert.deepEqual(d.fileInfo('TRIPLE'),{segment:0,pages:48,mode:0,vms:0});
  const size=(offset)=>{
    const b=Buffer.alloc(4);
    d.system.transfer(d.process,1048+offset,b);
    return b.readUInt32BE();
  };
  assert.equal(d.call(169,'TRIPLE','',3),0);
  assert.equal(size(4),3);
  assert.deepEqual(d.fileInfo('TRIPLE'),{segment:32,pages:48,mode:3,vms:1});
  assert.equal(d.call(170,'TRIPLE'),0);
  assert.equal(size(8),3);
  assert.equal(d.fileInfo('TRIPLE').segment,0);
});

// PS 4.10.70 §§19.2.2.3–5, D.2.5–6.
test('4/75 associative cell sampling preserves invalid words and rotates LRU first',()=>{
  const cpu=new StateMachine(assemble(` LSP 128(8),1280
 SSP 255(1),1324
 LSP 384(2),1344
 SSP 128(9),1376`),65536);
  const v=new DataView(cpu.memory.buffer);
  cpu.scratch[0]=512;
  v.setUint32(512,768);
  for(let i=0;i<8;i++) v.setUint32(1280+4*i,0xffffffff);
  v.setUint32(1344,0xff001005);
  v.setUint32(1348,0x002006);
  cpu.step();
  cpu.step();
  assert.equal(v.getUint32(1324),0xffffff);
  assert.equal(cpu.paging.cache.size,0);
  cpu.step();
  assert.equal(cpu.paging.translate(0x1abc),0x5abc);
  cpu.step();
  assert.deepEqual(Array.from({length:9},(_,i)=>v.getUint32(1376+i*4)),
    [...Array(6).fill(0xffffff),0x2006,0x1005,0xffffff]);
  assert.throws(()=>cpu.paging.translate(0x1abc),/Page absent/);
});

test('4/75 scratchpad crosses 127, wraps 255, skips holes and aliases FPRs',()=>{
  const cpu=new StateMachine(assemble(` LSP 127(2),1280
 LSP 255(2),1288
 LSP 112(2),1296
 SSP 112(2),1304
 SSP 127(1),1312`),65536);
  const v=new DataView(cpu.memory.buffer);
  v.setUint32(1280,42);
  v.setUint32(1284,0x1005);
  v.setUint32(1288,0x2006);
  v.setUint32(1292,0x03000100);
  v.setBigUint64(1296,0x8899aabbccddeeffn);
  v.setUint32(1312,42);
  cpu.step();
  cpu.step();
  assert.equal(cpu.bank(4)[0],0x03000100);
  assert.equal(cpu.paging.translate(4096),0x5000);
  assert.equal(cpu.paging.translate(8192),0x6000);
  cpu.step();
  assert.equal(cpu.fp[0],0x8899aabbccddeeffn);
  cpu.fp[0]=0xfedcba9876543210n;
  cpu.step();
  cpu.step();
  assert.equal(v.getBigUint64(1304),cpu.fp[0]);
  assert.equal(v.getUint32(1312),0);
});

test('4/75 low operands bypass paging through byte 71, including when EX fetches low code',()=>{
  const {cpu,map}=pagingFixture();
  map(0,6);
  cpu.memory.set(assemble(' EX 0,32\n ORG 32\n MVC 128(2,0),71(0)').bytes,0x6000);
  cpu.memory[71]=11;
  cpu.memory[72]=22;
  cpu.memory[0x6047]=33;
  cpu.memory[0x6048]=44;
  cpu.step();
  cpu.step();
  assert.deepEqual([...cpu.memory.slice(0x6080,0x6082)],[11,44]);
});

test('4/75 P2 relocation precedes paging, LA and saved counter stay relative',()=>{
  for(const paged of [false,true]){
    const {cpu,map}=pagingFixture();
    cpu.memory[1]=4;
    cpu.regs[4]=flags.svc;
    cpu.regs[5]=0x1000|(paged?0x200:0);
    cpu.regs[9]=0x200;
    map(1,6);
    const base=paged?0x6000:0x1000;
    cpu.memory.set(assemble(' LA 2,64\n IC 3,0(2)\n SVC 9').bytes,base);
    cpu.memory[base+64]=71;
    cpu.step();
    assert.equal(cpu.state,2);
    assert.equal(cpu.paged,paged);
    cpu.step();
    cpu.step();
    assert.deepEqual([...cpu.regs.slice(2,4)],[64,71]);
    cpu.step();
    assert.equal(cpu.state,3);
    assert.equal(cpu.paged,false);
    assert.equal(cpu.regs[6]>>>0,0x4000000a);
    assert.equal(cpu.regs[9]>>>29,2);
    assert.equal(cpu.interruptWeight,80);
  }
});

test('4/75 Program Test defers pending clock for one instruction, then yields to it',()=>{
  const cpu=new StateMachine(assemble(' PC 12,22\n ORG 12\n PC 12,1\n ORG 32\n LA 7,42'));
  cpu.regs[0]=flags.clock|flags.programTest;
  cpu.regs[2]=32;
  cpu.request(flags.clock);
  cpu.step();
  assert.equal(cpu.state,1);
  cpu.step();
  assert.equal(cpu.bank(1)[7],42);
  assert.equal(cpu.interruptWeight,72);
  assert.equal(cpu.scratch[0x23],flags.programTest);
  cpu.step();
  assert.equal(cpu.interruptWeight,124);
  assert.equal(cpu.regs[9]>>>29,3);
  assert.equal(cpu.regs[2]&0xffffff,36);
});

test('4/75 invalid page number terminates a four-byte load with address weight 92',()=>{
  const {cpu,map}=pagingFixture();
  map(0,6);
  map(1,0x2003);
  cpu.memory.set(assemble(' L 4,0(3)').bytes,0x6000);
  cpu.regs[0]=flags.address;
  cpu.bank(1)[3]=4096;
  cpu.step();
  cpu.step();
  assert.equal(cpu.interruptWeight,92);
  assert.equal(cpu.pageFault,undefined);
  assert.equal(cpu.regs[2]>>>0,0x80000004);
});

// §19.2.4.2 describes this worst case, without prescribing operand order.
test('4/75 EX of MVC can take eight page turns before its ninth attempt succeeds',()=>{
  const {cpu,map}=pagingFixture();
  cpu.regs[2]=4094;
  cpu.bank(1).set([0,8192,16384,24576]);
  cpu.memory.set(assemble(' EX 0,4094(1)').bytes,8190);
  cpu.memory.set(assemble(' MVC 4094(4,2),4094(3)').bytes,16382);
  cpu.memory.set([11,22,33,44],32766);
  cpu.step();
  cpu.request(flags.clock);
  const pages=new Set();
  for(let i=0;i<8;i++){
    cpu.step();
    assert.equal(cpu.state,3);
    assert.equal(cpu.pc,12);
    assert.equal(cpu.scratch[0x23],flags.clock);
    assert.equal(cpu.regs[2]&0xffffff,4094);
    assert.equal(cpu.interruptWeight,undefined);
    assert.equal(cpu.scratch[5],cpu.pageFault.address&0xfff000);
    assert.equal(cpu.regs[9]>>>29,3);
    const page=cpu.scratch[5]>>>12;
    pages.add(page);
    map(page,page+1);
    assert.deepEqual([...cpu.memory.slice(24574,24578)],[0,0,0,0]);
    cpu.step();
  }
  assert.equal(pages.size,8);
  cpu.step();
  assert.equal(cpu.state,1);
  assert.equal(cpu.pc,4098);
  assert.deepEqual([...cpu.memory.slice(24574,24578)],[11,22,33,44]);
});

test('4/75 CLC checks both pages even on a first-byte mismatch',()=>{
  const {cpu,map}=pagingFixture();
  map(0,6);
  cpu.memory.set(assemble(' CLC 4095(2,0),256(0)').bytes,0x6000);
  cpu.memory[0x6fff]=1;
  cpu.step();
  cpu.step();
  assert.equal(cpu.pageFault.address,4096);
  map(1,7);
  cpu.step();
  cpu.step();
  assert.equal(cpu.cc,2);
});

test('4/75 exponent overflow terminates before writing the floating result',()=>{
  const high=0x7fffffffffffffffn;
  for(const enabled of [false,true])for(const [op,right] of [['ADR',high],['SDR',high|(1n<<63n)],['MDR',high],['DDR',0x0010000000000000n]]){
    const cpu=new StateMachine(assemble(' PC 12,6\n ORG 32\n '+op+' 0,2'));
    cpu.regs[0]=enabled?flags.exponentOverflow:0;
    cpu.regs[2]=32;
    cpu.step();
    cpu.fp[0]=high;
    cpu.fp[1]=right;
    cpu.step();
    assert.equal(cpu.interruptWeight,enabled?100:undefined,op);
    assert.equal(cpu.scratch[0x23],enabled?0:flags.exponentOverflow);
    assert.equal(enabled?cpu.regs[2]&0xffffff:cpu.pc,34);
    assert.equal(cpu.fp[0],high);
  }
});

test('4/75 fixed overflow completes before interrupt and uses two independent masks',()=>{
  for(const program of [0,8])for(const enabled of [false,true]){
    const cpu=new StateMachine(assemble(' PC 12,6\n ORG 32\n SPM 4\n AR 2,3'));
    cpu.regs[0]=enabled?flags.fixedOverflow:0;
    cpu.regs[2]=32;
    cpu.bank(1).set([0x7fffffff,1,program<<24],2);
    cpu.step();
    cpu.step();
    cpu.step();
    assert.equal(cpu.bank(1)[2],-2147483648);
    assert.equal(cpu.interruptWeight,enabled&&program?120:undefined);
    assert.equal(cpu.scratch[0x23],!enabled&&program?flags.fixedOverflow:0);
    if(enabled&&program)assert.equal(cpu.regs[2]>>>0,0x78000024);
    else assert.equal(cpu.cc,3);
  }
});

test('4/75 direct PC bank selection, paging eligibility and interrupted state codes',()=>{
  for(const [state,slot] of [[1,0x20],[2,0x24],[3,0x28],[4,0x0c]]){
    const cpu=new StateMachine(assemble(' PC 12,'+2*(4-state)));
    cpu.scratch[slot+1]=0x200;
    cpu.scratch[slot+2]=0x21000020;
    cpu.step();
    assert.equal(cpu.state,state);
    assert.equal(cpu.regs.byteOffset,cpu.bank(state).byteOffset);
    assert.equal(cpu.pc,state===3?12:32);
    assert.equal(cpu.cc,state===3?0:2);
    assert.equal(cpu.paged,state<3);
    assert.equal(cpu.scratch[slot+1]>>>29,1);
  }
});

test('4/75 all 32 raw flag weights and priority destinations',()=>{
  for(let i=0;i<32;i++){
    const cpu=new StateMachine(assemble(' LR 7,7'));
    cpu.scratch[0x0e]=32;
    cpu.regs[8]=-1;
    cpu.request(-1<<i);
    cpu.step();
    assert.equal(cpu.interruptWeight,4*i);
    assert.equal(cpu.state,i<2?4:3);
    assert.equal(cpu.regs[15],4*i);
    assert.equal(cpu.scratch[0x23],i===31?0:-1<<(i+1));
  }
});

test('4/75 time sharing keeps low process operands clear of the physical channel area',()=>{
  const sys=new TimeShare(1,8);
  const job=sys.submit('low',examples.squares);
  const {cpu}=sys;
  job.memory.set(assemble(' IC 7,1').bytes,0x3200);
  job.memory[1]=0x5a;
  cpu.memory[1]=0xa5;
  const faults=[],step=cpu.step.bind(cpu);
  cpu.step=()=>{
    step();
    if(cpu.pageFault)faults.push(cpu.scratch[5]);
  };
  sys.runSlice();
  assert.deepEqual(faults,[0x13000,0x10000]);
  assert.equal(cpu.bank(1)[7]&255,0x5a);
  assert.equal(cpu.memory[1],0xa5);
});

import { Store, check, channelFlag } from './docs/store.js';
import { readChain, startChain } from './docs/ipl.js';

test('4/75 SSK and ISK preserve CC, address individual blocks and expose read/write markers',()=>{
  const code=assemble(' SSK 4,5\n L 2,0(5)\n ISK 6,5\n ST 2,4(5)\n ISK 6,5\n SSK 4,5\n ISK 6,5');
  assert.deepEqual([...code.bytes.slice(0,2)],[8,0x45]);
  const cpu=new StateMachine(code);
  cpu.cc=2;
  cpu.regs[4]=0x123456a3;
  cpu.regs[5]=0x12000800;
  cpu.regs[6]=0x812345ff;
  cpu.step();
  assert.equal(cpu.store.storageKey(2048),0xa0);
  assert.equal(cpu.store.storageKey(2560),0);
  cpu.step();
  cpu.step();
  assert.equal(cpu.regs[6]>>>0,0x812345a4);
  cpu.step();
  cpu.step();
  assert.equal(cpu.regs[6]>>>0,0x812345ac);
  cpu.step();
  cpu.step();
  assert.equal(cpu.regs[6]>>>0,0x812345a0);
  assert.equal(cpu.cc,2);
});

test('4/75 RKC groups eight consecutive keys from a non-page boundary and ISK ORs them',()=>{
  const cpu=new StateMachine(assemble(' PC 16,4\n ORG 32\n SSK 1,2\n ISK 3,2'),16384);
  cpu.regs[5]=0x100;
  cpu.regs[6]=32;
  cpu.bank(2).set([0x21,1536,0x12340000],1);
  cpu.step();
  cpu.step();
  for(let i=0;i<8;i++)assert.equal(cpu.store.storageKey(1536+i*512),32);
  assert.equal(cpu.store.storageKey(1024),0);
  assert.equal(cpu.store.storageKey(5632),0);
  cpu.store.storageKey(5120,false,0x44);
  cpu.step();
  assert.equal(cpu.regs[3],0x12340064);
  assert.equal(cpu.store.storageKey(5120),0x44);
  cpu.store.storageKey(1540,false,0x90);
  assert.ok(cpu.store.allow(1536,2));
  assert.ok(!cpu.store.allow(1540,2));
});

test('4/75 SSK and ISK trap before accessing keys in nonprivileged mode',()=>{
  for(const ins of ['SSK','ISK']){
    const cpu=new StateMachine(assemble(' PC 16,6\n ORG 32\n '+ins+' 1,2'));
    cpu.regs.set([flags.privileged,0x400,32]);
    cpu.bank(1).set([0x90,2048],1);
    cpu.step();
    cpu.step();
    assert.equal(cpu.interruptWeight,84);
    assert.equal(cpu.store.storageKey(2048),0);
    assert.equal(cpu.bank(1)[1],0x90);
  }
});

test('4/75 protection checks physical frames after translation, even on cached hits',()=>{
  for(const [key,tag,ok] of [[2,3,false],[0,3,true],[2,0,true],[2,2,true]]){
    const {cpu,map,view}=pagingFixture();
    map(0,6);
    map(1,8);
    cpu.memory.set(assemble(' L 1,0(3)\n ST 2,4(3)').bytes,0x6000);
    cpu.regs[0]=flags.address;
    cpu.regs[1]|=key<<24;
    cpu.bank(1).set([77,4096],2);
    view.setUint32(0x8000,1234);
    cpu.store.storageKey(0x8000,false,tag<<4);
    cpu.step();
    cpu.step();
    assert.equal(cpu.regs[1],1234);
    cpu.scratch[0x21]=0;
    cpu.step();
    assert.equal(cpu.interruptWeight,ok?undefined:92);
    assert.equal(view.getUint32(0x8004),ok?77:0);
    assert.equal(cpu.store.storageKey(0x8000),(tag<<4)|(ok?12:4));
    if(!ok)assert.equal(cpu.scratch[0x22]>>>0,0x80000008);
  }
});

test('4/75 reserved areas block CPU and channel writes independently of key zero',()=>{
  for(const end of [1024,2048,4096,8192]){
    const s=new Store(new Uint8Array(16384),end);
    assert.ok(s.allow(95,0));
    assert.ok(!s.allow(95,0,true));
    assert.ok(!s.allow(96,0));
    assert.ok(!s.allow(end-1,0));
    assert.ok(s.allow(end,0,true));
    assert.throws(()=>s.storageKey(96,false,0),/reservation/);
  }
  const cpu=new StateMachine(assemble(' ST 7,96'));
  cpu.regs[8]=flags.address;
  cpu.regs[7]=-1;
  cpu.step();
  assert.equal(cpu.interruptWeight,92);
  assert.equal(cpu.memory[96],0);
});

test('4/75 masked main and scratch parity faults accumulate until machine check enters P4',()=>{
  const cpu=new StateMachine(assemble(' L 4,2048\n LR 5,7\n LR 6,6'));
  cpu.regs[4]=42;
  cpu.regs[7]=99;
  cpu.scratch[14]=128;
  cpu.store.injectParity(2050);
  cpu.injectScratchParity(0x27);
  cpu.step();
  assert.equal(cpu.regs[4],42);
  assert.equal(cpu.scratch[0x23],flags.machine);
  cpu.step();
  assert.equal(cpu.regs[5],0);
  assert.equal(cpu.scratch[13],0);
  cpu.regs[8]=flags.machine;
  cpu.step();
  assert.equal(cpu.state,4);
  assert.equal(cpu.pc,128);
  assert.equal(cpu.regs[15],4);
  assert.equal(cpu.scratch[13]>>>0,0xb0000000);
  assert.equal(cpu.scratch[0x23],0);
  cpu.store.deposit(2050,0);
  assert.doesNotThrow(()=>cpu.store.read(2048));
});

test('4/75 parity on table walk takes machine check instead of page turn',()=>{
  const {cpu,map}=pagingFixture();
  map(0,6);
  cpu.regs[0]=flags.machine;
  cpu.scratch[14]=128;
  cpu.store.injectParity(512);
  cpu.step();
  cpu.step();
  assert.equal(cpu.state,4);
  assert.equal(cpu.pageFault,undefined);
  assert.equal(cpu.interruptWeight,4);
  assert.equal(cpu.scratch[13]>>>0,0xe0000000);
});

test('4/75 channel takes CAW key once, stops at first blocked block and reports residual',()=>{
  const cpu=processMachine(),s=cpu.store;
  s.putWord(72,0x30000800);
  s.putWord(2048,0x050009fe);
  s.putWord(2052,4);
  s.storageKey(2048,false,0x30);
  s.storageKey(2560,false,0x40);
  const {at,key}=startChain(cpu);
  s.putWord(72,0);
  assert.throws(()=>[...readChain(cpu,[Uint8Array.of(1,2,3,4)],0x120,at,key)],/protection/);
  assert.deepEqual([...cpu.memory.slice(2558,2562)],[1,2,0,0]);
  assert.equal(s.view.getBigUint64(88),0x2000080848110002n);
  assert.equal(s.storageKey(2048),0x3c);
  assert.equal(s.storageKey(2560),0x40);
});

test('4/75 CAW and CCW parity cause control check, data parity substitutes FF and inhibits chaining',()=>{
  const cpu=processMachine(),s=cpu.store;
  s.putWord(72,2048);
  s.putWord(2048,0x05000c00);
  s.putWord(2052,0x40000004);
  for(const a of [73,2048,2055]){
    s.injectParity(a);
    assert.equal(startChain(cpu),undefined);
    assert.equal(cpu.memory[93],check.control);
    s.deposit(a,cpu.memory[a]);
  }
  const record=Uint8Array.of(4,5,6,7);
  assert.throws(()=>[...readChain(cpu,[record],0x120,2048,0,false,[new Set([1])])],/data check/);
  assert.deepEqual([...cpu.memory.slice(3072,3076)],[4,255,6,7]);
  assert.equal(cpu.memory[93],9);
  assert.equal(s.view.getUint16(94),0);
  s.injectParity(3074);
  const data=new Uint8Array(4);
  assert.equal(s.transfer({selector:0x120,address:3072,data,direction:'out'}).error,check.data);
  assert.deepEqual([...data],[4,255,6,7]);
  assert.equal(cpu.scratch[0x23],0);
});

test('4/75 arbitration separates wiring priority, channel number and CPU conflicts',()=>{
  const cpu=new StateMachine(assemble(' LR 7,7\n LR 7,7')),s=cpu.store;
  const issue=(selector,accessway,address)=>{
    s.route(selector,{accessway,rank:0,trunk:0,device:0});
    return s.issue({selector,address,direction:'in',data:Uint8Array.of(selector&255)});
  };
  const low=issue(0x120,2,2048),high=issue(0x342,0,2056),other=issue(0x253,3,2052);
  assert.equal(s.grant(2048),false);
  assert.ok(high.done&&!low.done&&!other.done);
  assert.equal(s.grant(0x40000),true);
  assert.ok(other.done&&low.done);
  assert.equal(s.overlaps,1);
  assert.equal(s.stalls,1);
  cpu.regs[8]=channelFlag(1)|channelFlag(2)|channelFlag(3);
  cpu.step();
  assert.equal(cpu.interruptWeight,12);
  assert.equal(cpu.memory[88],0x20);
  assert.equal(cpu.regs[3],channelFlag(2)|channelFlag(3));
  cpu.step();
  assert.equal(cpu.interruptWeight,16);
  assert.equal(cpu.memory[88],0x53);
});

test('4/75 same-channel completions follow trunk priority and reassert the flag',()=>{
  const cpu=new StateMachine(assemble(' LR 7,7\n LR 7,7')),s=cpu.store;
  for(const t of [2,1]){
    const selector=0x210+t;
    s.route(selector,{accessway:0,rank:1,trunk:t,device:0});
    s.issue({selector,address:2048,direction:'in',data:Uint8Array.of(t)});
  }
  cpu.regs[8]=flags.channel2;
  cpu.step();
  assert.equal(cpu.memory[88],0x11);
  assert.equal(cpu.regs[3],flags.channel2);
  assert.equal(cpu.memory[2048],2);
  cpu.step();
  assert.equal(cpu.memory[88],0x12);
  assert.equal(cpu.regs[3],0);
});

import { diagnosticMachine, diagnostics } from './docs/store-demo.js';
test('4/75 panel exercises real P1 protection, P4 parity and reversed interrupt order',()=>{
  const cpu=diagnosticMachine(),weights=[];
  for(const event of diagnostics(cpu)){
    if(event.transition&&cpu.interruptWeight!==undefined)weights.push(cpu.interruptWeight);
  }
  assert.deepEqual(weights,[92,4,12,20]);
  assert.equal(cpu.store.view.getUint32(2048),17);
  assert.equal(cpu.memory[88],0x23);
  assert.equal(cpu.state,1);
  assert.ok(cpu.done);
});

test('4/75 scratchpad parity covers both halves of an FP register and a load repairs them',()=>{
  const cpu=new StateMachine(assemble(' LDR 2,0\n LD 0,2048\n LDR 2,0'));
  cpu.injectScratchParity(0x71);
  cpu.fp[1]=99n;
  cpu.step();
  assert.equal(cpu.scratch[0x23],flags.machine);
  assert.equal(cpu.fp[1],99n);
  cpu.scratch[0x23]=0;
  cpu.store.view.setBigUint64(2048,0x4100000000000001n);
  cpu.step();
  cpu.step();
  assert.equal(cpu.scratch[0x23],0);
  assert.equal(cpu.fp[1],0x4100000000000001n);
});

test('4/75 four accesses need two modules and opposite words on each side',()=>{
  const s=new Store(new Uint8Array(524288));
  for(const address of [0x40000,0]){
    for(const channel of [0,1])
      s.issue({selector:channel<<8,address:2048+channel*4,direction:'in',data:new Uint8Array(4)});
    assert.equal(s.window(address,address+4),address?2:0);
  }
  assert.equal(s.window(0,8),1);
  assert.equal(s.overlaps,2);
});

test('EMAP E7.1 bounds a dispatch by the remaining process strobe', () => {
  const sys = new TimeShare(30, 8, 0, { strobe: 45, mask: 3 });
  const job = sys.submit('strobe', examples.squares);
  for (const expected of [30, 15, 30]) {
    assert.equal(sys.runSlice(), job);
    assert.equal(sys.grant, expected);
    assert.equal(job.error, '');
  }
});

test('E8.6 samples at strobe boundaries and prunes with the supplied mask', () => {
  const sys = new TimeShare(12, 24, 0, { strobe: 24, mask: 3 });
  sys.submit('sum', examples.squares, '', true);
  for (const expected of [0, 1, 1, 2, 2, undefined]) {
    sys.runSlice();
    assert.equal(sys.frames.find(f => f?.page === 3)?.history, expected);
  }
});

test('MANAGR.BASELIB follows the selected tree for commands and compiled references', async () => {
  const t = new Terminal('[]'), d = t.director;
  d.saveSource('TEXT', 'original');
  for (const tag of ['ONE','TWO']) {
    d.saveObject(tag, compile918(`%externalroutine list(%string(255) s)
%printtext '${tag}'
printstring(s)
%end
%externalroutine extra${tag}
%printtext '+'
%end
%endoffile`));
  }
  for (const mode of ['external','dynamic']) {
    d.saveObject(mode.toUpperCase(), compile918(`%begin
%${mode}routinespec list(%string(255) s)
%externalroutinespec extraone
extraone
list("ABC")
%endofprogram`));
  }
  for (const s of ['GUEST1','DEMO','USERLIB(A)','INSERTFILE(ONE)']) await t.line(s);
  const page = Buffer.alloc(4096);
  t.system.transfer(d.process, 0x3a000, page);
  const read = at => page.toString('ascii', at+1, at+1+page[at]);
  const pairs = Array.from({length:page.readUInt32BE(8)}, (_,i) =>
    [read(64+32*i),read(76+32*i)]);
  assert.equal(new Map(pairs).get('LIST'), 'BASEFILE');
  assert.equal(new Map(pairs).get('S#IOCP'), '#PERM');
  assert.equal(await t.line('LIST(Mixed Case)'), 'ONEMixed Case');
  assert.equal(await t.line('RUN EXTERNAL'), '+ONEABC');
  await t.line('USERLIB(B)');
  assert.equal(await t.line('LIST(TEXT)'), 'original');
  await assert.rejects(t.line('EXTRAONE()'), /Unknown command/);
  await assert.rejects(t.line('RUN EXTERNAL'), /Unresolved external/);
  await t.line('INSERTFILE(TWO)');
  await t.line('APPENDLIB(A)');
  // ONE is needed eagerly for EXTRAONE. Its duplicate LIST must never
  // displace TWO's entry, even when TWO is deferred.
  assert.equal(await t.line('LIST(Hi)'), 'TWOHi');
  for (const mode of ['EXTERNAL','DYNAMIC']) assert.equal(await t.line('RUN '+mode), '+TWOABC');
  await t.line('USERLIB(A)');
  assert.equal(await t.line('LIST(Back)'), 'ONEBack');
  await t.line('USERLIB(B)');
  await t.line('DESTROY(A)');
  await t.line('REMOVELIB(A)');
  assert.equal(await t.line('LIST(After)'), 'TWOAfter');
  await t.line('USERLIB()');
  assert.equal(await t.line('LIST(TEXT)'), 'original');
});

test('compiled BASEFILE entries use Director and return to their caller', async () => {
  const t = new Terminal('[]'), d = t.director;
  await t.line('GUEST1');
  await t.line('DEMO');
  d.saveSource('NOTE', 'Edinburgh\n');
  const src = `%begin
%externalroutinespec list(%string(63) s)
%dynamicroutinespec rename(%string(63) s)
%dynamicroutinespec destroy(%string(63) s)
list("NOTE,.TT")
rename("NOTE,OLDNOTE")
list("OLDNOTE")
destroy("OLDNOTE")
list("OLDNOTE")
%printtext 'Done'
%endofprogram`;
  // Left in the catalogue by a guest rebuild. These entries have the BCI ABI.
  d.saveObject('FCMDO', compile918(fileCommands));
  d.saveObject('SHOW', compile918(src));
  const before = t.revision;
  const services = [], cpu = d.cpu, step = cpu.step.bind(cpu);
  const state = new DataView(cpu.memory.buffer);
  cpu.step = () => {
    const service = cpu.state === 1 && cpu.pc === 0x10000 &&
      state.getUint32(q('CURRENT')) === d.process.record;
    step();
    if (service && !cpu.pageFault) services.push(Number(cpu.fp[0] >> 48n));
  };
  assert.equal(await t.line('RUN SHOW'), 'Edinburgh\nEdinburgh\nFile not found - OLDNOTEDone');
  assert.equal(t.last.inputWaits, 0);
  assert.equal(t.last.basefile, 0xe0);
  assert.equal(t.revision, before + 2);
  assert.deepEqual(services.slice(-7), [169,170,164,169,170,163,169]);
  assert.deepEqual(d.files().sort(), ['FCMDO','SHOW']);
  assert.equal(await t.line('HELP').then(x => x.includes('USERLIB')), true);
});

test('RUN prefers a nominated LIST even when it needs another BASEFILE entry', async () => {
  const t = new Terminal('[]'), d = t.director;
  await t.line('GUEST1');
  await t.line('DEMO');
  d.saveSource('NOTE', 'preserved');
  d.saveObject('USEROBJ',compile918(`%externalroutine list(%string(63) s)
%printtext 'Mine '
printstring(s)
%end
%endoffile`));
  d.saveObject('APP',compile918(`%begin
%dynamicroutinespec list(%string(63) s)
%externalroutinespec rename(%string(63) s)
rename("NOTE,CHANGED")
list("CHANGED")
%endofprogram`));
  await t.line('USERLIB(TOOLS)');
  await t.line('INSERTFILE(USEROBJ)');
  assert.equal(await t.line('RUN APP'), 'Mine CHANGED');
  assert.equal(t.last.basefile, 1 << 6);
  assert.equal(t.last.inputWaits, 0);
  await t.line('USERLIB()');
  assert.equal(await t.line('LIST CHANGED'), 'preserved');
});

test('BUILD sizes BASEFILE after discovering indirect calls in other modules', async () => {
  const t = new Terminal('[]'), d = t.director;
  await t.line('GUEST1');
  await t.line('DEMO');
  d.saveSource('NOTE', 'Edinburgh\n');
  d.saveObject('HELPER', compile918(`%externalroutine helper
%externalroutinespec rename(%string(63) s)
rename("NOTE,OTHER")
%end
%endoffile`));
  d.saveObject('APP', compile918(`%begin
%externalroutinespec list(%string(63) s)
%externalroutinespec helper
helper
list("OTHER")
%endofprogram`));
  assert.equal(await t.line('RUN APP'), 'Edinburgh\n');
  assert.equal(t.last.basefile, (1 << 5) | (1 << 6));
  assert.equal(t.last.inputWaits, 0);
});

test('BASEFILE crosses page faults and register block boundaries with both host ports closed', async () => {
  const sys = new TimeShare(128, 8, 4);
  const t = new Terminal('[]', false, sys), d = t.director;
  await t.line('GUEST1');
  await t.line('DEMO');
  d.saveObject('SHOW', compile918(`%begin
%dynamicroutinespec list(%string(63) s)
list("NOTE,                                            .TT")
%endofprogram`));
  sys.catalogueRequest = () => assert.fail('Host catalogue relay');
  const transfer = sys.transfer.bind(sys), resume = sys.resumeTerminal.bind(sys);
  sys.transfer = (job, ...args) => {
    assert.ok(!job.basefile && d.process.status !== 'child', 'Host transfer during a call');
    return transfer(job, ...args);
  };
  sys.resumeTerminal = job => {
    assert.ok(!job.basefile && d.process.status !== 'child', 'Host wake during a call');
    resume(job);
  };
  for (const n of [31,32,33,2048,2049]) {
    const line = 'Edinburgh'.repeat(230).slice(0,n);
    d.saveSource('NOTE', line);
    assert.equal(await t.line('RUN SHOW'), n > 2048 ? 'Listing exceeds terminal buffer' : line);
    assert.equal(t.last.inputWaits, 0);
    assert.ok(t.last.waits > 0);
  }
});

test('P2 routes interleaved BASEFILE calls to their own parent and retires an interrupted exchange', async () => {
  const sys = new TimeShare(128,12,8);
  const app = compile918(`%begin
%externalroutinespec list(%string(63) s)
list("NOTE")
%endofprogram`);
  const terminals = [];
  for (const name of ['FIRST','SECOND']) {
    const t = new Terminal('[]',false,sys);
    terminals.push(t);
    await t.line('GUEST1');
    await t.line('DEMO');
    t.director.saveSource('NOTE',name.repeat(28));
    t.director.saveObject('SHOW',app);
  }
  function launch(t) {
    t.director.interpret('RUN SHOW');
    return sys.submit('SHOW', t.director.buildProgram());
  }
  const [a,b] = terminals.map(launch);
  // Only execute machine slices. No Terminal.run to deliver or collect messages.
  while (sys.runSlice()) {}
  assert.equal(a.output, 'FIRST'.repeat(28));
  assert.equal(b.output, 'SECOND'.repeat(28));
  const c = launch(terminals[0]);
  while (sys.cpu.memory[c.record+125] !== 6) assert.ok(sys.runSlice());
  sys.control(c,'cancel');
  while (sys.runSlice()) {}
  assert.equal(c.status,'cancelled');
  assert.equal(terminals[0].director.process.status,'input');
  assert.equal(await terminals[0].line('RUN SHOW'), a.output);
});

test('NPROC19S basefile switches select Director names without replacing the caller', async () => {
  const t = new Terminal();
  await t.line('GUEST1');
  await t.line('DEMO');
  const d = t.director;
  d.systemName(2, 'TESTGLA');
  const names = () => [1, 2, 3, 4, 5].map(i => d.systemName(i));
  await t.line('#NEWBASE');
  assert.deepEqual(names(), ['MANAGR.NEWBASE', 'TESTGLA', 'SS#LIB', 'SS#LIB', 'MANAGR.NEWLIB']);
  assert.match(await t.line('#SETBASE(SUM)'), /NOT AN OBJECT FILE/);
  assert.equal(d.systemName(1), 'MANAGR.NEWBASE');
  await t.line('#setbase(imp918)');
  assert.deepEqual(names(), ['IMP918', 'TESTGLA', 'SS#LIB', 'SS#LIB', 'MANAGR.NEWLIB']);
  await t.line('#BASE');
  assert.deepEqual(names(), ['MANAGR.BASEFILE', 'TESTGLA', 'SS#LIB', 'SS#LIB', 'MANAGR.BASELIB']);
  assert.equal(t.director, d);
  assert.match(await t.line('#LISTSFI'), /BASE GLA : TESTGLA/);
  await t.line('LOGOFF');
  await t.line('GUEST1');
  await t.line('DEMO');
  assert.notEqual(t.director.process, d.process);
  assert.equal(t.director.systemName(2), 'TESTGLA');
});

test('Shared basefile stays connected until the owning process ends', async () => {
  const { Basefiles } = await import('./docs/basefiles.js');
  const site = new Basefiles();
  const terminals = ['MANAGR','GUEST1'].map(user =>
    new Terminal(undefined, false, undefined, user, '8d', site));
  for (const t of terminals) {
    await t.line(t.user);
    assert.match(await t.line('DEMO'), /PROCESS STARTED/);
  }
  const [m,g] = terminals;
  const a = m.director.process, b = g.director.process;
  assert.equal(m.system, g.system);
  assert.equal(m.director.baseRequest(246).standard, 2);
  assert.notEqual(a.record,b.record);
  assert.ok(site.codePages(a).length);
  assert.deepEqual(site.codePages(a), site.codePages(b));
  const header = new Uint8Array(5);
  site.transfer(b,0x140000,header);
  assert.deepEqual([...header],[4,35,66,67,73]);
  assert.throws(() => site.transfer(b,0x140000,header,true), /Read-only/);
  assert.throws(() => site.transfer(b,0x150000,header), /Unconnected/);
  assert.throws(() => site.transfer(b,site.codePages(b)[0][0],header,true), /Read-only/);
  assert.equal(g.director.baseRequest(245).flag,1);
  await g.line('#NEWBASE');
  assert.equal(m.director.baseRequest(246).standard,2);
  await g.line('LOGOFF');
  assert.equal(b.record,0);
  assert.equal(m.director.baseRequest(246).standard,1);
  await g.line('GUEST1');
  assert.match(await g.line('DEMO'),/NEWBASE missing/);
  assert.equal(m.director.baseRequest(246).standard,1);
  assert.match(await m.line('FILES'),/IMP918/);
  await m.line('LOGOFF');
  assert.equal(a.record,0);
  assert.deepEqual(site.runQueue,[]);
});

test('A cold basefile RDU pages in the connected entry and keeps each GLA private', async () => {
  const {Basefiles} = await import('./docs/basefiles.js');
  const pack = new Basefiles().pack();
  const bad = pack.slice();
  bad[0x10000] = 0;
  assert.throws(() => new Basefiles(4,bad), /Invalid packed basefile/);
  const machine = new Basefiles(4,pack);
  assert.equal(machine.rdu.reads,0);
  const jobs = [];
  for (const account of ['MANAGR','GUEST1']) {
    const t = new Terminal(undefined,false,undefined,account,'8d',machine);
    await t.line(account);
    assert.match(await t.line('DEMO'), /PROCESS STARTED/);
    const job = t.director.process;
    const entry = machine.entries.get(job);
    assert.equal(entry.pc,0x140010);
    assert.equal(entry.gla,0x1f0000);
    const reports = new Uint8Array(64);
    machine.transfer(job,entry.gla+4096,reports);
    const data = new DataView(reports.buffer);
    assert.deepEqual([2,34].map(i=>data.getUint16(i)),[1,6]);
    assert.deepEqual([12,16,20,44].map(i=>data.getUint32(i)),[0,entry.gla,32,jobs.length+1]);
    assert.match(await t.line('LIST SUM'), /%begin/i);
    jobs.push(t);
  }
  assert.ok(machine.rdu.reads > 0 && machine.rdu.reads <= 4);
  assert.equal(machine.installations,0);
  const [a,b] = jobs.map(t=>t.director.process);
  const gla = machine.entries.get(a).gla;
  const original = new Uint8Array(1), other = new Uint8Array(1);
  machine.transfer(a,gla,original);
  machine.transfer(b,gla,other);
  machine.transfer(a,gla,Uint8Array.of(other[0]^255),true);
  const check = new Uint8Array(1);
  machine.transfer(b,gla,check);
  assert.deepEqual(check,other);
  machine.transfer(a,gla,original,true);
  machine.transfer(a,gla+4095,Uint8Array.of(87),true);
  for (const t of jobs) await t.line('LOGOFF');
  const again = new Basefiles(4,machine.pack());
  for (const user of ['GUEST1','MANAGR']) {
    const t = new Terminal(undefined,false,undefined,user,'8d',again);
    await t.line(user);
    assert.match(await t.line('DEMO'),/PROCESS STARTED/);
    again.transfer(t.director.process,gla+4095,check);
    assert.equal(check[0],user==='MANAGR'?87:0);
    assert.match(await t.line('FILES'),/IMP918/);
  }
  assert.equal(again.installations,0);
});

test('Changing slot 2 takes effect on login and preserves the previous base GLA', async () => {
  const {Basefiles} = await import('./docs/basefiles.js');
  const site = new Basefiles();
  const t = new Terminal(undefined,false,undefined,'GUEST1','8d',site);
  const marker = new Uint8Array(1);
  for (const [expected, next, value] of [[0,'SECOND',87],[0,'',36],[87,'SECOND',87],[36,'',36]]) {
    await t.line(t.user);
    assert.match(await t.line('DEMO'), /PROCESS STARTED/);
    const job = t.director.process;
    const at = site.entries.get(job).gla + 4095;
    site.transfer(job,at,marker);
    assert.equal(marker[0],expected);
    t.director.systemName(2,next);
    site.transfer(job,at,Uint8Array.of(value),true);
    await t.line('LOGOFF');
  }
  assert.equal(site.installations,1);
});
