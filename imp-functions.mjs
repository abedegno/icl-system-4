// A small semantic subset of expressions encountered in the compiler.
// Match the record structure, including the closing alternatives. A partial
// match must never silently drop the rest of an expression.
import assert from 'node:assert/strict';
import { Machine } from './docs/machine.js';
export function lower(r, variable, names) {
  const a = r.record;
  const slot = (i) => variable(r.scope, a[i]);
  const rr = (op, x, y) => [op, x, y];
  const rx = (op, x, { B, D }, index = 0) => [op, x, index, B, D];
  function address(array, index, reg) {
    const code = [rx(0x58, reg, index)];
    if (!array.fixed) {
      assert.equal(array.width, 1);
      code.push(rx(0x5a, reg, array));
    } else {
      assert.ok([1, 2].includes(array.width));
      if (array.width === 2) code.push(rr(0x1a, reg, reg));
      code.push(rx(0x41, reg, { B: array.B, D: array.D + 16 - array.lower * array.width }, reg));
    }
    return code;
  }
  function matches(index, ...values) {
    return values.every((v, i) => v === null || a[index + i] === v);
  }
  // **reg,reference and assignment through a short integer name.
  if (a.length === 8 && matches(1, 24, 1, null, 2, null, 2, 2) && slot(5).ref) {
    const x = variable(r.scope, a[5], true);
    if (!x) return;
    if (x.width === 2) return [rx(0x58, a[3], x), rx(0x48, a[3], { B: a[3], D: 0 })];
  }
  if (
    a.length === 21 &&
    matches(1, 1, 18, 1, 4, null, 2, 2, 1, 2, 1, 7, 4, 2, 1, 0, null, 2, 2, 2, 4) &&
    a[16] >= 0 &&
    a[16] < 256
  ) {
    const x = variable(r.scope, a[5], true);
    if (!x) return;
    if (x.ref && x.width === 2)
      return [rx(0x58, 2, x), rx(0x41, 1, { B: 0, D: a[16] }), rx(0x40, 1, { B: 2, D: 0 })];
    if (x.size === 1 && !x.ref) return [[0x92, a[16], 0, x.B, x.D]];
  }
  // **reg,@array(subscript)
  if (a.length === 17 && matches(1, 24, 1, null, 1, null, 1, 1, 6, 4, 1, null, 2, 2, 2, 2, 2))
    return address(slot(5), slot(11), a[3]);
  // INTEGER(ADDR(byteArray(index [+ displacement]))) = value
  const extra = a.length - 47;
  if (
    (extra === 0 || extra === 7) &&
    names[a[5]] === 'INTEGER' &&
    names[a[11]] === 'ADDR' &&
    matches(
      1,
      1,
      44 + extra,
      1,
      31 + extra,
      null,
      1,
      1,
      24 + extra,
      4,
      1,
      null,
      1,
      1,
      15 + extra,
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
    ) &&
    (!extra || matches(26, 1, 2, 2, 1, 0, null, 2)) &&
    matches(26 + extra, 2, 2, 2, 2, 2, 2, 2, 2, 2, 1, 2, 1, 6, 4, 1, null, 2, 2, 2, 2, 4)
  ) {
    const value = slot(41 + extra),
      D = extra ? a[31] : 0;
    if (value.size !== 4 || value.ref || D < 0 || D > 4095) return;
    return [...address(slot(17), slot(23), 1), rx(0x58, 2, value), rx(0x50, 2, { B: 1, D })];
  }
  // %RESULT = INTEGER(ADDR(byteArray(index)) [+ displacement])
  if (
    !matches(
      1,
      1,
      a.length - 3,
      5,
      2,
      1,
      a.length - 8,
      4,
      1,
      null,
      1,
      1,
      24,
      4,
      1,
      null,
      1,
      1,
      15,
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
      2,
      2,
      2,
      2,
      2,
      2,
    ) ||
    names[a[9]] !== 'INTEGER' ||
    names[a[15]] !== 'ADDR'
  )
    return;
  let D = 0;
  if (a.length === 48 && matches(36, 1, 2, 2, 1, 0, null, 2, 2, 2, 2, 2, 4)) D = a[41];
  else if (a.length !== 41 || !matches(37, 2, 2, 2, 4)) return;
  return [...address(slot(21), slot(27), 1), rx(0x58, 1, { B: 1, D })];
}

