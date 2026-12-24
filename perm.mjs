// Offline integration test against unmodified Edinburgh archive files.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { assemble, emasOperations } from './docs/usercode.js';
import { Machine } from './docs/machine.js';

if (!process.argv[2]) throw Error('Usage: node perm.mjs DIRECTORY');
function read(file, digest) {
  const data = readFileSync(join(process.argv[2], file + '.txt'));
  assert.equal(createHash('sha256').update(data).digest('hex'), digest, file);
  return data.toString('latin1');
}
const ops = emasOperations(
  read('asss', 'ac41bed927fefff6286522339dbea8e6d022966a41375b1e1de729edd126d3da'),
);
const min = read('minperms', 'fa81a78b807779c619c1d6295c22930e7ccd920ec4a3b90b05145f6e6d961f9c');
const mu = read('muperms', '2d9f4d67a4f376fe78967e1b9193f96278e20e518420cb11486a146321e3ca03');
const ibm = read(
  'ibm_iperm97s',
  'afd41059d873ca605072ce1b24575cdc3e5a558ade8553a4d907daeef1632749',
);
console.log(ops.size, 'EMAS table entries verified');
function extract(src, start, end, extra = '') {
  const lines = src.split('\n');
  const body = lines.slice(start - 1, end);
  const image = assemble([lines.find((s) => /^RA +EQU /.test(s)), extra, ...body].join('\n'), ops);
  console.log(
    body[0].split(' ')[0],
    image.codeEnd,
    'code bytes',
    Buffer.from(image.bytes).toString('hex'),
  );
  return image;
}
function run(m) {
  while (!m.done && m.pc !== 0x300 && m.steps < 100) m.step();
  assert.ok(m.done || m.pc === 0x300, 'step limit');
}
const print = extract(min, 148, 152);
assert.deepEqual(print.bytes, extract(mu, 148, 152).bytes);
assert.deepEqual(print.bytes, extract(ibm, 209, 213).bytes);
for (let length = 0; length <= 255; length++) {
  const m = new Machine(print);
  m.regs[15] = 512;
  m.memory[512] = length;
  m.regs[2] = -1;
  run(m);
  assert.ok(m.done);
  assert.deepEqual(
    [m.regs[1], m.regs[2], m.regs[15]],
    [512, length, 512 + 2 * Math.ceil((length + 1) / 2)],
  );
}
console.log('NPT1 passed all 256 lengths');
const compare = extract(min, 307, 324);
assert.deepEqual(compare.bytes, extract(ibm, 506, 523).bytes);
const strings = [
  '',
  'a',
  'b',
  'aa',
  'ab',
  'ba',
  'abc',
  'abcde',
  '\x00',
  '\xff',
  'z'.repeat(254),
  'z'.repeat(255),
  'z'.repeat(254) + 'a',
].map((s) => Buffer.from(s, 'latin1'));
for (const a of strings)
  for (const b of strings) {
    const m = new Machine(compare);
    m.regs[15] = compare.codeEnd;
    m.regs[1] = 512;
    m.regs[2] = 1024;
    m.memory.set([a.length, ...a], 512);
    m.memory.set([b.length, ...b], 1024);
    run(m);
    assert.ok(m.done);
    assert.equal(m.cc, b.compare(a) < 0 ? 1 : b.compare(a) > 0 ? 2 : 0);
  }
console.log('STRCMP1 passed', strings.length ** 2, 'ordered comparisons');
const cycle = extract(
  ibm,
  441,
  452,
  'RUNFLT1 EQU 768\n' + ibm.split('\n').slice(409, 411).join('\n'),
);
let valid = 0,
  invalid = 0;
for (let p = -8; p <= 8; p++)
  for (let q = -4; q <= 4; q++)
    for (let end = -8; end <= 8; end++) {
      const m = new Machine(cycle);
      m.pc = cycle.symbols.get('TVC1');
      m.regs[15] = cycle.codeEnd;
      m.regs[1] = p;
      m.regs[2] = 512;
      const mem = new DataView(m.memory.buffer);
      mem.setInt32(512, q);
      mem.setInt32(516, end);
      run(m);
      const count = (end - p) / q;
      if (Number.isInteger(count) && count >= 0) {
        assert.ok(m.done);
        assert.equal(m.regs[3], count || 0);
        valid++;
      } else {
        assert.equal(m.pc, 768);
        assert.equal(m.regs[0], 3);
        invalid++;
      }
    }
