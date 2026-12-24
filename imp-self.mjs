import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

import { Machine } from './docs/machine.js';
import { loadObject,origin,gla,frame,base,file } from './docs/imp-object.js';

function loadBootstrap(
  m,
  cpu,
  overlay,
  state,
  value,
  get,
  words,
  { lputAdapterAddress, sectionOne },
) {
  const v = new DataView(m.memory.buffer),
    cv = new DataView(cpu.memory.buffer);
  m.memory.set(Buffer.from(overlay.perm20, 'base64').subarray(80), base + 80);
  m.memory.set(Buffer.from(overlay.declarations.lputAdapter, 'base64'), lputAdapterAddress);
  m.memory.set(cpu.memory.subarray(sectionOne, sectionOne + value('CA')), origin);
  const raw = get('GLADATA'),
    shared = get('SHARED'),
    priv = get('PRIVATEAREA');
  m.memory.set(cpu.memory.subarray(shared, shared + value('SSTL')), shared);
  m.memory.set(cpu.memory.subarray(priv, priv + value('CONSTPTR')), priv);
  m.memory.set(cpu.memory.subarray(raw + 108, raw + value('GLACA')), gla + 108);
  for (let i = 0; i < get('RELCOUNT'); i++) {
    const rel = cv.getUint32(get('RELOCS') + 4 * i),
      at = rel & 0xffffff;
    v.setUint32(gla + at, cv.getUint32(raw + at) + (rel >>> 24 === 5 ? priv : shared));
  }
  for (const name of ['LPUT', 'IOCP', 'RECODE']) {
    const at = (words(name)[1] >>> 16) * 4;
    m.memory.set(state.test.memory.subarray(state.gla + at, state.gla + at + 16), gla + at);
  }
  v.setUint32(gla, shared);
  v.setUint32(gla + 64, 1);
  v.setUint32(gla + 68, 950000);
  v.setUint32(gla + 92, base);
}
function collect(m, readObject) {
  const v = new DataView(m.memory.buffer),
    result = readObject(m, base);
  assert.equal(result.state, 2);
  const sizes = Array.from({ length: 6 }, (_, i) => v.getUint32(base + 3072 + 4 * i));
  // LOAD DATA rounds the shared and private tails up to doubleword boundaries.
  assert.deepEqual(
    sizes.slice(0, 3),
    result.sections.slice(0, 3).map((s) => s.length),
  );
  assert.equal(sizes[3], (result.sections[3].length + 7) & ~7);
  const sharedBase = v.getUint32(base + 3032);
  result.sections[3] = m.memory.slice(sharedBase, sharedBase + sizes[3]);
  assert.equal(
    sizes[5],
    sizes.slice(0, 5).reduce((a, b) => a + b),
  );
  const privateBase = v.getUint32(base + 3116),
    extent = v.getUint32(base + 3120);
  assert.equal((extent + 7) & ~7, sizes[4]);
  const sections = [...result.sections, m.memory.slice(privateBase, privateBase + sizes[4])];
  const links = [];
  for (let p = privateBase + v.getUint32(base + 3044); p < v.getUint32(base + 3104); p += 24) {
    const kind = v.getUint32(p),
      extra = v.getUint32(p + 4),
      offset = v.getUint32(p + 8);
    const length = m.memory[p + 12];
    assert.ok(length <= 8);
    const name = Buffer.from(m.memory.subarray(p + 13, p + 13 + length)).toString('latin1');
    links.push({ kind, extra, offset, name });
  }
  const main = Buffer.from(m.memory.slice(base + 3096, base + 3101)).toString('latin1');
  assert.equal(main, '\x04S#GO');
  return { main, links, sizes, sections };
}

function run(m, source, readObject, fault, expected = 9024) {
  const v = new DataView(m.memory.buffer);
  // The loader supplies a prepared main frame. RTI1 returns to the entry prologue.
  v.setUint16(base + 76, 0x07ff);
  for (let i = 0; i < 64; i++) v.setUint32(base + 256 + 4 * i, i * 4096);
  const map = gla + 3072;
  v.setUint32(map + 46 * 4, file);
  // IMPS enables TRUSTEDPROGRAM. OPT keeps short branches in range.
  v.setUint32(map + 27 * 4, 0x81007e);
  v.setUint32(file, source.length + 24);
  v.setUint32(file + 4, 24);
  m.memory.set(source, file + 24);
  const listing = 6000000;
  v.setUint32(3400, listing);
  v.setUint32(3404, 8000000);
  execute(m, fault, 150000000);
  const summary = Buffer.from(m.memory.subarray(listing, v.getUint32(3400))).toString('latin1');
  assert.ok(summary.includes(expected + ' STATEMENTS COMPILED'), summary.slice(-160));
  assert.equal(v.getInt32(map + 24 * 4), 0);
  assert.equal(v.getInt32(map + 47 * 4), expected);
  return collect(m, readObject);
}

