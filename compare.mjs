import { listingService } from './imp-listing.mjs';
import { faultService } from './imp-fault.mjs';
import { executeParser } from './imp-runner.mjs';
import { arrayService } from './imp-arrays.mjs';
import { runStream } from './imp-stream.mjs';
import { installConstants } from './imp-constants.mjs';
import { linkCompare } from './imp-compare.mjs';
import { installPname } from './imp-pname.mjs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { reader } from './imp-reader.mjs';
import { assemble } from './docs/usercode.js';
import { Machine } from './docs/machine.js';
import { literal, list } from './imp-builtins.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
import { emitRecords } from './imp-records.mjs';
// Reassemble COMPARE's inline code. Translate the selected high-level paths to
// Usercode explicitly. Host callbacks cover the remaining IMP built-ins.
const { source, lines, ops, table, trtabs, readLine, listing, tr } = reader(process.argv[2]);
const code = [];
const emit = (...rows) => code.push(...rows);
const name = (n) => (/^\d+$/.test(n) ? 'N' + n : n);
function inline(start, end, prefix = '') {
  const local = (n) => prefix + name(n);
  for (let i = start; i <= end; i++) {
    let s = lines[i - 1].split('!')[0].trim();
    if (!s || s.startsWith('%COMMENT') || i === 9107) continue;
    const label = /^(\w+):/.exec(s);
    if (label) {
      emit(local(label[1]) + ' EQU *');
      s = s.slice(label[0].length);
    }
    for (const part of s.split(';')) {
      const t = part.trim().replace('-> ', '->');
      if (!t) continue;
      const asm = /^\*([A-Z]+)_(.+)$/.exec(t);
      if (asm)
        emit(
          ' ' +
            asm[1] +
            ' ' +
            asm[2]
              .replace(/<(\w+)>/g, (_, n) => local(n))
              .replace(/'(.)'/g, (_, c) => c.charCodeAt(0)),
        );
      else if (/^->\w+$/.test(t)) emit(' B ' + name(t.slice(2)));
      else if (/^HIT=[01]$/.test(t)) emit(' MVI HIT,' + t.at(-1));
      else throw Error('Untranslated line ' + i + ' ' + t);
    }
  }
}
// The caller uses R13 as the link. COMPARE's recursive stack uses R11.
emit('COMPARE EQU *');
inline(9064, 9065);
emit(' ST 6,Q', ' BR 13');
inline(9068, 9187);
emit(' CLI 0(6),65', ' BL N3');
inline(9189, 9218);
emit(' B LIMIT');
inline(9220, 9222);
emit('DFULL B LIMIT');
inline(9224, 9228);