console.log('TVC1 passed', valid, 'returns and', invalid, 'invalid cycles');
const full = assemble(min, ops);
assert.deepEqual(
  [full.bytes.length, full.instructions.length, full.symbols.size],
  [2936, 333, 235],
);
console.log(
  'MINPERM assembled',
  full.bytes.length,
  'bytes',
  full.instructions.length,
  'instructions',
  full.symbols.size,
  'symbols',
);
const sym = (name) => {
  assert.ok(full.symbols.has(name), name);
  return full.symbols.get(name);
};
const header = new DataView(full.bytes.buffer);
for (const [i, label] of ['PEND', 'BASE', 'PERMGLA', 'PLOADATA'].entries())
  assert.equal(header.getInt32(i * 4), sym(label));
assert.equal(sym('PAGES'), sym('BASE') + 256);
for (let i = 0; i <= 24; i++) assert.equal(header.getInt32(sym('PAGES') + 4 * i), 4096 * i);
const called = new Set(),
  subjects = new Set();
const io = 4080,
  ret = 4094;
function init(entry) {
  const cpu = new Machine(full);
  const m = cpu.memory,
    v = new DataView(m.buffer),
    r = cpu.regs;
  cpu.pc = sym(entry);
  r[11] = sym('WKSTART');
  r[12] = sym('BASE');
  r[13] = sym('USERGLA');
  r[15] = ret;
  // Supply a stand-in address for the external IOCP transfer vector.
  v.setInt32(sym('IOCPEP'), r[12]);
  v.setInt32(sym('IOCPEP') + 4, r[13]);
  v.setInt32(sym('IOCPEP') + 8, io);
  function execute(stop = ret) {
    for (let i = 0; i < 500; i++) {
      if (cpu.pc === stop) return;
      called.add(cpu.pc);
      assert.ok(full.instructions.includes(cpu.pc), entry + ' outside code ' + cpu.pc);
      if (m[cpu.pc] === 0x44) {
        const at = cpu.pc;
        const base = m[at + 2] >> 4,
          index = m[at + 1] & 15;
        const subject =
          ((base ? r[base] : 0) + (index ? r[index] : 0) + (v.getUint16(at + 2) & 4095)) & 0xffffff;
        assert.ok(full.instructions.includes(subject));
        subjects.add(subject);
      }
      cpu.step();
    }
    assert.fail('Step limit ' + entry);
  }
  return { cpu, v, r, m: cpu.memory, execute };
}
for (let i = 0; i <= 44; i++) {
  const label = i ? 'P' + i : 'BASE';
  assert.equal(sym(label), sym('BASE') + i * 4);
  const { cpu } = init(label);
  called.add(cpu.pc);
  cpu.step();
  const target = min.split('\n')[14 + i].trim().split(/\s+/)[2].split(',').at(-1);
  assert.equal(cpu.pc, sym(target), label);
}
console.log('Header, page constants and 45 entry branches passed');
function put(m, at, s) {
  m.set([s.length, ...Buffer.from(s, 'latin1')], at);
}
function get(m, at) {
  return Buffer.from(m.slice(at + 1, at + 1 + m[at])).toString('latin1');
}
for (const a of strings)
  for (const b of strings) {
    const { cpu, r, m, execute } = init('P35');
    r[1] = 3000;
    r[2] = 3300;
    m.set([a.length, ...a], 3000);
    m.set([b.length, ...b], 3300);
    execute();
    assert.equal(cpu.cc, b.compare(a) < 0 ? 1 : b.compare(a) > 0 ? 2 : 0);
  }
