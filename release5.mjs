import { assemble } from './docs/usercode.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { compileArchive, start } from './docs/imp-self.js';
import { base, gla, frame } from './docs/imp-object.js';

if (!process.argv[2]) throw Error('Usage: node release5.mjs path/to/allimpc1.txt');
const source = readFileSync(process.argv[2]);
assert.equal(
  createHash('sha256').update(source).digest('hex'),
  '9055bf56e2ba07bf5aa41d92a0765a97acc68490a887a952b2d08887c5b53cd9',
);
const obj = compileArchive(source);
console.log('IMP 9/18 compiled Release 5', obj.count, obj.sizes);
assert.equal(obj.count, 6314);
assert.deepEqual(obj.sizes, [74328, 1096, 0, 1496, 3584, 80504]);
const input = `%BEGIN
%INTEGER I,J
I=0
%CYCLE J=1,1,10
I=I+J*J
%REPEAT
WRITE(I,0)
%ENDOFPROGRAM
`;

// Limit the host service bridge to calls made by this example.
const services = new Map([
  ['S#COM', 1200],
  ['S#SETCOM', 1204],
  ['S#FRACPT', 1208],
  ['S#INT', 1212],
  ['RECODE', 1216],
  ['S#IOCP', 1220],
]);
const { cpu: c, v } = start(obj, 8388608, services);
const r = c.regs,
  mem = c.memory;
for (let i = 0; i < 64; i++) v.setUint32(base + 256 + 4 * i, i * 4096);
let cursor = 0,
  status = 118;
while (!c.done && c.steps < 2000000) {
  const fn = c.pc - base;
  if (fn < 1200 || fn > 1220) {
    c.step();
    continue;
  }
  const ret = r[15] & 0xffffff;
  if (fn === 1200) {
    assert.ok(r[0] === 2 || r[0] === 24);
    r[1] = r[0] === 2 ? gla + 64 : status;
  } else if (fn === 1204) {
    assert.equal(r[0], 24);
    status = r[1];
  } else if (fn === 1220) {
    if (r[0] === 1 || r[0] === 2) {
      assert.ok(cursor < input.length);
      r[1] = input.charCodeAt(cursor);
      if (r[0] === 1) cursor++;
    } else if (r[0] === 5) {
      c.pc = base + 1512;
      continue;
    } else throw Error('Unexpected IOCP ' + r[0]);
  } else if (fn === 1208 || fn === 1212) {
    const b = v.getBigUint64(r[11] + 64);
    const fraction = b & 0xffffffffffffffn;
    const shift = 4n * ((b >> 56n) - 78n);
    const integer = fraction << shift;
    assert.ok(b >> 63n === 0n && integer <= 0x7fffffffn && integer >> shift === fraction);
    const x = Number(integer);
    if (fn === 1208) c.fp[1] = 0n;
    else r[1] = x;
  } else throw Error('Unexpected service ' + fn);
  for (let i = 7; i <= 14; i++) r[i] = v.getInt32(r[11] + 4 * i);
  c.pc = ret;
}
assert.ok(c.done);
assert.equal(status, 0);
function listing(cpu, view) {
  return Buffer.from(cpu.memory.slice(6000000, view.getUint32(3400)))
    .toString()
    .trim();
}
const log = listing(c, v);
console.log(log);
assert.match(log, /8 STATEMENTS COMPILED SUCCESSFULLY/);
const sections = [112, 168, 60, 4].map((length, i) => {
  assert.equal(v.getUint32(base + 3052 + i * 4), length);
  const addr = v.getUint32(base + 3020 + i * 4);
  return mem.slice(addr, addr + length);
});
sections.push(new Uint8Array());
// Bind this program's PERM vector directly. Release 5 has an older object format.
const { cpu, v: view } = start(
  { sections, links: [{ kind: 12, offset: 92, name: 'I#PERM' }] },
  8388608,
);
// P17 cycle check adapted from TVC1 in ibm_iperm97s. An invalid cycle
// traps instead of entering the full PERM fault handler.
view.setUint32(base + 68, 0x47f0c760);
cpu.memory.set(
  assemble(` LM 2,3,0(2)
 LTR 0,2
 BC 8,1500(12)
 SR 3,1
 LR 2,3
 SRDA 2,32
 DR 2,0
 LTR 2,2
 BC 7,1500(12)
 LTR 3,3
 BCR 10,15
 BC 15,1500(12)`).bytes,
  base + 1888,
);
while (!cpu.done && cpu.steps < 10000) cpu.step();
assert.ok(cpu.done);
assert.equal(view.getInt32(frame + 76), 385);
assert.equal(listing(cpu, view), '385');
console.log('Release 5 program printed', listing(cpu, view), 'after', cpu.steps, 'instructions');