function execute(m, fault, budget) {
  const v = new DataView(m.memory.buffer);
  m.pc = origin;
  m.regs[11] = frame;
  m.regs[13] = gla;
  m.regs[10] = origin;
  try {
    while (!m.done && m.steps < budget) {
      if (m.pc === fault) throw Error('Compiler fault ' + v.getInt32(m.regs[11] + 64));
      m.step();
    }
  } catch (cause) {
    throw Error('Self-compilation failed at PC ' + m.pc + ' after ' + m.steps + ' instructions', {
      cause,
    });
  }
  assert.ok(m.done);
}

function exerciseExample(object, overlay, services) {
  const input = readFileSync(new URL('./examples/bootstrap.imp', import.meta.url));
  const compiler = fresh(overlay, services);
  loadObject(compiler, overlay, object);
  const program = run(compiler, input, services.readObject, undefined, 14);
  const m = fresh(overlay, services);
  loadObject(m, overlay, program);
  const v = new DataView(m.memory.buffer);
  v.setUint16(base + 76, 0x07ff);
  execute(m, undefined, 10000);
  assert.equal(v.getInt32(frame + 76), 10, 'I');
  assert.equal(v.getInt32(frame + 80), 12, 'T');
  return { program, steps: m.steps };
}

const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');

function fresh(overlay, services) {
  const m = new Machine({ bytes: [], codeEnd: 40 }, 8 * 1024 * 1024);
  services.installPerm(m, overlay, base, 2000000);
  return m;
}

export function compileSelf(cpu, overlay, state, value, get, source, words, services) {
  const first = fresh(overlay, services);
  loadBootstrap(first, cpu, overlay, state, value, get, words, services);
  const object = run(first, source, services.readObject, origin + 4 * (words('FAULT')[1] >>> 16));
  const second = recompile(object, overlay, source, services);
  console.log(
    'Self-compiled 9024 statements twice. Matching sections',
    object.sizes.join(', '),
    'steps',
    first.steps,
    second.steps,
    'code SHA256',
    digest(object.sections[0]),
  );
  return {
    ...object,
    sourceSha256: digest(source),
    sections: object.sections.map((s) => Buffer.from(s).toString('base64')),
  };
}

function recompile(object, overlay, source, services) {
  const second = fresh(overlay, services);
  loadObject(second, overlay, object);
  const rebuilt = run(second, source, services.readObject);
  assert.deepEqual(rebuilt.sizes, object.sizes);
  assert.deepEqual(rebuilt.links, object.links);
  assert.equal(rebuilt.main, object.main);
  for (const [i, bytes] of object.sections.entries())
    assert.equal(Buffer.compare(bytes, rebuilt.sections[i]), 0, 'Section ' + (i + 1));
  const example = exerciseExample(object, overlay, services);
  assert.deepEqual(example, exerciseExample(rebuilt, overlay, services));
  console.log(
    'Both generations produced',
    example.program.sizes[0],
    'bytes for bootstrap.imp. I = 10 and T = 12 after',
    example.steps,
    'instructions.',
  );
  return second;
}

export function verifySavedObject(saved, overlay, source, services) {
  assert.equal(saved.sourceSha256, digest(source), 'Source differs from the saved build');
  assert.equal(saved.sections.length, 5);
  const sections = saved.sections.map((s, i) => {
    const bytes = Buffer.from(s, 'base64');
    assert.equal(bytes.length, saved.sizes[i], 'Section length for ' + (i + 1));
    return bytes;
  });
  const rebuilt = recompile({ ...saved, sections }, overlay, source, services);
  console.log(
    'Saved IMP compiler reproduced all five sections and',
    saved.links.length,
    'link records in',
    rebuilt.steps,
    'instructions.',
  );
}