inline(9229, 9229);
inline(9239, 9246);
emit(' B NCONSTRET');
inline(9254, 9268);
inline(9271, 9281);
inline(9298, 9312);
emit('N1022 EQU *');
inline(9353, 9358);
// PNAME has its own local labels and returns to NAMELIST in R10.
emit('PNAME MVI HIT,0');
inline(8530, 8561, 'PN');
emit(' B LIMIT');
inline(8563, 8565, 'PN');
emit('PNDFULL B LIMIT');
inline(8567, 8572, 'PN');
emit('PNN3 BR 10');
// Decimal integer part of CONST (8473–8480) and its analysis record.
emit(
  'CONST CLI 0(6),48',
  ' BL U3',
  ' CLI 0(6),57',
  ' BH U3',
  ' SR 1,1',
  ' SR 2,2',
  'DIGIT MH 1,TEN',
  ' IC 2,0(6)',
  " S 2,=F'48'",
  ' AR 1,2',
  ' LA 6,1(6)',
  ' CLI 0(6),48',
  ' BL DECEND',
  ' CLI 0(6),57',
  ' BC 12,DIGIT',
  'DECEND ST 1,MNEM',
  ' ST 6,Q',
  ' MVI CTYPE,1',
  ' MVI HIT,1',
  ' BR 10',
  'CVALUE DS F',
  'CLOW DS F',
  'TOAR8 AR 1,1',
  ' MVC A+30(8,1),CVALUE',
  ' BR 10',
);
// READ LINE continuation service for TEXTTEXT. The host has already
// collected any continuation lines into the current token buffer.
emit(
  'NEXTTEXT L 1,Q',
  ' C 1,LENGTH',
  ' BNL N3',
  ' LA 1,1(1)',
  ' ST 1,Q',
  ' BR 9',
  'ARAD DS F',
  'QU DS F',
  'TEXTTEXT L 15,TEXTENTRY',
  ' BR 15',
  'TEXTENTRY DS F',
);
// CONSTLIST, lines 8275–8347. Byte constants with decimal repeats only.
// Use one contiguous output area instead of LPUT. R8 counts emitted bytes.
emit(
  'CONSTLIST SR 8,8',
  " L 9,=F'80000'",
  // Two-digit hex bytes used by the compiler's own OPC table.
  'ITEM CLI 0(6),88',
  ' BC 7,LITERAL',
  ' CLI 1(6),39',
  ' BC 7,N3',
  ' CLI 4(6),39',
  ' BC 7,N3',
  ' SR 1,1',
  ' LA 6,2(6)',
  ' BAL 14,NIBBLE',
  ' BAL 14,NIBBLE',
  ' LA 6,1(6)',
  ' B COPIES',
  'NIBBLE MH 1,SIXTEEN',
  ' SR 2,2',
  ' IC 2,0(6)',
  ' CLI 0(6),48',
  ' BL N3',
  ' CLI 0(6),57',
  ' BC 12,DECIMAL',
  ' CLI 0(6),65',
  ' BL N3',
  ' CLI 0(6),70',
  ' BH N3',
  " S 2,=F'7'",
  "DECIMAL S 2,=F'48'",
  ' AR 1,2',
  ' LA 6,1(6)',
  ' BR 14',
  'LITERAL CLI 0(6),39',
  ' BC 7,NUMBER',
  ' CLI 2(6),39',
  ' BC 7,N3',
  ' SR 1,1',
  ' IC 1,1(6)',
  ' LA 6,3(6)',
  ' B COPIES',
  'NUMBER BAL 14,UINT',
  " C 1,=F'255'",
  ' BH N3',
  'COPIES LR 4,1',
  ' LA 5,1',
  ' CLI 0(6),40',
  ' BC 7,SEND',
  ' LA 6,1(6)',
  ' BAL 14,UINT',
  ' LR 5,1',
  ' LTR 5,5',
  ' BC 12,N3',
  ' CLI 0(6),41',
  ' BC 7,N3',
  ' LA 6,1(6)',
  'SEND STC 4,0(8,9)',
  ' LA 8,1(8)',
  " C 8,=F'256'",
  ' BH LIMIT',
  ' BCT 5,SEND',
  ' CLI 0(6),44',
  ' BC 7,SENT',
  ' LA 6,1(6)',
  ' CLI 0(6),10',
  ' BC 7,ITEM',
  ' LA 6,1(6)',
  ' B ITEM',
  'SENT L 1,R',
  ' AR 1,1',
  ' ST 8,A+30(1)',
  ' SR 2,2',
  ' ST 2,A+34(1)',
  ' LA 1,4',
  ' A 1,R',
  ' ST 1,R',
  ' ST 6,Q',
  ' BR 10',
  'UINT SR 1,1',
  ' SR 2,2',
  ' CLI 0(6),48',
  ' BL N3',
  ' CLI 0(6),57',
  ' BH N3',
  'MORE MH 1,TEN',
  ' IC 2,0(6)',
  " S 2,=F'48'",
  ' AR 1,2',
  ' LA 6,1(6)',
  ' CLI 0(6),48',
  ' BL ENDUINT',
  ' CLI 0(6),57',
  ' BC 12,MORE',
  'ENDUINT BR 14',
);
const compiledEntries = [
  'CONSTRET',
  1004,
  1008,
  1009,
  1012,
  1013,
  1014,
  1015,
  1016,
  1017,
  1018,
  1019,
  1020,
  1021,
  10221,
  10222,
  10223,
  1023,
  1024,
  1025,
];
for (const id of compiledEntries) emit('N' + id + ' L 15,ENTRY' + id, ' BR 15');
for (const id of compiledEntries) emit('ENTRY' + id + ' DS F');
emit(
  'I DS F',
  'J DS F',
  'K DS F',
  'CC DS F',
  "ARSIZE DC H'480'",
  "CHECKSP DC X'01'",
  'MNEM DS F',
  'NEM DS F',
  'OPC DS F',
);
emit("FAULT C 1,=F'102'", ' BC 10,LIMIT', ' B SYNTAX');
for (const n of ['NEED', 'DONE', 'LIMIT', 'SYNTAX']) emit(n + ' B ' + n);
emit("SIXTEEN DC H'16'");
emit('U DS F', 'V DS F', "IMPS DC X'01'", "TEN DC H'10'");
for (const n of ['RA', 'RQ', 'RR', 'RS']) emit(n + ' DS F');
for (const n of ['RP', 'PP', 'ALT', 'MARKER']) emit(n + ' DS H');
for (const n of ['P', 'Q', 'R', 'QMAX', 'LINE', 'OLDLINE', 'LENGTH', 'STMTS', 'NUM'])
  emit(n + ' DS F');