console.log('Full STRCMP1 passed');
for (const text of ['', 'apple', 'aab', 'banana', 'abcdef', 'aaaaa', 'z'.repeat(254) + 'a']) {
  for (const delim of ['', 'a', 'ab', 'an', 'aa', 'b', 'xyz', 'apple', 'banana', 'z']) {
    const { cpu, v, r, m, execute } = init('P28');
    r[1] = 3000;
    r[2] = 3300;
    put(m, 3000, delim);
    put(m, 3400, text);
    v.setInt32(3300, 3400);
    v.setInt32(3312, 3700);
    execute();
    const idx = text.indexOf(delim);
    assert.equal(cpu.cc, idx < 0 ? 1 : 0, text + '/' + delim);
    assert.ok(m.slice(sym('NTRTAB'), sym('NTRTAB') + 256).every((x) => !x));
    if (idx < 0) continue;
    assert.equal(get(m, 3700), text.slice(0, idx));
    assert.equal(v.getInt32(3304), idx + delim.length);
    cpu.pc = sym('P29');
    execute();
    assert.equal(get(m, 3700), text.slice(idx + delim.length));
  }
}
console.log('NRES1 and NREND passed');
for (const count of [-1, 0, 1, 2, 7, 128, 255]) {
  const { r, m, execute, cpu } = init('P14');
  r[1] = 65;
  r[2] = count;
  if (count <= 0) {
    execute();
    continue;
  }
  execute(io);
  assert.equal(r[0], 7);
  assert.equal(get(m, r[1]), 'A'.repeat(count));
  cpu.pc = r[15] & 0xffffff;
  execute();
  assert.equal(r[11], sym('WKSTART'));
}
console.log('PC0 passed');
for (const n of [-2147483648, -100, -1, 0, 1, 9, 10, 123456789, 2147483647]) {
  for (const width of [0, 1, 5, 10, 15, 127]) {
    const { r, m, execute } = init('P4');
    r[1] = n;
    r[2] = width;
    execute(io);
    const expected = (n < 0 ? String(n) : ' ' + n).padStart(width + 1);
    assert.equal(get(m, r[1]), expected, n + ' width ' + width);
  }
}
console.log('W0 passed');
for (const size of [1, 2, 4, 8]) {
  for (const bounds of [
    [[0, 0]],
    [[2, 6]],
    [[-3, 4]],
    [
      [1, 3],
      [2, 6],
    ],
    [
      [1, 3],
      [1, 4],
      [1, 2],
    ],
  ]) {
    const { r, v, execute } = init('P13');
    const start = r[11],
      dv = 3000;
    v.setInt32(r[13] + 36, dv);
    v.setInt32(sym('PTOPSTRE'), 4000);
    v.setInt16(dv, bounds.length);
    v.setInt16(dv + 2, size);
    let total = 1,
      offset = 0;
    for (const [i, [lo, hi]] of bounds.entries()) {
      v.setInt32(dv + i * 12 + 4, lo);
      v.setInt32(dv + i * 12 + 8, hi);
      offset += lo * total;
      total *= hi - lo + 1;
    }
    execute();
    assert.equal(v.getInt32(dv + bounds.length * 12), total);
    assert.equal(r[0], start - offset * size);
    assert.equal(r[1], start);
    assert.equal(r[2], dv);
    assert.equal(r[11], start + Math.ceil((total * size) / 8) * 8);
  }
}
for (const [lo, hi, fault] of [
  [3, 1, 28],
  [0, 1000, 4],
]) {
  const { r, v, execute } = init('P13');
  v.setInt32(r[13] + 36, 3000);
  v.setInt32(sym('PTOPSTRE'), 4000);
  v.setInt16(3000, 1);
  v.setInt16(3002, 4);
  v.setInt32(3004, lo);
  v.setInt32(3008, hi);
  execute(sym('RUNFLT1'));
  assert.equal(r[0], fault);
}
console.log('AD0 passed');
for (const entry of ['P19', 'P32', 'P40']) {
  const { r, v, m, execute, cpu } = init(entry);
  const g = r[13],
    head = g + 200;
  r[4] = 100;
  r[10] = ret - 8;
  v.setInt32(g + 28, 100);
  m[g + 5] = 1;
  v.setInt32(g + 12, 200);
  v.setInt32(g + 32, 200);
  v.setInt32(g + 8, 300);
  v.setInt32(head, 40);
  v.setInt32(head + 4, 48);
  v.setInt32(head + 8, 56);
  v.setInt32(head + 12, 216);
  v.setInt16(g + 358, 4);
  v.setInt32(head + 24, 0x12000020);
  v.setUint32(head + 28, 0xa0000000);
  execute();
  assert.equal(v.getInt32(g), 300);
  assert.equal(m[g + 5], 0);
  assert.deepEqual(
    [0, 4, 8, 12, 24].map((i) => v.getInt32(head + i)),
    [g + 340, g + 348, g + 356, 4, 0x12000020 + 300],
  );
  cpu.pc = sym('P40');
  execute();
  assert.equal(v.getInt32(head), g + 340);
}
console.log('RTI1, NEWLINK and LINKUP passed');
for (let n = 0; n <= 255; n++) {
  const { r, m, execute } = init('P30');
  r[15] = 3000;
  put(m, 3000, 'x'.repeat(n));
  execute(io);
  assert.equal(r[1], 3000);
  assert.equal(
    new DataView(m.buffer).getInt32(sym('WKSTART') + 260),
    3000 + 2 * Math.ceil((n + 1) / 2),
  );
}
console.log('Full NPT1 passed');
for (const entry of ['P28', 'P29']) {
  for (const capacity of [2, 3]) {
    const { r, v, m, execute } = init(entry);
    r[1] = 3000;
    r[2] = 3300;
    put(m, 3000, '!');
    put(m, 3400, 'abc!');
    v.setInt32(3300, 3400);
    v.setInt32(3308, 3 + (entry === 'P28' ? 1 : 0));
    v.setInt32(3312, (capacity << 24) + 3700);
    execute(capacity === 2 ? sym('CPE1') : ret);
    if (capacity === 3) assert.equal(get(m, 3700), 'abc');
  }
}
{
  const { r, v, m, execute } = init('P40');
  const g = r[13],
    head = g + 200;
  m[g + 5] = 1;
  v.setInt32(g + 32, 200);
  v.setInt32(head, 12);
  v.setInt32(head + 4, 400);
  v.setInt32(head + 8, 350);
  v.setInt32(g + 404, 3100);
  v.setInt16(g + 352, 8);
  v.setUint32(head + 12, 0x40000000 + 216);
  v.setInt32(head + 24, 0x12000000 + 400);
  v.setUint32(head + 28, 0xc0000000);
  execute();
  assert.deepEqual(
    [0, 4, 8, 12, 24].map((i) => v.getInt32(head + i)),
    [3112, 3100, g + 350, 8, 0x12000000 + 3100],
  );
}
{
  const { r, v, execute } = init('URTENTRY');
  v.setInt32(sym('UHDCODE'), 3000);
  r[1] = ret - 3000;
  const saved = r.slice(4, 15);
  execute();
  for (const [i, n] of saved.entries()) assert.equal(v.getInt32(r[11] + 16 + 4 * i), n);
}
{
  const { r, v, execute, cpu } = init('IDIAGS');
  v.setInt32(r[11] + 64, 123);
  v.setInt32(r[11] + 52, 345);
  execute(sym('TOJCL'));
  assert.deepEqual([r[0], r[13]], [123, 345]);
  assert.throws(() => cpu.step(), /IDL reached/);
}
console.log('Capacity checks, external linkage, URTENTRY and IDIAGS passed');
console.log(called.size, 'distinct instruction addresses executed directly');
assert.deepEqual(
  full.instructions.filter((i) => !called.has(i) && !subjects.has(i)),
  [sym('TOJCL'), sym('URTENTRY') + 10],
);
console.log(subjects.size, 'distinct EX subjects');
if (process.argv[3]) {
  const prefix = process.argv[3];
  writeFileSync(prefix + '.bin', full.bytes);
  writeFileSync(
    prefix + '.json',
    JSON.stringify(
      {
        symbols: Object.fromEntries(full.symbols),
        literals: Object.fromEntries(full.literals),
        instructions: full.instructions,
        direct: [...called],
        subjects: [...subjects],
      },
      null,
      2,
    ) + '\n',
  );
}