export function verifyBodies(model, names) {
  const routines = [
    'POP',
    'POP123',
    'REPLACE123',
    'REPLACE1',
    'REPLACE2',
    'REPLACE3',
    'CLEARLIST',
    'FIND',
    'FIND3',
    'FROM123',
    'FROM12',
    'FROM1',
    'FROM2',
    'FROM3',
    'TOAR4',
    'TOAR8',
    'FROMAR4',
    'FROMAR8',
  ];
  const binaries = {};
  const code = 0x1000,
    outer = 0x3000,
    frame = 0x5000,
    store = 0x7000,
    dest = 0x9000,
    exit = 0xfffe;
  let runs = 0,
    steps = 0;
  for (const name of routines) {
    const scope = model.scopes.find((s) => s.name === name);
    const { parts, size } = scope.section;
    assert.ok(parts.length && parts.every((p) => p.kind !== 'gap'), name + ' incomplete');
    const body = Buffer.concat(parts.map((p) => Buffer.from(p.bytes)));
    assert.equal(body.length, size);
    assert.equal(body.readUInt16BE(size - 2), 0x07ff);
    binaries[name] = body.toString('hex');
    for (const key of [1, 2, 3, 4, 0]) {
      const cpu = new Machine({ bytes: new Uint8Array(), codeEnd: exit }, 65536);
      cpu.pc = code;
      cpu.memory.set(body, code);
      const v = new DataView(cpu.memory.buffer);
      cpu.regs[8] = frame;
      cpu.regs[9] = outer;
      cpu.regs[10] = code;
      v.setInt32(frame + 60, exit);
      const at = (n) => {
        const slot = model.variable(scope, names.indexOf(n));
        assert.ok([8, 9].includes(slot.B));
        return (slot.B === 8 ? frame : outer) + slot.D;
      };
      const put = (n, value) => v.setInt32(at(n), value);
      const cell = 16 * (key || 1);
      put('ASLIST', store);
      for (let j = 0; j < 3; j++) v.setInt32(store + j * 4, -1);
      for (let i = 1; i <= 4; i++) {
        const ptr = store + 16 * i;
        for (let j = 0; j < 3; j++) v.setInt32(ptr + 4 * j, 100 * j + i);
        v.setInt16(ptr + 14, i === 4 ? 0 : 16 * (i + 1));
      }
      const digits = Number(name.at(-1));
      const ptr = key === 0 ? -7 : key * 37;
      const analysis = at('A') + 30 + 2 * ptr;
      const data = Buffer.from('81fe03bc127080ff', 'hex').subarray(0, digits);
      if (name.startsWith('POP')) {
        put('CELL', dest);
        v.setInt16(dest, key * 16);
        put('ASL', 144);
        for (let j = 1; j <= (name === 'POP' ? 2 : 3); j++) put('S' + j, dest + 4 * j);
      } else if (name.startsWith('REPLACE')) {
        put('CELL', cell);
        for (const j of name.slice(7)) put('S' + j, -100 * Number(j) - key);
      } else if (name === 'CLEARLIST') {
        put('OPHEAD', dest);
        v.setInt16(dest, key * 16);
        put('ASL', 144);
      } else if (name.startsWith('FIND')) {
        put(name === 'FIND' ? 'LAB' : 'S3', key + (name === 'FIND' ? 100 : 200));
        put('LIST', 16);
      } else if (name.includes('AR')) {
        put('PTR', ptr);
        if (name.startsWith('TO')) cpu.memory.set(data, at('VALUE'));
        else {
          put('VALUE', dest);
          cpu.memory.set(data, analysis);
        }
      } else {
        put('CELL', cell);
        if (name.length > 5) for (let j = 1; j <= name.length - 4; j++) put('S' + j, dest + 4 * j);
      }
      while (!cpu.done) {
        assert.ok(
          cpu.steps < 150 && cpu.pc >= code && cpu.pc < code + size,
          name + ' PC ' + cpu.pc,
        );
        cpu.step();
      }
      if (name.startsWith('POP')) {
        assert.equal(v.getInt16(dest), key && key < 4 ? cell + 16 : 0);
        assert.equal(v.getInt32(at('ASL')), key ? cell : 144);
        if (key) assert.equal(v.getInt16(store + cell + 14), 144);
        for (let j = 1; j <= (name === 'POP' ? 2 : 3); j++)
          assert.equal(v.getInt32(dest + 4 * j), key ? 100 * (j - 1) + key : -1);
      } else if (name.startsWith('REPLACE')) {
        for (let j = 1; j <= 3; j++)
          assert.equal(
            v.getInt32(store + cell + 4 * (j - 1)),
            name.slice(7).includes(String(j)) ? -100 * j - key : 100 * (j - 1) + (key || 1),
          );
      } else if (name === 'CLEARLIST') {
        assert.equal(v.getInt16(dest), 0);
        assert.equal(v.getInt32(at('ASL')), key ? key * 16 : 144);
        assert.equal(v.getInt16(store + 78), key ? 144 : 0);
      } else if (name.startsWith('FIND')) {
        assert.equal(cpu.regs[1], key ? cell : -1);
        if (name === 'FIND3') assert.equal(v.getInt32(at('PREV3CL')), key ? cell - 16 : 64);
      } else if (name.includes('AR')) {
        const out = name.startsWith('TO') ? analysis : dest;
        assert.ok(data.equals(cpu.memory.slice(out, out + digits)), name);
      } else if (name.length > 5) {
        for (let j = 1; j <= name.length - 4; j++)
          assert.equal(v.getInt32(dest + 4 * j), 100 * (j - 1) + (key || 1));
      } else assert.equal(cpu.regs[1], 100 * (digits - 1) + (key || 1));
      runs++;
      steps += cpu.steps;
    }
  }
  console.log({ routines, runs, steps });
  return binaries;
}