emit(
  "QUICK DC F'11009'",
  "THIRTYTWO DC F'32'",
  "HH1 DC X'0047002F'",
  "HH2 DC X'00610035'",
  "NEXT DC F'1'",
  "NNAMES DC F'2047'",
  "DSIZE DC H'14329'",
  'HIT DS B',
  'CTYPE DS B',
  'A EQU 3900',
);
const bases = {
  SYMBOL: 8192,
  HASHALT: 15000,
  SALT: 15400,
  TRTABS: 16000,
  WORD: 18000,
  LETT: 23000,
};
for (const [n, at] of Object.entries(bases)) emit(n + " DC F'" + at + "'");
const image = assemble(code.join('\n'), ops);
assert.ok(image.bytes.length < 3900);
const cpu = new Machine(image, 1024 * 1024),
  m = cpu.memory,
  v = new DataView(m.buffer),
  regs = cpu.regs;
const sym = (n) => {
  assert.ok(image.symbols.has(n), n);
  return image.symbols.get(n);
};
const put = (n, x) => v.setInt32(sym(n), x),
  get = (n) => v.getInt32(sym(n));
const words = [
  ...source
    .split('SYMBOL( 1059: 2900)=')[1]
    .split(';')[0]
    .concat(';')
    .matchAll(/(-?\d+)\s*[,;]/g),
].map((x) => Number(x[1]));
assert.equal(words.length, 1842);
words.forEach((x, i) => v.setUint16(bases.SYMBOL + (1059 + i) * 2, x));
const salt = lines.slice(9057, 9061).join('').split('=')[1].replace(';', '').split(',').map(Number);
assert.equal(salt.length, 30);
salt.forEach((x, i) => v.setUint16(bases.SALT + i * 2, x));
const hash = table(54, 56);
assert.equal(hash.length, 219);
m.set(hash, bases.HASHALT);
m.set(trtabs, bases.TRTABS);
// The archived comment TRT stops at TAB and semicolon. READ LINE emits LF.
m[bases.TRTABS + 512 + 10] = 1;
const cc = 140000,
  stack = 65536,
  ar = sym('A') + 30;
const stops = new Map(['DONE', 'NEED', 'LIMIT', 'SYNTAX'].map((n) => [sym(n), n]));

import { compileSubset, encode } from './imp-subset.mjs';
const compiledBase = 300000;
const visits = new Uint32Array(m.length);
const executed = new Uint32Array(m.length);

put('CC', cc - 1);
const slot = (name) => {
  if (name === 'QP') return { reg: 6 };
  if (name === 'A') return { B: 0, D: ar, size: 2 };
  const D = sym(name === 'S' ? 'MNEM' : name);
  const size = { CTYPE: 1, HIT: 1, IMPS: 1, ARSIZE: 2, CHECKSP: 1, CC: 1, OPC: 1 }[name] ?? 4;
  return { B: 0, D, size, indirect: ['CC', 'OPC', 'NEM'].includes(name) };
};
// R12 addresses the translated code. R13 links FETCH AR to COMPARE,
// R10 links built-ins to their helpers and R9 handles text continuation.
const fetch = compileSubset(lines.slice(8619, 8629), {
  base: 12,
  slot,
  call(name, emit, arity) {
    assert.equal(arity, name === 'COMPARE' ? 0 : 2);
    const target = { COMPARE: 'COMPARE', READLINE: 'NEED', FAULT: 'FAULT' }[name];
    emit(0x45, 13, 0, 0, sym(target));
  },
});
fetch.requests.push([0x47, 15, 0, 0, sym('DONE')]);
// Preserve the original numeric labels. Only the continuation of the
// constant scanner needs a local entry name for the inline branch.
const formats = compileSubset(
  [
    ...lines.slice(9229, 9238),
    'CONSTRET:',
    ...lines.slice(9246, 9253),
    ...lines.slice(9268, 9270),
    ...lines.slice(9281, 9297),
    ...lines.slice(9312, 9344),
    ...lines.slice(9358, 9417).join('\n').replace(/%C\n/g, '').split('\n'),
  ],
  {
    base: 12,
    origin: fetch.pc + 4,
    slot,
    call(name, emit) {
      assert.ok(['PNAME', 'TEXTTEXT', 'CONSTLIST', 'CONST', 'TOAR8'].includes(name));
      emit(0x45, 10, 0, 0, sym(name));
    },
    external: { U3: sym('U3'), 1: sym('N1'), 2: sym('N2'), 3: sym('N3') },
  },
);
for (const id of compiledEntries) put('ENTRY' + id, compiledBase + formats.labels.get(String(id)));
const textLoop = compileSubset(
  lines
    .slice(8349, 8366)
    .map((row) => row.replace('%RETURN', '->TEXTEND'))
    .concat('TEXTEND:'),
  {
    base: 12,
    origin: formats.pc,
    slot,
    call(name, emit) {
      assert.ok(['READLINE', 'FAULT'].includes(name));
      emit(0x45, 9, 0, 0, sym(name === 'READLINE' ? 'NEXTTEXT' : 'LIMIT'));
    },
  },
);
put('TEXTENTRY', compiledBase + formats.pc);
for (const entry of compiledEntries) assert.ok(formats.labels.has(String(entry)));
const parserOps = [...fetch.requests, ...formats.requests, ...textLoop.requests, [7, 15, 10]];
assert.ok(textLoop.pc + 2 <= 4096);
m.set(parserOps.flatMap(encode), compiledBase);
let constants,
  serviceCalls = 0;
