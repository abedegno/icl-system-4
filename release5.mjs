import { assemble } from './docs/usercode.js';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { compileArchive, start } from './docs/imp-self.js';
import { base, gla, frame, linkObject } from './docs/imp-object.js';

if (!process.argv[2]) throw Error('Usage: node release5.mjs allimpc1.txt [reference.lis [output.lis|--test-scope|--trace TEST.imp]]');
const source = readFileSync(process.argv[2]);
assert.equal(
  createHash('sha256').update(source).digest('hex'),
  '9055bf56e2ba07bf5aa41d92a0765a97acc68490a887a952b2d08887c5b53cd9',
);
// A separate counterfactual experiment. Never write a listing for it or
// change either the archived file or the program fed to Release 5.
const testScope = process.argv[4] === '--test-scope';
const compiler = testScope
  ? Buffer.from(source.toString('latin1').replace('WORD(W1)>NEXT', 'WORD(W1)>=NEXT'), 'latin1')
  : source;
if (testScope) console.warn('Experiment only, clearing the dictionary slot at NEXT');
const obj = compileArchive(compiler);
console.log('IMP 9/18 compiled Release 5', obj.count, obj.sizes);
assert.equal(obj.count, 6314);
assert.deepEqual(obj.sizes, [74328, 1096, 0, 1496, 3584, 80504]);
// Use the numbered rows for Ackermann and the archived compiler for
// ALLIMPC1. Neither compilation reads bytes from the C records.
const reference = process.argv[3] && readFileSync(process.argv[3], 'latin1');
if (process.argv[3]) assert.ok(reference, 'Empty listing');
function extractSource(listing) {
  const hash = createHash('sha256').update(listing, 'latin1').digest('hex');
  const counts = new Map([
    ['4a952c1b77f74fd0d7356771b502528d84c0abf6bfc28d7d760b1ada1da767cb', 10],
    ['680f859b28d3b9329b6563812e5b604aa6b99777b780b80f9663ed68b6907750', 4273],
  ]);
  const rows = listing.split('\n').filter(line => /^ *[0-9]+[ ']   /.test(line));
  assert.equal(rows.length, counts.get(hash), 'Unrecognised Release 5 listing');
  const printed = rows.map((line, i) => {
    assert.equal(Number(line.slice(0, 6)), i + 1);
    // READLINE indents continuations of quoted text at nesting level 3.
    // Keeping the listing's spaces here would change literal contents.
    if (line[6] === "'") {
      assert.ok([335, 350, 387, 407].includes(i + 1));
      return line.slice(18);
    }
    return line.slice(10);
  });
  if (testScope) assert.equal(rows.length, 4273, 'Use the compiler listing for --test-scope');
  if (rows.length === 10) return printed.join('\n') + '\n';
  // Release 5 takes logical lines. The 9/18 archive splits 20 lines
  // with %C. One three-line comment is printed as three separate comments.
  const body = source.toString('latin1')
    .replace(/(MULTIPLIER|HOLDING)%C\n/g, '$1\n!')
    .replace(/%C *\n */g, '');
  const logical = body.trimEnd().split('\n');
  assert.equal(logical.length, rows.length - 6);
  for (const [i, line] of logical.entries())
    assert.equal(line.replaceAll(' ', ''), printed[i + 6].replaceAll(' ', ''), 'Source line ' + (i + 7));
  // Retain the line numbers of the five commented-out alternative controls.
  return "%CONTROL X'1FFF0110'\n" + '!\n'.repeat(5) + body;
}
// Re-run the independent source in the 4/75 archive, including its controls.
const trace = process.argv[4] === '--trace';
function archivedTest() {
  assert.ok(reference && process.argv[5], 'Supply the compiler listing and TEST.imp');
  const bytes = readFileSync(process.argv[5]);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),
    '8000b067a0d9e0265e044b4c7c1c076cad53a1577ef01062cf8c637514f82315');
  return bytes.toString('latin1');
}
const input = trace ? archivedTest() : reference ? extractSource(reference) : `%BEGIN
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
if (reference) v.setUint32(3404, 7900000);
const r = c.regs,
  mem = c.memory;
for (let i = 0; i < 64; i++) v.setUint32(base + 256 + 4 * i, i * 4096);
// Bind the archived 4/75 decoder at the same boundary as the guest IMP
// command. Release 5 reuses its code buffer on every RECODE call.
const decoded = [];
if (reference) {
  const body = readFileSync('docs/intexts.txt','latin1').split('%SYSTEMROUTINE DECODE')[1]
    .split('!\n\n%SYSTEMINTEGERFN RTINFO')[0];
  const decoder = compileArchive(Buffer.from('%SYSTEMROUTINE RECODE' + body
    .replace('S = S&','BASE=S-BASE\n          S = S&') + '%ENDOFFILE\n','latin1'));
  linkObject(c, { ...decoder, links: decoder.links.filter(l => l.kind !== 11) },
    services, frame, 2300000, 30000);
}
// These addresses apply only to the pinned 9/18 build above. Observe the
// length-prefixed names after PNAME stores their length byte.
const watches = [
  ['%ROUTINE CCOND(%INTEGER IU,NEARLAB',2281,'NEARLAB','FARLAB'],
  ['%INTEGER JJ,JJJ,KK,RR',2288,'RR','PTYPEP'],
  ['%INTEGER LDLINK,JJ',2288,'LDLINK','JJ'],
].map(([key,offset,name,replacement])=>({start:input.indexOf(key),offset,name,replacement}));
let seen = false;
function observe() {
  const item = watches[0];
  if (!item || cursor < item.start) return;
  const pos = 73200 + item.offset;
  const text = Buffer.from(mem.buffer, pos+1, mem[pos]).toString('latin1');
  if (!seen) seen = text === item.name;
  else if (text !== item.name) {
    assert.equal(text,item.replacement);
    console.log('LETT',item.offset,item.name,'overwritten by',text);
    watches.shift();
    seen = false;
  }
}
let handoff;
let cursor = 0,
  status = reference ? 0 : 118;
while (!c.done && c.steps < 100000000) {
  if (trace && c.pc === 2005028) observe();
  const fn = c.pc - base;
  if (handoff && c.pc === handoff.ret) {
    const { begin, ca } = handoff;
    let address = ca;
    for (const line of Buffer.from(mem.slice(begin, v.getUint32(3400))).toString().split('\n')) {
      if (!line.trim()) continue;
      const [short, hex] = line.trim().split(/\s+/);
      assert.equal(parseInt(short, 16), address & 65535);
      const full = address.toString(16).toUpperCase().padStart(8, '0');
      decoded.push('C ' + full + '    ' + line.slice(4).trimStart());
      address += hex.length / 2;
    }
    handoff = undefined;
  }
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
  } else if (fn === 1216) {
    // RECODE(START, FINISH, CA) passes the full code offset in word 18.
    handoff = { ret, begin: v.getUint32(3400), ca: v.getUint32(r[11] + 72) };
    r[12] = r[14] = c.pc = 2300000;
    r[13] = 30000;
    continue;
  } else if (fn === 1220) {
    if (r[0] === 1 || r[0] === 2) {
      assert.ok(cursor < input.length);
      r[1] = input.charCodeAt(cursor);
      if (r[0] === 1) cursor++;
    } else if (r[0] === 5 || r[0] === 3) {
      r[0] = 5;
      c.pc = base + 1512;
      continue;
    } else if (r[0] === 7) {
      const to = v.getUint32(3400);
      mem.set(mem.slice(r[1] + 1, r[1] + 1 + mem[r[1]]), to);
      v.setUint32(3400, to + mem[r[1]]);
    } else throw Error('Unexpected IOCP ' + r[0]);
  } else if (fn === 1208 || fn === 1212) {
    const b = v.getBigUint64(r[11] + 64);
    assert.ok(!(b >> 63n));
    const fraction = b & 0xffffffffffffffn;
    let exponent = b >> 56n;
    const shift = 4n * (exponent - 78n);
    const integer = fraction << shift;
    let residual = fraction - (integer >> shift);
    if (fn === 1208) {
      while (residual && residual < 0x10000000000000n) {
        residual <<= 4n;
        exponent--;
      }
      c.fp[1] = residual ? (exponent << 56n) | residual : 0n;
    } else {
      assert.ok(!residual && integer <= 0x7fffffffn);
      r[1] = Number(integer);
    }
  } else throw Error('Unexpected service ' + fn);
  for (let i = 7; i <= 14; i++) r[i] = v.getInt32(r[11] + 4 * i);
  c.pc = ret;
}
assert.ok(c.done);
if (!reference) assert.equal(status, 0);
function listing(cpu, view) {
  return Buffer.from(cpu.memory.slice(6000000, view.getUint32(3400)))
    .toString()
    .trim();
}
const log = listing(c, v);
if (testScope) {
  const expected = reference.split('\n').filter(line => line.startsWith('C '));
  const first = expected.findIndex((line, i) => decoded[i] !== line);
  assert.match(log, /7071 STATEMENTS COMPILED SUCCESSFULLY/);
  assert.match(log, /CODE OCCUPIES 97600 BYTES/);
  assert.equal(decoded.length, 25609);
  assert.ok(expected[first].startsWith('C 0000E14C '));
  console.log(log.slice(log.lastIndexOf('7071 STATEMENTS')));
  console.log(decoded.length, 'C rows. First difference', expected[first], decoded[first]);
} else if (reference) {
  const expected = reference.split('\n').filter(line => line.startsWith('C '));
  assert.equal(decoded.length, expected.length);
  for (const [i, line] of expected.entries())
    assert.equal(decoded[i], line, 'Code row ' + (i + 1));
  const faults = log.match(/^\*.*FAULT .*/gm) ?? [];
  if (expected.length === 65) {
    assert.match(log, /11 STATEMENTS COMPILED SUCCESSFULLY/);
    assert.deepEqual(faults, []);
  } else {
    assert.equal(expected.length, 25603);
    assert.match(log, /CODE OCCUPIES 97536 BYTES.*TOTAL +111360 BYTES/);
    // Keep compiler diagnostics visible independently of the code comparison.
    assert.deepEqual(faults, [
      '* 2620   FAULT 16 NEARLAB',
      '* 3224   FAULT 16 RR',
      '* 3925   FAULT 16 LDLINK',
    ]);
    console.warn('Known discrepancy with the reference listing\n' + faults.join('\n'));
  }
  console.log(decoded.length, 'matching C rows');
  if (trace) assert.equal(watches.length,0);
  else if (process.argv[4]) writeFileSync(process.argv[4], decoded.join('\n') + '\n', {flag: 'wx'});
} else {
  runExample();
}

function runExample() {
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
}