let pool = 180000;

const arrays = new Map();
const input = () => Buffer.from(m.buffer, regs[6], get('LENGTH') - regs[6] + 1).toString('latin1');
const branch = (n) => (cpu.pc = sym(n));
function service(line) {
  serviceCalls++;
  const declaration = line.replace(/\s/g, '');
  const width = declaration.includes('STRING')
    ? -Number(/STRING *\((\d+)\)/.exec(line)?.[1] ?? 0)
    : /SHORTINTEGERARRAY/.test(declaration)
      ? 2
      : /BYTEINTEGERARRAY/.test(declaration)
        ? 1
        : 4;

  const pos = ar + 2 * get('R');
  if (cpu.pc === sym('CONSTLIST')) {
    const result = /^[;\n]/.test(input())
      ? { n: 0, count: 0, data: Buffer.alloc(0) }
      : list(input(), width);

    if (!result) return branch('N3');
    // Stand in for LPUT with a retained, doubleword-aligned constant pool.
    assert.ok(pool + result.data.length < m.length);
    m.set(result.data, pool);
    regs[8] = result.count;
    regs[6] += result.n;
    arrays.set(get('LINE'), { count: result.count, data: result.data, at: pool });
    v.setInt32(pos, result.count);
    v.setInt32(pos + 4, pool);
    pool += (result.data.length + 7) & ~7;
    put('R', get('R') + 4);
    put('Q', regs[6]);
    cpu.pc = regs[10] & 0xffffff;
    return;
  }
  const item = literal(input());
  m[sym('HIT')] = item ? 1 : 0;
  cpu.pc = regs[10] & 0xffffff;
  if (!item) return;
  put('Q', regs[6] + item.n);
  if (item.str !== undefined) {
    m[sym('CTYPE')] = 5;
    v.setInt16(pos, 5);
    v.setInt16(pos + 2, item.str.length);
    m.set(Buffer.from(item.str, 'latin1'), pos + 4);
    put('R', get('R') + 1 + Math.ceil(item.str.length / 2));
  } else if (item.real !== undefined) {
    m[sym('CTYPE')] = 2;
    v.setBigUint64(sym('CVALUE'), item.real);
  } else {
    m[sym('CTYPE')] = 1;
    put('MNEM', item.value);
  }
}
function parse(line, lineNumber = 1, tokens) {
  const physical = line.split('\n');
  if (physical.some((l) => l.length > 72)) throw Error('Column 73 reached');
  let fed = false;

  m.fill(0, ar, ar + 1600);

  put('LINE', lineNumber);
  put('Q', cc);
  put('LENGTH', cc);
  cpu.pc = regs[12] = compiledBase;
  regs[11] = stack;
  const before = cpu.steps;
  let max = 0;
  while (!stops.has(cpu.pc) || (!fed && cpu.pc === sym('NEED'))) {
    if (cpu.pc === sym('NEED')) {
      const record = tokens ?? Buffer.concat(physical.map((l) => readLine(l)));
      assert.ok(record.length < 32000);
      m.set(record, cc);
      m.fill(0, cc + record.length, cc + record.length + 256);
      put('LENGTH', cc + record.length - 1);
      cpu.pc = regs[13] & 0xffffff;
      fed = true;
      continue;
    }
    if (cpu.steps - before > (constants ? 3000000 : 300000))
      throw Error('step limit ' + cpu.pc + ' ' + lineNumber + ' ' + line);
    if (
      !constants &&
      ((cpu.pc === sym('CONSTLIST') && tokens) ||
        (cpu.pc === sym('CONST') && !/^\d+(?![\d.@])/.test(input())))
    ) {
      service(line);
      continue;
    }
    visits[cpu.pc]++;
    // EX runs a storage instruction without transferring control to its address.
    if (constants && m[cpu.pc] === 0x44) {
      const index = m[cpu.pc + 1] & 15,
        addr = v.getUint16(cpu.pc + 2),
        base = addr >>> 12;
      executed[((index ? regs[index] : 0) + (base ? regs[base] : 0) + (addr & 4095)) & 0xffffff]++;
    }
    cpu.step();
    max = Math.max(max, regs[11] - stack);
  }
  const out = constants?.collect();
  if (out) arrays.set(lineNumber, out);
  const status = stops.get(cpu.pc);
  if (status === 'DONE') {
    assert.equal(regs[11], stack);
    if (!tokens) assert.equal(get('Q'), get('LENGTH') - (line.endsWith(';') ? 1 : 0));
    assert.equal(get('OLDLINE'), lineNumber);
  }
  return {
    line,
    consumed: get('Q') - cc,
    far: get('QMAX') - cc,
    status,
    steps: cpu.steps - before,
    depth: max / 32,
    record: Array.from({ length: Math.min(get('R'), 780) }, (_, i) => v.getInt16(ar + 2 * i)),
  };
}
// Simulate the upper-case source convention, preserving the payload of strings.
function upper(s) {
  return s.replace(/'(?:[^']|'')*'|[a-z]+/g, (t) => (t.startsWith("'") ? t : t.toUpperCase()));
}
const examples = new Map();
function checkProgram(file, expected) {
  const program = readFileSync(new URL('examples/' + file + '.imp', import.meta.url), 'utf8');
  const records = [];
  examples.set(file, { source: Buffer.from(upper(program), 'latin1'), expected });
  const physical = program.trimEnd().split('\n');
  const before = cpu.steps;
  for (let i = 0; i < physical.length; i++) {
    const number = i + 1;
    let line = physical[i];
    if (!line.trim() || line.trim().startsWith('!')) continue;
    while (line.endsWith(',')) line += '\n' + physical[++i];
    const result = parse(upper(line), number);
    assert.equal(result.status, 'DONE', JSON.stringify(result));
    records.push(result);
    if (line.includes('ebcdic(') && line.includes('%const')) assert.equal(regs[8], 91);
    if (line.includes('letters(') && line.includes('%const')) {
      assert.equal(regs[8], 23);
      assert.equal(Buffer.from(m.slice(80000, 80023)).toString(), 'ABCDEFGHJKLMNPRSTUVWXYZ');
    }
  }
  assert.deepEqual(
    records.map((r) => r.record[1]),
    expected,
  );
  console.log(
    file,
    records.length,
    'statements',
    cpu.steps - before,
    'instructions',
    Math.max(...records.map((r) => r.depth)),
    'frames',
  );
  return records;
}
const greeting = checkProgram('hello', [12, 1, 1, 8]);
assert.equal(greeting[1].record[5], 0x4865);
checkProgram('squares', [12, 7, 1, 2, 1, 3, 1, 1, 8]);
checkProgram('checksum', [12, 17, 17, 7, 1, 1, 2, 1, 1, 1, 3, 1, 1, 1, 1, 1, 1, 1, 1, 8]);
assert.equal(get('STMTS'), 33);
for (const bad of ['%BEGIN EXTRA', 'I=', '%CYCLE I=1,1', "%PRINTTEXT 'NO", '%INTEGER'])
  assert.equal(parse(bad).status, 'SYNTAX', bad);
assert.equal(parse('!HELLO').status, 'NEED');
assert.equal(get('STMTS'), 33);
assert.deepEqual(parse('123:').record, [1, 4, 123]);
assert.deepEqual(parse('%ENDOFPROGRAM').record, [1, 8, 1]);
m[sym('IMPS')] = 0;
assert.equal(parse('%TRUSTEDPROGRAM').status, 'SYNTAX');
m[sym('IMPS')] = 1;
const start = lines.slice(1, 4).map((line, i) => parse(line, i + 2));
assert.ok(start.every((r) => r.status === 'DONE'));
assert.deepEqual(start[0].record, [2, 12]);
assert.deepEqual(start[1].record, [3, 20]);
const ids = parse('%INTEGER I,J').record.slice(-2);
assert.notEqual(ids[0], ids[1]);
assert.deepEqual(start[2].record.slice(0, -1), [4, 7, 1, 1, 3, 3, ...ids]);
const assignment = parse('I=J').record;
assert.deepEqual([assignment[5], assignment[14]], ids);
console.log('Compiler opening records, name references, labels, comments and error paths verified');
const opc = lines.slice(5, 29).join('\n');
const result = parse(opc, 6);
assert.equal(result.status, 'DONE');
assert.equal(result.record[1], 17);
const expected = opc
  .split('=')[1]
  .replace(/\s|;/g, '')
  .split(',')
  .map((t) => Number(t.replace(/X'(.+)'/, '0x$1')));
assert.equal(expected.length, 121);
assert.equal(regs[8], expected.length);
assert.deepEqual([...m.slice(80000, 80121)], expected);
console.log('All 121 compiler OPC bytes verified');
function parseCompiler() {
  pool = 180000;
  arrays.clear();
  const failures = [],
    records = [];
  m.fill(0, bases.WORD, bases.LETT + 14330);
  put('NEXT', 1);
  const physical = lines.slice(0, 9420);
  let nextLine = 0;
  function tokenise(i, quote = 0) {
    assert.equal(i, nextLine++);
    const bytes = Buffer.from(readLine(physical[i], quote));
    assert.equal(bytes.at(-1), 10);
    return bytes.toString('latin1', 0, bytes.length - 1);
  }
  const display = (s) =>
    s
      .replace(/[\x80-\xff]/g, (c) => '%' + String.fromCharCode(c.charCodeAt(0) - 128))
      .replace(/([A-Z])%(?=[A-Z])/g, '$1');
  put('STMTS', 0);
  const begin = cpu.steps;
  // READ LINE encodes %C as 0xc3. A comma inside a constant array keeps
  // its newline. Other statements on the same line resume at COMPARE's Q.

  for (let i = 0; i < physical.length; i++) {
    const number = i + 1;
    let row = tokenise(i);
    while (
      row.endsWith('\xc3') ||
      (row.endsWith(',') && !row.startsWith('!') && lines[number - 1].includes('ARRAY'))
    ) {
      if (row.endsWith('\xc3')) row = row.slice(0, -1);
      else row += '\n';
      row += tokenise(++i);
    }
    let buffer = Buffer.from(row + '\n', 'latin1');
    while (buffer.length > 1) {
      const line = lines[number - 1].slice(0, 72);
      let r = parse(line, number, buffer);
      if (r.status === 'SYNTAX') {
        // TEXTTEXT can request another physical line in quoted mode.
        const rest = buffer.toString('latin1').slice(r.far);
        const quote = /^['"]/.exec(rest)?.[0] ?? /['"]$/.exec(rest)?.[0];
        if (quote && rest.split(quote).length === 2) {
          let next;
          do {
            next = tokenise(++i, quote.charCodeAt(0));
            buffer = Buffer.concat([buffer, Buffer.from(next + '\n', 'latin1')]);
          } while (!next.includes(quote));
          r = parse(line, number, buffer);
        }
      }
      if (r.status === 'NEED') {
        assert.ok([10, 29].includes(r.record[1]));
        assert.equal(r.consumed, buffer.length - 1);
        break;
      }
      if (r.status !== 'DONE' || r.consumed <= 0) {
        failures.push([number, r.status, r.far, display(buffer.toString('latin1').slice(0, 85))]);
        break;
      }
      records.push(r);
      if (number === 6) assert.deepEqual([...arrays.get(6).data], expected);
      if (number === 30) {
        assert.equal(regs[8], 121);
        const names = Array.from({ length: 121 }, (_, j) =>
          arrays
            .get(30)
            .data.subarray(j * 4, j * 4 + 4)
            .toString('latin1')
            .replaceAll('\0', ''),
        );
        const spelling = lines
          .slice(29, 53)
          .join('')
          .split('=')[1]
          .replace(/[\s;]/g, '')
          .split(',')
          .map((x) => (x === '0' ? '' : x.replace(/^M?'|'$/g, '')));
        assert.deepEqual(names, spelling);
        put('OPC', arrays.get(6).at);
        put('NEM', arrays.get(30).at);
      }
      buffer = buffer.subarray(r.consumed);
    }
  }
  const steps = cpu.steps - begin;
  console.log({
    physicalLines: nextLine,
    statements: records.length,
    failures: failures.length,
    parserInstructions: steps,
    arrays: arrays.size,
  });
  for (const f of failures) console.log(...f.slice(0, 3), f[3].trim());

  assert.deepEqual(failures, []);
  assert.equal(nextLine, 9420);
  assert.equal(records.length, 9024);
  assert.equal(records.length, get('STMTS'));
  assert.deepEqual(records.at(-1).record, [9420, 8, 1]);
  for (const [n, { count, data, at }] of arrays) {
    const bounds = /\((-?\d+):(-?\d+)\)/.exec(lines[n - 1].replace(/\s/g, ''));
    if (count) assert.equal(count, Number(bounds[2]) - Number(bounds[1]) + 1, 'array line ' + n);
    assert.ok(data.equals(m.subarray(at, at + data.length)));
  }
  assert.ok(arrays.get(54).data.equals(hash));
  assert.ok(arrays.get(71).data.equals(trtabs));
  for (const [number, values] of [
    [8873, words],
    [9058, salt],
  ]) {
    const data = arrays.get(number).data;
    values.forEach((value, j) => assert.equal(data.readUInt16BE(2 * j), value & 65535));
  }
  if (!constants) {
    assert.equal(parse('*ZZZZ_1,2').status, 'SYNTAX');
    assert.equal(parse('*SVC_1').record[4], 10);
  }

  // Regression baseline from the separate host mnemonic lookup implementation.
  const digest = createHash('sha256')
    .update(JSON.stringify(records.map((r) => r.record)))
    .digest('hex');
  assert.equal(digest, '79fd9101435d76f855b54d4f344ed42ea00fa3ed5a4feec84a531772a212ac18');
  console.log('Analysis record SHA-256', digest);
  const names = Array.from({ length: 2048 }, (_, i) => {
    const at = v.getUint16(bases.WORD + i * 2) + bases.LETT;
    return Buffer.from(m.slice(at + 1, at + 1 + m[at])).toString('latin1');
  });
  return { records, names, digest, steps };
}
const initialMemory = m.slice();
const initialRegs = regs.slice();
const firstPass = parseCompiler();
const { emitCode, compileStream, ...report } = emitRecords(
  source,
  ops,
  firstPass.records,
  firstPass.names,
  parserOps,
  parse,
  trtabs,
);
const generated = Buffer.from(report.bootstrapResult.parser, 'hex');
assert.ok(generated.length < 4096);
m.set(initialMemory);
regs.set(initialRegs);
cpu.cc = 0;
m.set(generated, compiledBase);
visits.fill(0);
const pname = installPname(report, m, sym);
const secondPass = parseCompiler();
pname.calls = visits[pname.entry];
assert.ok(pname.calls > 0);
report.bootstrapResult.pname = pname;
console.log('Compiled PNAME', pname);
// Keep the standalone relocation listing separate from the linked parser.
// A target may have executable code in the latter while the surrounding
// procedure still contains gaps in the general-purpose section listing.
const linked = report.references
  .filter((r) => (r.landsOn === 'gap' || r.translated) && [8861, 8528].includes(r.section))
  .map((ref) => {
    const label = /^(\w+):/.exec(lines[ref.target - 1])[1];
    const address =
      ref.section === 8528
        ? pname.entry + ref.D
        : formats.labels.has(label)
          ? compiledBase + formats.labels.get(label)
          : sym((ref.section === 8528 ? 'PN' : '') + name(label));
    assert.ok(
      address < image.bytes.length ||
        (address >= pname.entry && address < pname.entry + pname.size) ||
        (address >= compiledBase && address < compiledBase + generated.length),
    );
    return { source: ref.line, target: ref.target, label, address, visits: visits[address] };
  });
assert.equal(linked.length, 22);
report.bootstrapResult.linked = linked;
console.log(
  'Parser targets',
  linked.length,
  'visited',
  linked.filter((r) => r.visits).length,
  'unvisited',
  linked.filter((r) => !r.visits).map((r) => r.label),
);

// Exercise unary plus and both name-pool overflow paths independently
// of the archived compiler. The archive itself fits the normal allocation.
assert.equal(parse('I=+1').status, 'DONE');
const dsize = v.getUint16(sym('DSIZE'));
v.setUint16(sym('DSIZE'), 1);
try {
  assert.equal(parse('%INTEGER UNSEENDECLARATION').status, 'LIMIT');
  assert.equal(parse('UNSEENASSIGNMENT=1').status, 'LIMIT');
} finally {
  v.setUint16(sym('DSIZE'), dsize);
}
for (const entry of linked) {
  entry.probeVisits = visits[entry.address] - entry.visits;
  assert.ok(visits[entry.address] > 0, 'Unvisited ' + entry.label);
}
assert.equal(secondPass.digest, firstPass.digest);
assert.deepEqual(secondPass.names, firstPass.names);
console.log(
  'Third-generation emitters reproduced the parser subset and all 1,023 inline instructions',
);
// Third pass. Keep the comparison data outside the emulated address space.
assert.ok(image.bytes.length <= 2300);
m.set(initialMemory);
regs.set(initialRegs);
cpu.cc = 0;
visits.fill(0);
m.set(generated, compiledBase);
installPname(report, m, sym);
const full = linkCompare({ report, lines, slot, sym, m, compiledBase, fetch, formats, emitCode });
console.log('COMPARE', full.size, full.inline, full.patched);
const expectedArrays = new Map(arrays);
constants = installConstants({ lines, m, sym, slot, emitCode });
const priorCalls = serviceCalls;
const streamMemory = m.slice();
const finalPass = parseCompiler();
assert.equal(serviceCalls, priorCalls);
assert.deepEqual(
  finalPass.records.map((r) => r.record),
  firstPass.records.map((r) => r.record),
);
assert.deepEqual(finalPass.names, firstPass.names);
assert.equal(finalPass.digest, firstPass.digest);
assert.deepEqual(arrays, expectedArrays);
const countLabels = () =>
  Object.fromEntries(
    Object.entries(full.labels).map(([n, d]) => [
      n,
      visits[full.entry + d] + executed[full.entry + d],
    ]),
  );
const hits = countLabels();
const calls = Object.fromEntries(
  ['CONST', 'CONSTLIST', 'TEXTTEXT', 'PNAME'].map((n) => [n, visits[sym(n)]]),
);
console.log('Full COMPARE calls', calls, 'entries', visits[full.entry]);
for (const n of ['CONST', 'CONSTLIST']) assert.equal(calls[n], visits[constants.images[n].base]);
assert.equal(calls.CONSTLIST, 26);
assert.equal(visits[full.entry], visits[sym('COMPARE')]);
assert.ok(visits[full.entry] >= 9024);
assert.equal(calls.PNAME, pname.calls);
assert.equal(full.inline, 271);
assert.equal(full.patched, 173);
full.verification = {
  steps: finalPass.steps,
  hostConstantCalls: serviceCalls - priorCalls,
  digest: finalPass.digest,
  records: finalPass.records.length,
  calls,
  hits,
  entries: visits[full.entry],
};
assert.equal(parse('I=+1').status, 'DONE');
const real = parse("I=R'4110000000000000'");
assert.equal(real.status, 'DONE');
assert.deepEqual(real.record.slice(14, 19), [2, 0x4110, 0, 0, 0]);
const comment = parse('!', 1, Buffer.from('!' + 'A'.repeat(300) + '\n'));
assert.equal(comment.status, 'NEED');
assert.equal(comment.consumed, 301);
assert.equal(parse('*ZZZZ_1,2').status, 'SYNTAX');
assert.equal(parse('*SVC_1').record[4], 10);
for (const [literal, value] of [
  ["K'17'", 15],
  ["B'101'", 5],
  ["X'CAFEBABE'", 0xcafebabe],
  ["M'ABCD'", 0x41424344],
  ["''''", 39],
  ['2147483647', 2147483647],
]) {
  const result = parse('I=' + literal);
  assert.equal(result.status, 'DONE', literal);
  assert.equal(((result.record[15] << 16) | (result.record[16] & 65535)) >>> 0, value, literal);
}
for (const line of ['I=', "I=X'G'", "I=B'2'", "I=R'FA'", 'I=2147483648'])
  assert.equal(parse(line).status, 'SYNTAX', line);

v.setUint16(sym('DSIZE'), 1);
try {
  assert.equal(parse('%INTEGER UNSEENDECLARATION').status, 'LIMIT');
  assert.equal(parse('UNSEENASSIGNMENT=1').status, 'LIMIT');
} finally {
  v.setUint16(sym('DSIZE'), dsize);
}
const after = countLabels();
full.verification.extra = Object.keys(after).filter((n) => hits[n] === 0 && after[n] > 0);
assert.equal(Object.keys(after).length, 68);
assert.deepEqual(full.verification.extra, ['26', '30', '1019', '10221', 'DFULL']);
assert.ok(Object.values(after).every((x) => x > 0));
assert.equal(serviceCalls, priorCalls);
console.log('All 68 COMPARE labels reached. Additional probes covered', full.verification.extra);
report.bootstrapResult.constants = constants.images;
report.bootstrapResult.compare = full;
const minpermSource = readFileSync(process.argv[2] + '/minperms.txt', 'latin1');
report.bootstrapResult.stream = runStream({
  image: streamMemory,
  source,
  lines,
  listing,
  tr,
  ops,
  sym,
  slot,
  compiledBase,
  fetch,
  formats,
  bases,
  ar,
  cc,
  stack,
  emitCode,
  compileStream,
  listingImage: listingService(assemble(minpermSource, ops)),
  perm13: arrayService(minpermSource, ops),
  relocatedPerm20: faultService(readFileSync(process.argv[2] + '/ibm_iperm97s.txt', 'latin1'), ops, 1600),
  perm20: faultService(readFileSync(process.argv[2] + '/ibm_iperm97s.txt', 'latin1'), ops),
  expectedArrays,
  finalPass,
});
const program = report.bootstrapResult.stream.program;
for (const [file, { source, expected }] of examples) {
  const { records } = executeParser(program, source);
  assert.deepEqual(
    records.map((r) => r[1]),
    expected,
    file,
  );
}
assert.throws(
  () => executeParser(program, Buffer.from('%BEGIN\nI=\n%ENDOFPROGRAM\n')),
  /SYNTAX at physical line 2/,
);
assert.throws(() => executeParser(program, Buffer.from('%BEGIN\n')), /EOF at physical line 1/);
console.log('Independent image passed three example programs, syntax and EOF checks');
if (process.argv[3]) writeFileSync(process.argv[3], JSON.stringify(report, null, 2) + '\n');
