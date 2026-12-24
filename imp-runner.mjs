// Load a linked System 4 parser without importing the bootstrap compiler.
const sectionOne = 4194304;
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { inflateRawSync } from 'node:zlib';
import { compileSelf, verifySavedObject } from './imp-self.mjs';
import { Machine } from './docs/machine.js';
const lputAdapterAddress = 1751200;

export function executeParser(program, source, memorySize = 2 * 1024 * 1024) {
  const { file, output, entry, stop, stack, base, fields, errors } = program;
  const bytes = inflateRawSync(Buffer.from(program.data, 'base64'), { maxOutputLength: file });
  assert.equal(bytes.length, file);
  assert.ok(source.length > 0 && file + source.length + 256 <= output, 'Source size');
  const cpu = new Machine({ bytes, codeEnd: stop }, memorySize);
  const m = cpu.memory,
    v = new DataView(m.buffer);
  const get = (n) => v.getInt32(fields[n]);
  m.set(source, file);
  v.setInt32(fields.ENDPTR, file + source.length);
  cpu.regs[11] = stack;
  cpu.regs[12] = base;
  cpu.pc = entry;
  const traps = new Map(Object.entries(errors).map(([k, addr]) => [addr, k]));
  while (!cpu.done && cpu.steps < 40000000 && !traps.has(cpu.pc)) cpu.step();
  if (!cpu.done)
    throw Error(
      (traps.get(cpu.pc) ?? 'Instruction limit') +
        ' at physical line ' +
        get('PHYSICAL') +
        ' after ' +
        get('STMTS') +
        ' statements',
    );
  assert.equal(cpu.regs[11], stack);
  const records = [];
  const end = get('OUTPTR');
  assert.ok(end >= output && end <= m.length);
  for (let p = output; p < end; ) {
    const length = v.getUint16(p);
    p += 2;
    assert.ok(length >= 2 && length <= 780 && p + length * 2 <= end);
    records.push(Array.from({ length }, (_, j) => v.getInt16(p + 2 * j)));
    p += length * 2;
  }
  assert.equal(get('STMTS'), records.length);
  assert.deepEqual(records.at(-1)?.slice(1), [8, 1]);
  const digest = createHash('sha256').update(JSON.stringify(records)).digest('hex');
  const stats = {
    physical: get('PHYSICAL'),
    bytes: get('FILEPTR') - file,
    records: records.length,
    steps: cpu.steps,
    continuations: get('CONTINUED'),
    quoted: get('QUOTED'),
    listLines: get('LISTLINES'),
    arrays: get('LISTS'),
    digest,
  };
  // The layout and size tables overwrite CONSTLIST storage.
  if (program.names) m.copyWithin(1900000, 180000, 290000);
  // Keep the original name pool across the parser overlay switch.
  if (program.names) m.copyWithin(500000, 0, 90000);
  return { records, stats, memory: m };
}

// Pass zero is a differential check with reference sizes in memory.
// Passes one and two compute the layout from scratch.
export function executeBackend(overlay, memory, pass = 0, end = 0, flat = false, insert) {
  const { entry, driver, frame, outer, halt, log, low, fields } = overlay;
  const cpu = new Machine({ bytes: [], codeEnd: halt });
  cpu.memory = memory;
  const v = new DataView(memory.buffer),
    get = (n) => v.getInt32(fields[n]);
  memory.set(inflateRawSync(Buffer.from(low, 'base64'), { maxOutputLength: log }));
  for (const [at, data] of overlay.extensions) memory.set(Buffer.from(data, 'base64'), at);
  if (insert) {
    // Relocate the regenerated body and invalidate the bootstrap copy.
    // Any stale call through the original address will hit an illegal opcode.
    const old = get('ENTRYBINSERT');
    assert.equal(insert.length, 64);
    memory.fill(0, old, old + insert.length);
    memory.set(insert, 120000);
    v.setInt32(fields.ENTRYBINSERT, 120000);
  }
  if (!pass || flat) v.setInt32(fields.ROOTSCOPE, 0);
  if (pass) {
    if (pass === 1) memory.fill(0, overlay.meta, log);
    v.setInt32(fields.PASSNO, pass);
    v.setInt32(fields.LIMIT, end);
    v.setInt32(fields.FLAT, Number(flat));
  }
  memory.fill(0, 650000, 1000000);
  memory.fill(0, 2097152);
  cpu.regs[12] = entry;
  cpu.regs[8] = frame;
  cpu.regs[9] = outer;
  cpu.regs[11] = driver;
  cpu.regs[13] = 32768;
  cpu.pc = entry;
  try {
    while (!cpu.done && cpu.steps < 30000000) cpu.step();
    assert.ok(cpu.done);
  } catch (cause) {
    throw new Error(
      'CSS at PC ' +
        cpu.pc +
        ' line ' +
        get('LINE') +
        ' metadata ' +
        get('META') +
        ' K ' +
        get('K') +
        ' current ' +
        get('CURRENT'),
      {
        cause,
      },
    );
  }
  assert.equal(get('INPUT'), get('LIMIT'));
  const output = get('OUTPUT');
  assert.ok(output > log && output < 1000000);
  return {
    steps: cpu.steps,
    digest: createHash('sha256').update(memory.subarray(log, output)).digest('hex'),
  };
}

// Run FIND directly from the emitted fragments. Two linked cells let us
// distinguish a first match, a second match and an exhausted list.
function testFind(bytes, aslist) {
  for (const [key, expected] of [
    [17, 16],
    [23, 32],
    [42, -1],
  ]) {
    const cpu = new Machine({ bytes: [], codeEnd: 65534 }, 65536);
    const v = new DataView(cpu.memory.buffer);
    cpu.pc = cpu.regs[10] = 4096;
    cpu.memory.set(bytes, cpu.pc);
    cpu.regs[8] = 8192;
    cpu.regs[9] = 16384;
    v.setInt32(8192 + 60, 65534);
    v.setInt32(8192 + 64, key);
    v.setInt32(8192 + 68, 16);
    v.setInt32(16384 + aslist, 32768);
    v.setInt32(32768, -1);
    v.setInt32(32768 + 16 + 4, 17);
    v.setInt16(32768 + 16 + 14, 32);
    v.setInt32(32768 + 32 + 4, 23);
    while (!cpu.done && cpu.steps < 100) cpu.step();
    assert.ok(cpu.done);
    assert.equal(cpu.regs[1], expected);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [, , report, source] = process.argv;
  if (!source)
    throw Error(
      'Usage: node imp-runner.mjs sections.json imp918s.txt [--verify-fetch] [--self-output=FILE | --replay-self=FILE]',
    );
  const { program, digest, backend } = JSON.parse(readFileSync(report, 'utf8')).bootstrapResult
    .stream;
  const input = readFileSync(source);
  const saved = process.argv.find((x) => x.startsWith('--replay-self='));
  if (saved) {
    verifySavedObject(
      JSON.parse(readFileSync(saved.slice('--replay-self='.length), 'utf8')),
      backend.overlay,
      input,
      { installPerm, readObject },
    );
    process.exit(0);
  }
  const result = executeParser(program, input, 6 * 1024 * 1024);
  console.log(result.stats);
  assert.equal(result.stats.digest, digest, 'Archive record digest');

  if (backend) {
    const { overlay, trial, aslist } = backend;
    const end = new DataView(result.memory.buffer).getInt32(program.fields.OUTPTR);
    const built = bootstrapProgram(overlay, result.memory, end, false);
    assert.deepEqual(built.stats, trial);
    testFind(built.bodies.FIND, aslist);
    checkGeneration(
      overlay,
      result.memory,
      end,
      built,
      program,
      input,
      process.argv.includes('--verify-fetch'),
      process.argv.find((x) => x.startsWith('--self-output='))?.slice('--self-output='.length),
    );
    checkCalls(program, overlay, built.bodies.BINSERT);
    console.log('Independent back end', built.stats, 'FIND passed three execution tests');
    const demo = executeSmall(
      program,
      overlay,
      readFileSync(new URL('examples/bootstrap.imp', import.meta.url), 'latin1'),
      built.bodies.BINSERT,
    );
    assert.equal(demo.data.getInt32(68), 12);
    console.log('Bootstrap example returned 12 in', demo.steps, 'instructions');
  }
}

// The first pass measures code. Preserve the size column and procedure
// endpoints for the second pass. Neither pass reads reference section sizes.
export function bootstrapProgram(overlay, memory, end, flat, insert) {
  assert.ok(end <= 1600000);
  memory.fill(0, 1600000, 1900000);
  const measure = executeBackend(overlay, memory, 1, end, flat, insert);
  const emit = executeBackend(overlay, memory, 2, end, flat, insert);
  const v = new DataView(memory.buffer),
    get = (n) => v.getInt32(overlay.fields[n]);
  const starts = new Map();
  const counts = {},
    byForm = {},
    bodies = {};
  let record = 1000000,
    object = 1800000;
  const chunks = new Map();

  let index = 0,
    firstGapOffset;
  for (let p = overlay.log; p < get('OUTPUT'); ) {
    const sourceLine = v.getUint16(p);
    if (!starts.has(sourceLine)) starts.set(sourceLine, object - 1800000);
    const kind = v.getUint16(p + 2);
    if (kind === 1 || kind === 20) firstGapOffset ??= object - 1800000;
    counts[kind] = (counts[kind] ?? 0) + 1;
    const size = v.getUint16(p + 4),
      alt = v.getUint16(record + 4);
    if (kind === 1 || kind === 20) byForm[alt] = (byForm[alt] ?? 0) + 1;
    if (!flat && overlay.bodyNames[index]) {
      const name = overlay.bodyNames[index];
      assert.equal(kind, 3988, name);
      if (!chunks.has(name)) chunks.set(name, []);
      chunks.get(name).push(memory.subarray(object, object + size));
    }
    index++;
    object += size;
    record += 2 + 2 * v.getUint16(record);
    p += 8 + size;
  }
  assert.equal(record, end);
  assert.equal(object, get('OBJECT'));
  assert.ok(object <= 1900000, 'Object overlaps saved constants');
  for (const [name, parts] of chunks) bodies[name] = Buffer.concat(parts);
  const bytes = memory.slice(1800000, get('OBJECT'));
  if (!flat && get('NEWINSERT')) {
    assert.ok(get('NEWINSERT') >= 1800000 && get('INSERTEND') <= object);
    bodies.BINSERT = Buffer.from(memory.slice(get('NEWINSERT'), get('INSERTEND')));
  }
  const stats = {
    counts,
    byForm,
    gaps: get('GAPS'),
    firstGapOffset,
    firstGap: get('FIRSTGAP'),
    bytes: bytes.length,
    steps: measure.steps + emit.steps,
    digest: emit.digest,
  };
  if (flat) {
    assert.equal(stats.gaps, 0, 'Unsupported statement at line ' + stats.firstGap);
    assert.equal(get('NEST'), 0);
    assert.equal(get('SUBPTR'), 0);
    assert.ok(bytes.length <= 4096);
  }
  return { bytes, stats, bodies, starts };
}

export function installPerm(cpu, overlay, base, limit) {
  cpu.regs[12] = base;
  const v = new DataView(cpu.memory.buffer);
  cpu.memory.set(Buffer.from(overlay.listing, 'base64'));
  cpu.memory.set(Buffer.from(overlay.special, 'base64'), base + 3200);
  cpu.memory.set(Buffer.from(overlay.lput, 'base64'), base + 2048);
  const capacity = base === 49152 ? 2048 : 262144;
  const workspace = base === 49152 ? 57344 : sectionOne;
  assert.ok(workspace + 4 * capacity <= cpu.memory.length);
  cpu.memory.fill(0, base + 3000, base + 3096);
  for (let i = 0; i < 4; i++) v.setUint32(base + 3020 + i * 4, workspace + i * capacity);
  v.setUint32(base + 3044, capacity);
  v.setUint32(base + 3048, Math.min(limit, workspace));
  if (base !== 49152) {
    const privateBase = workspace + 4 * capacity,
      links = privateBase + capacity;
    assert.ok(links + 4096 * 24 <= cpu.memory.length);
    v.setUint32(base + 3116, privateBase);
    v.setUint32(base + 3120, 0);
    v.setUint32(base + 3104, links);
    v.setUint32(base + 3108, links + 4096 * 24);
  }
  v.setUint32(base + 52, 0x47f0c200);
  cpu.memory.set(Buffer.from(overlay.perm13, 'base64'), base + 512);
  v.setUint32(base + 208, 0x4e000000);
  v.setUint32(base + 224, 0x80000000);
  v.setInt16(base + 896, 12);
  v.setUint32(base + 932, 1);
  v.setInt32(base + 936, -8);
  v.setUint32(base + 940, limit);
}
function readListing(cpu) {
  const end = new DataView(cpu.memory.buffer).getUint32(3400);
  assert.ok(end >= 3500 && end <= 4096);
  return Buffer.from(cpu.memory.subarray(3500, end)).toString('latin1');
}
export function readObject(cpu, base) {
  const v = new DataView(cpu.memory.buffer);
  const state = cpu.memory[base + 3000];
  const sections = Array.from({ length: 4 }, (_, i) => {
    const start = v.getUint32(base + 3020 + i * 4),
      length = v.getUint32(base + 3052 + i * 4);
    return cpu.memory.slice(start, start + length);
  });
  return {
    state,
    sections,
    directory: state === 2 ? cpu.memory.slice(base + 3072, base + 3096) : null,
  };
}
// Independent transcription of the length-prefixed names at lines 252–278.
// Check the dictionary and the exact list cell reached from every hash slot.
function verifyNames(v, mask, freeBefore, word, tag, list) {
  const expected = `SELECTINPUT SELECTOUTPUT NEWLINE SPACE SKIPSYMBOL READSTRING NEWLINES SPACES
 NEXTSYMBOL PRINTSYMBOL READSYMBOL READ WRITE NEWPAGE ADDR ARCSIN INT INTPT FRACPT PRINT
 PRINTFL REAL INTEGER MOD ARCCOS SQRT LOG SIN COS TAN EXP CLOSESTREAM BYTEINTEGER SHORTINTEGER
 RADIUS ARCTAN LENGTH PRINTSTRING NL LONGREAL PRINTCH READCH STRING READITEM NEXTITEM CHARNO
 TOSTRING FROMSTRING RECORD ARRAY SETMARGINS IMOD PI NEXTCH`.split(/\s+/);
  const base = 32768,
    letters = v.getUint32(base + 2864),
    occupied = new Set();
  assert.equal(v.getUint32(base + 64), 255);
  assert.equal(v.getUint32(base + 72), 410);
  assert.equal(v.getUint32(base + 136), expected.length);
  assert.equal(v.getUint32(base + 84), freeBefore - 16 * expected.length);
  let offset = 1;
  for (const [ordinal, name] of expected.entries()) {
    const text = Buffer.from(v.buffer, letters + offset, name.length + 1);
    assert.equal(
      text[0],
      name.length,
      name + ' got ' + Buffer.from(v.buffer, letters + offset + 1, text[0]).toString('latin1'),
    );
    assert.equal(text.subarray(1).toString('latin1'), name);
    const prefix = Buffer.alloc(8);
    text.copy(prefix, 0, 0, 8);
    const hash = [71, 47, 97, 53].reduce((sum, m, i) => sum + m * prefix.readInt16BE(2 * i), 0);
    const step = ((hash >>> 9) & 62) | 2;
    let slot = hash & mask;
    while (occupied.has(slot)) slot = (slot + (step >> 1)) & mask;
    occupied.add(slot);
    assert.equal(v.getUint16(word + 2 * slot), offset, name);
    const cell = freeBefore - 16 * ordinal;
    assert.equal(v.getUint16(tag + 2 * slot), cell, name);
    assert.deepEqual(
      [0, 4, 8, 12].map((n) => v.getUint32(list + cell + n)),
      [0x27168090, 0, ordinal << 16, 0],
      name,
    );
    offset += text.length;
  }
  assert.equal(v.getUint32(base + 260), offset);
  for (let i = 0; i <= mask; i++)
    if (!occupied.has(i)) {
      assert.equal(v.getUint16(word + 2 * i), 0);
      assert.equal(v.getUint16(tag + 2 * i), 0);
    }
}

function installReader(cpu, overlay, program, source, built) {
  const base = 1700000,
    other = 2097152,
    size = 327680,
    output = 0x140000;
  const m = cpu.memory,
    v = new DataView(m.buffer),
    slots = overlay.readerSlots;
  // Locate the vector via the generated L 10,disp(12) and verify its
  // original target before linking the separately translated FETCH AR.
  const main = 1800000 + built.starts.get(8578);
  assert.equal(v.getUint32(main + 14) >>> 12, 0x58a0c);
  const vector = 1750000 + (v.getUint16(main + 16) & 4095);
  assert.equal(v.getUint32(vector), 1800000 + built.starts.get(8617));
  v.setUint32(vector, base);
  const live = 1704096,
    dispatch = 1800000 + built.starts.get(8581);
  m.set(Buffer.from(overlay.live, 'base64'), live);
  v.setUint32(1750000 + 1020, live);
  v.setUint32(1750000 + 1016, overlay.declarations.workspace);
  for (const [at, bytes] of overlay.declarations.images) m.set(Buffer.from(bytes, 'base64'), at);
  // The live statement queue replaces three IDLs in this run only.
  for (let i = 0; i < 6; i += 2) assert.equal(v.getUint16(dispatch + i), 0x8000);
  v.setUint32(dispatch, 0x58a0c3fc);
  v.setUint16(dispatch + 4, 0x07fa);
  const image = inflateRawSync(Buffer.from(program.data, 'base64'), {
    maxOutputLength: program.file,
  });
  assert.ok(program.accepted + 8 < size && program.readerLink + 4 < program.stop);
  assert.ok(program.file + source.length <= 1000000);
  m.set(image.subarray(0, size), other);
  m.set(image.subarray(size), size);
  m.set(source, program.file);
  v.setUint32(other + program.fields.ENDPTR, program.file + source.length);
  v.setUint32(other + program.fields.OUTPTR, output);
  v.setUint32(other + program.fields.OUTEND, base - 1600);
  // Replace the batch driver's next-record test with a return to RESUME.
  v.setUint32(other + program.readerLink, base);
  v.setUint32(other + program.accepted, 0x58a00000 | program.readerLink);
  v.setUint32(other + program.accepted + 4, 0x47f0a000 | slots.RESUME);
  m.set(Buffer.from(overlay.reader, 'base64'), base);
  for (const [n, x] of Object.entries({
    PBASE: program.base,
    PSTACK: program.stack,
    START: program.entry,
  }))
    v.setUint32(base + slots[n], x);
}

// Exercise every FETCH call without the unfinished CSS. The batch parser
// starts with an empty name table, so replay that dictionary policy here.
function checkEveryFetch(cpu, overlay, program, memory, end, main, dispatch) {
  const probe = new Machine({ bytes: [], codeEnd: dispatch }, cpu.memory.length);
  probe.memory.set(cpu.memory);
  probe.regs.set(cpu.regs);
  const v = new DataView(probe.memory.buffer),
    ref = new DataView(memory.buffer, memory.byteOffset, memory.byteLength);
  const addr = (n) => 32768 + overlay.globals[n];
  const get = (n) => v.getUint32(addr(n));
  assert.equal(get('NNAMES'), 2047);
  probe.memory.fill(0, get('WORD'), get('WORD') + 4096);
  probe.memory.fill(0, get('LETT'), get('LETT') + v.getUint16(addr('DSIZE')));
  v.setInt32(addr('NEXT'), 1);
  const a = get('a');
  let count = 0;
  for (let at = 1000000; at < end; ) {
    probe.pc = main;
    const limit = probe.steps + 1500000;
    while (!probe.done && probe.steps < limit) probe.step();
    assert.ok(probe.done, 'FETCH instruction limit after ' + count + ' at ' + probe.pc);
    assert.equal(get('STMTS'), ++count);
    const n = ref.getUint16(at);
    assert.equal(get('R'), n);
    assert.equal(v.getUint32(2097152 + program.fields.OUTPTR), 0x140000 + 2 + 2 * n);
    at += 2;
    for (let i = 0; i < n; i++)
      assert.equal(
        v.getUint16(a + 2 * i),
        ref.getUint16(at + 2 * i),
        'record ' + count + ' halfword ' + i,
      );
    at += 2 * n;
    v.setUint32(addr('STMTSHELD'), 0);
  }
  assert.equal(count, 9024);
  assert.equal(v.getUint32(2097152 + program.fields.PHYSICAL), 9420);
  console.log('Live FETCH AR matched all', count, 'records in', probe.steps, 'instructions');
}

// Isolate the two later definitions from the uncompiled intervening code.
// The snapshot is at the end of the level-two specifications. Only the
// input cursor changes. FETCH AR and PNAME build the header records.
function checkHeaders(cpu, overlay, program, source, main, tag, queue) {
  const lines = source.toString('latin1').split('\n');
  const { fields, traps } = overlay.declarations;
  for (const [line, negative] of [
    [8617, false],
    [8631, false],
    [8631, true],
  ]) {
    const trial = new Machine(
      { bytes: [], codeEnd: negative ? traps.ROUTINES : 1704096 + overlay.queueSlots.AFTER },
      cpu.memory.length,
    );
    trial.memory.set(cpu.memory);
    trial.regs.set(cpu.regs);
    const v = new DataView(trial.memory.buffer);
    const at = program.file + lines.slice(0, line - 1).join('\n').length + 1;
    v.setUint32(2097152 + program.fields.FILEPTR, at);
    v.setUint32(2097152 + program.fields.PHYSICAL, line - 1);
    if (negative) {
      const name = lines[line - 1].indexOf('NAME');
      assert.ok(name > 0);
      trial.memory.fill(32, at + name, at + name + 4);
    }
    trial.pc = main;
    while (trial.pc !== queue && trial.steps < 100000) trial.step();
    assert.equal(trial.pc, queue);
    const a = v.getUint32(32768 + overlay.a);
    assert.equal(v.getUint16(a), line);
    const head = v.getUint16(tag + 2 * v.getUint16(a + 12));
    assert.ok(head > 0);
    while (!trial.done && trial.steps < 120000) trial.step();
    assert.ok(trial.done);
    assert.equal(v.getUint32(fields.MATCHED), negative ? 0 : head);
  }
  console.log('FETCH AR and STORE AR headers resolved. Incorrect parameter mode rejected.');
}

// Execute the emitted body with a provisioned outer frame. The loader and
// RTI entry are outside this probe. Array allocations use MINPERM P13.
function verifyPrologue(cpu, overlay, value, offset, shared, start, opt, built) {
  const origin = 8192,
    frame = 32768,
    gla = 24576,
    stack = 45056;
  const test = new Machine({ bytes: [], codeEnd: origin + value('CA') }, cpu.memory.length);
  const v = new DataView(test.memory.buffer);
  installPerm(test, overlay, 1750000, 1000000);
  test.memory.set(cpu.memory.subarray(shared, shared + value('SSTL')), shared);
  test.memory.set(cpu.memory.subarray(sectionOne, sectionOne + value('CABUF')), origin);
  test.memory.set(
    cpu.memory.subarray(value('CODE'), value('CODE') + value('PPCURR')),
    origin + value('CABUF'),
  );
  assert.equal(value('CA'), value('CABUF') + value('PPCURR'));
  v.setUint32(gla, shared);
  v.setUint32(gla + 64, 1);
  v.setUint32(gla + 68, 950000);
  test.regs[9] = frame;
  test.regs[10] = origin + start - (opt ? 0 : 24);
  test.regs[11] = stack;
  test.regs[13] = gla;
  // Compare the load and store with the independently generated bootstrap.
  // The FILEADDR slot is 16 bytes later after the block save area and LONGREAL alignment.
  const bootstrap = 1800000 + built.starts.get(157);
  const reference = new DataView(cpu.memory.buffer);
  const assignment = origin + value('CA') - 8;
  assert.equal(v.getUint32(assignment), reference.getUint32(bootstrap));
  assert.equal(v.getUint32(assignment + 4) >>> 12, reference.getUint32(bootstrap + 4) >>> 12);
  assert.equal(v.getUint16(assignment + 6) & 4095, offset('FILEADDR'));
  assert.equal(offset('FILEADDR') - (reference.getUint16(bootstrap + 6) & 4095), 16);
  const input = 0x1234abcd;
  v.setUint32(gla + 3072 + 46 * 4, input);
  test.pc = origin + start;
  let calls = 0;
  while (!test.done && test.steps < 10000) {
    if (test.pc === 1750000 + 512) calls++;
    test.step();
  }
  assert.ok(test.done);
  assert.equal(calls, opt ? 4 : 18);
  assert.equal(v.getUint32(frame + offset('FILEADDR')), input);
  for (const [name, low, width] of [
    ['STPTRS', 1, 2],
    ['REGISTER', 0, 4],
    ['A', -7, 2],
    ['SET', 0, 4],
    ['NAMES', 0, 2],
    ['UVARREG', 5, 4],
    ['OPTINF', 0, 16],
    ['CODE', 0, 1],
  ]) {
    const at = frame + offset(name),
      first = v.getUint32(at + 4);
    assert.ok(first >= frame + 64 && first < 100000, name);
    assert.equal(v.getUint32(at), first - low * width, name);
    if (!opt) assert.equal(v.getUint32(at + 12), width, name);
  }
  const avl = frame + offset('AVLWSP'),
    dv = v.getUint32(avl + 8);
  assert.deepEqual(
    [0, 4, 8, 12, 16, 20, 24].map((k) => v.getUint32(dv + k)),
    [0x20002, 0, 7, 8, 0, 11, 96],
  );
  assert.equal(v.getUint32(avl + 12), 8);
  if (!opt) assert.equal(v.getUint32(frame + offset('FREE')), 0x80808080);
  return { test, origin, gla, frame };
}

// Isolate later calls in a copy of the live compiler immediately before
// LPUT opens the workspace. These probes do not advance the main replay.
function checkObjectCalls(cpu, overlay, program, source, after, offset, state, refs, id) {
  const lines = source.toString('latin1').split('\n');
  const { origin, frame, gla, test } = state;
  const start = program.file + lines.slice(0, 324).join('\n').length + 1;
  const trials = [
    { input: [lines[324], lines[431], lines[774], lines[498], lines[499]], count: 4 },
    { input: [lines[772], lines[773]], count: 1, entry: 'RECODE' },
    { input: ['IOCP(3,65)'], count: 1, entry: 'IOCP' },
    { input: ['LPUT(0,1,9)'] },
    { input: ['LPUT(0,1,9,18,3)'] },
  ];
  for (const { input, count, entry } of trials) {
    const bad = count === undefined;
    const trial = new Machine(
      { bytes: [], codeEnd: overlay.declarations.traps.CALLBODY },
      cpu.memory.length,
    );
    trial.memory.set(cpu.memory);
    trial.regs.set(cpu.regs);
    const v = new DataView(trial.memory.buffer);
    const get = (n) => v.getUint32(frame + overlay.globals[n]);
    const first = get('CA');
    trial.memory.set(Buffer.from(input.join('\n') + '\n', 'latin1'), start);
    v.setUint32(2097152 + program.fields.FILEPTR, start);
    v.setUint32(2097152 + program.fields.PHYSICAL, 324);
    trial.pc = after;
    for (let i = 0; i < (count ?? 1); i++) {
      trial.step();
      while (trial.pc !== after && !trial.done && trial.steps < 500000) {
        try {
          trial.step();
        } catch (e) {
          throw Error(
            input +
              ' trap ' +
              Object.entries(overlay.declarations.traps).find(([, x]) => x === trial.pc) +
              ' pos ' +
              v.getUint32(overlay.declarations.fields.ARGPOS) +
              ' pc ' +
              trial.pc,
            { cause: e },
          );
        }
      }
      assert.equal(trial.pc, bad ? overlay.declarations.traps.CALLBODY : after, input.join(' '));
    }
    if (bad) continue;
    for (const inhibit of entry ? [0] : [0, 1]) {
      const m = new Machine({ bytes: [], codeEnd: origin + get('CA') }, cpu.memory.length);
      m.memory.set(test.memory);
      m.regs.set(test.regs);
      m.memory.set(trial.memory.subarray(sectionOne, sectionOne + get('CABUF')), origin);
      m.memory.set(
        trial.memory.subarray(get('CODE'), get('CODE') + get('PPCURR')),
        origin + get('CABUF'),
      );
      const data = new DataView(m.memory.buffer);
      m.pc = origin + first;
      m.regs[10] = origin + get('CODEBASE');
      const slot = (n) => frame + offset(n);
      assert.equal(data.getUint32(gla + refs.get(id('LPUT')) + 8), lputAdapterAddress);
      m.memory[slot('IMPS')] = 1;
      m.memory[slot('INHCODE')] = inhibit;
      data.setUint32(slot('SSTL'), 0);
      data.setUint32(slot('I'), 0x12345678);
      data.setUint32(slot('CABUF'), 0);
      data.setUint32(slot('PPCURR'), 4);
      const code = data.getUint32(slot('CODE')),
        register = data.getUint32(slot('REGISTER'));
      data.setUint32(code, 0x89abcdef);
      for (let i = 0; i < 24; i++) m.memory[register + i] = i + 1;
      if (entry) {
        // These two services are not installed. Stop at the entry vector
        // and inspect the call frame before a callee could modify it.
        m.memory[slot('DCOMP')] = 1;
        const target = 1750224;
        while (!m.done && m.pc !== target && m.steps < 5000) m.step();
        assert.equal(m.pc, target, entry);
        const expected = entry === 'RECODE' ? [code, code + 4, 0] : [3, 65];
        assert.deepEqual(
          expected.map((_, i) => data.getUint32(m.regs[11] + 64 + 4 * i)),
          expected,
        );
        assert.equal(m.regs[13], refs.get(id(entry)));
        assert.equal(m.regs[15] & 0xffffff, origin + get('CA'));
        continue;
      }
      while (!m.done && m.steps < 5000) m.step();
      assert.ok(m.done);
      const object = readObject(m, 1750000);
      assert.equal(object.state, inhibit ? 1 : 2);
      assert.deepEqual([...object.sections[3]], [18, 52, 86, 120]);
      assert.deepEqual([...object.sections[0]], inhibit ? [] : [137, 171, 205, 239]);
      assert.deepEqual(object.directory, inhibit ? null : m.memory.slice(register, register + 24));
    }
  }
}

// Execute the live compiler's output from FILEADDR onwards in the frame
// established by its own prologue. Exercise both outcomes in each image.
function verifyGeneratedStartup(
  cpu,
  value,
  offset,
  before,
  { test, origin, gla, frame },
  save,
  arrayStart,
  arrayEnd,
  numbered,
) {
  const end = origin + value('CA');
  const machine = new Machine({ bytes: [], codeEnd: end }, cpu.memory.length);
  machine.memory.set(test.memory);
  machine.memory.set(cpu.memory.subarray(sectionOne, sectionOne + value('CABUF')), origin);
  machine.memory.set(
    cpu.memory.subarray(value('CODE'), value('CODE') + value('PPCURR')),
    origin + value('CABUF'),
  );
  assert.equal(value('CA'), value('CABUF') + value('PPCURR'));
  const view = new DataView(machine.memory.buffer);
  const map = gla + 3072;
  const local = (n) => frame + offset(n);
  for (const [size, flags, names, free, cc, asl] of [
    [0, 0, 255],
    [8000, 0, 255],
    [8001, 0, 511],
    [32000, 0, 511],
    [32001, 0, 1023],
    [409600, 0, 1023],
    [409601, 0, 2047],
    [1, 8, 2047],
    [1, 2 | 4 | 16 | 32 | 64 | 8192 | 32768 | 65536 | 262144 | (1 << 21) | (1 << 23), 255],
    [null, 0, 255, 20000, 350, 11600],
    [null, 0, 511, 30000, 450, 18352],
    [null, 0, 1023, 60000, 550, 32752],
    [null, 0, 2047, 100000, 650, 32752],
  ]) {
    machine.memory.set(test.memory.subarray(frame, frame + 4096), frame);
    machine.regs.set(test.regs);
    machine.pc = origin + before;
    machine.steps = 0;
    view.setUint32(map + 46 * 4, size === null ? 0 : 100000);
    view.setUint32(100000, size ?? 0);
    view.setUint32(100004, 24);
    view.setUint32(map + 27 * 4, flags);
    view.setUint32(map + 4, local('TOTAL') + 6000 + (free ?? 0));
    while (machine.pc !== origin + arrayStart && machine.steps < 500) machine.step();
    assert.equal(machine.pc, origin + arrayStart);
    assert.equal(machine.regs[10], view.getInt32(frame + save));
    assert.equal(machine.regs[11], view.getInt32(frame + save + 4));
    if (size === null) assert.equal(view.getInt32(local('FREE')), free);
    else assert.equal(view.getInt32(local('TOTAL')), size);
    let top = machine.regs[11];
    let calls = 0;
    while (machine.pc !== origin + arrayEnd && machine.steps < 1500) {
      if (machine.pc === 1750000 + 512) calls++;
      machine.step();
    }
    assert.equal(machine.pc, origin + arrayEnd);
    assert.equal(calls, 5);
    const wordsAt = (addr) => [0, 4, 8, 12].map((d) => view.getUint32(addr + d));
    const capacity = cc ?? names + 100;
    const arena = asl ?? Math.min(32760, names * 28) & -16;
    // IBM early exit halves 7*(2*names+1) before truncating.
    const letters = names * 7 + (free && names < 2047 ? 3 : 0);
    let dv = frame + save;
    for (const [name, width, upper] of [
      ['CC', 1, capacity + 10],
      ['ASLIST', 1, arena + 32],
      ['LETT', 1, letters + 20],
      ['WORD', 2, names],
      ['TAGS', 2, names],
    ]) {
      const head = local(name);
      assert.equal(head, dv + (name === 'TAGS' ? 32 : 16), name);
      assert.deepEqual(wordsAt(dv), [65536 + width, 0, upper, upper + 1], name);
      assert.deepEqual(wordsAt(head), [top, top, dv, width], name);
      top = (top + width * (upper + 1) + 7) & -8;
      if (name !== 'WORD') dv += 32;
    }
    assert.equal(machine.regs[11], top);
    // The new vectors reuse the storage of FREE and TOTAL.
    assert.deepEqual(
      [
        view.getInt32(local('NNAMES')),
        view.getInt16(local('CCSIZE')),
        view.getInt16(local('DSIZE')),
        view.getInt32(local('ASL')),
      ],
      [names, capacity, letters, arena],
      JSON.stringify({ size, flags, free }),
    );
    if (arrayEnd === value('CA')) continue;
    // The second block installs four handlers. The external handler
    // addresses are still unresolved, so only registration runs here.
    const warning = view.getUint32(gla + local('WARNINGS') - frame);
    view.setUint32(warning, 0xffffffff);
    const text = view.getUint32(local('LETT'));
    machine.memory[text] = 0xa5;
    for (const [n, length] of [
      ['CABUF', 108],
      ['FFLAG', 24],
      ['MASK', 144],
    ])
      machine.memory.fill(0xa5, local(n), local(n) + length);
    const targets = new Map();
    for (const [name, length] of Object.entries({
      SET: 48,
      CYCLE: 24,
      NAMES: 24,
      LABEL: 24,
      SBR: 24,
      AVLWSP: 192,
      REGISTER: 92,
      GRUSE: 92,
      GRINF: 92,
      GRAT: 92,
      UVARREG: 40,
    })) {
      const ptr = view.getUint32(local(name) + (name === 'UVARREG' ? 4 : 0));
      assert.ok(ptr >= frame + 64 && ptr + length <= top, name);
      machine.memory.fill(165, ptr, ptr + length);
      targets.set(name, { ptr, length });
    }
    const list = view.getUint32(local('ASLIST'));
    machine.memory.fill(165, list, list + arena + 33);
    machine.memory.set(test.memory.subarray(0, 3500));
    machine.memory[1753000] = 0;
    let callsToLput = 0;
    while (!machine.done && machine.steps < 100000) {
      if (machine.pc === lputAdapterAddress) {
        const frameAt = machine.regs[11];
        assert.deepEqual(wordsAt(frameAt + 64), [0, flags & (1 << 23) ? 3 : 1, 9, 18]);
        assert.equal(view.getUint32(frameAt + 52), gla);
      }
      if (machine.pc === 1752048) callsToLput++;
      machine.step();
    }
    assert.equal(
      readListing(machine),
      '\n\n\n' +
        ' '.repeat(20) +
        'E.R.C.C. IMP' +
        (flags & (1 << 23) ? 'S' : '') +
        ' COMPILER RELEASE 9 VERSION 18\n\n\n' +
        String(names).padStart(6) +
        String(arena).padStart(6),
    );
    assert.equal(callsToLput, 1);
    assert.equal(machine.memory[1753000], 1);
    assert.deepEqual(
      [0, 1, 2, 3].map((i) => view.getUint32(1753004 + i * 4)),
      [0, flags & (1 << 23) ? 3 : 1, 9, 18],
    );
    assert.equal(machine.regs[13], gla);
    assert.equal(machine.regs[12], 1750000);
    assert.ok(machine.done);
    assert.equal(view.getUint32(frame + 8), top);
    assert.equal(machine.regs[11], top + 128 + 4 * 24);
    for (let fault = 1; fault <= 32; fault++) {
      const saved = view.getUint32(top + 4 * (fault - 1));
      if (![1, 2, 9, 18].includes(fault)) {
        assert.equal(saved, 0);
        continue;
      }
      assert.equal(view.getUint32(saved), frame);
      assert.equal(view.getUint32(saved + 8), machine.regs[11]);
      const slot = view.getUint32(saved + 12) & 0xffffff;
      assert.equal(view.getUint32(slot), 0x5820c100 + fault * 4);
      assert.equal(view.getUint32(slot + 4), 0x07f20700);
    }
    assert.equal(view.getUint32(warning), 0xffff);
    assert.equal(machine.memory[text], 0);
    assert.equal(view.getBigUint64(local('IMAX')), 0x487fffffff000000n);
    assert.equal(view.getUint32(local('LABSET')), (3 << 30) >>> 0);
    for (const [name, num] of Object.entries({
      STMTSHELD: 0,
      TOPPTR: 500,
      PLABEL: 26999,
      MAXULAB: names + 16384,
      GLACA: 108,
      GLACABUF: 108,
      FILEPTR: size === null ? 0 : 100024,
      FILEEND: size === null ? 0 : 100000 + size,
      I: arena - 16,
      GLAFLAG: flags & 65536 ? 0 : 1,
      TTOPUT: (flags >>> 21) & 1,
      OLDLINE: 0,
    }))
      assert.equal(view.getUint32(local(name)), num, name);
    for (const [name, mask] of Object.entries({
      LIST: 2,
      LINENOS: 4 | 65536,
      UNASS: 16 | 65536,
      CHECKS: 32 | 65536,
      LET: 8192,
      DIAGS1: 64,
      CHECKSP: 65536,
    }))
      assert.equal(machine.memory[local(name)], flags & mask ? 0 : 1, name);
    for (const [name, bit] of Object.entries({ PRINTMAP: 15, DIAGS2: 18, IMPS: 23 }))
      assert.equal(machine.memory[local(name)], (flags >>> bit) & 1, name);
    assert.equal(view.getUint16(gla + 22), numbered ? 354 : 0);
    for (const [name, { ptr, length }] of targets) {
      const expected = new Uint8Array(length);
      if (name === 'REGISTER')
        for (const index of [10, 11, 13]) expected.fill(255, index * 4, index * 4 + 4);
      if (name === 'GRUSE') expected[43] = 12;
      assert.deepEqual(machine.memory.slice(ptr, ptr + length), expected, name);
    }
    assert.deepEqual(wordsAt(list), [0xffffffff, 0xffffffff, 0xffffffff, 0xffff0000]);
    for (let i = 0; i < arena; i += 16) assert.equal(view.getUint16(list + i + 30), i);
    assert.equal(machine.memory[list + arena + 16], 165);
  }
  return machine;
}

// Resolve the real call chains on a private copy. Jump the reader over
// intervening source, never the main sequential compilation test.
function verifyRoutineLinks(
  cpu,
  overlay,
  program,
  source,
  after,
  head,
  offset,
  state,
  started,
  layout,
) {
  const far = layout !== 'near';
  const { origin, frame } = state;
  const lines = source.toString('latin1').split('\n');
  const m = new Machine({ bytes: [], codeEnd: 65534 }, cpu.memory.length);
  m.memory.set(cpu.memory);
  m.regs.set(cpu.regs);
  m.pc = after;
  const v = new DataView(m.memory.buffer);
  const get = (n) => v.getUint32(32768 + overlay.globals[n]);
  const end = get('CA');
  const tagAt = (n) => get('ASLIST') + head(n);
  const chain = (n) => v.getUint16(tagAt(n) + 4);
  function refs(n) {
    const calls = [];
    for (let ptr = chain(n); ptr; ) {
      assert.ok(calls.length < 4);
      const at = get('ASLIST') + ptr;
      calls.push([0, 4, 8].map((d) => v.getUint32(at + d)));
      ptr = v.getUint16(at + 14);
    }
    return calls;
  }
  const calls = { PCONST: refs('PCONST'), SETPERMBASE: refs('SETPERMBASE') };
  assert.equal(calls.PCONST.length, 2);
  assert.equal(calls.SETPERMBASE.length, 1);
  function seek(line) {
    v.setUint32(
      2097152 + program.fields.FILEPTR,
      program.file + lines.slice(0, line - 1).join('\n').length + 1,
    );
    v.setUint32(2097152 + program.fields.PHYSICAL, line - 1);
  }
  function next(line) {
    m.step();
    while (m.pc !== after && m.steps < 1000000) {
      try {
        m.step();
      } catch (error) {
        throw Error(
          'line ' +
            line +
            ' PC ' +
            m.pc +
            ' ' +
            Object.entries(overlay.declarations.traps).find(([, pc]) => pc === m.pc),
          { cause: error },
        );
      }
    }
    assert.equal(m.pc, after);
    assert.equal(get('LINE'), line);
  }
  seek(393);
  next(393);
  if (layout !== 'far') {
    // Also emit a same-level short call in the enclosing scope.
    m.memory[32768 + overlay.globals.SBFLAG] = 1;
    seek(355);
    next(355);
    m.memory[32768 + overlay.globals.SBFLAG] = 0;
    const extra = refs('SETPERMBASE')[0];
    assert.equal(extra[2], 1);
    calls.SETPERMBASE.push(extra);
  }
  if (far) {
    // Insert a page of padding to exercise both directions of page adjustment.
    const buffer = get('CABUF'),
      code = get('CODE'),
      used = get('PPCURR');
    m.memory.copyWithin(sectionOne + buffer, code, code + used);
    m.memory.fill(0, code, code + used);
    for (const name of ['CABUF', 'CA'])
      v.setUint32(32768 + overlay.globals[name], get(name) + 4096);
  }
  seek(786);
  for (const line of [786, 788, 789, 790, 791, 792, 793]) next(line);
  seek(911);
  if (layout === 'short-overflow') {
    assert.throws(() => next(911), /line 911 PC .*FIXCALLS/);
    assert.equal(m.pc, overlay.declarations.traps.FIXCALLS);
    return;
  }
  for (let line = 911; line <= 916; line++) next(line);
  const run = new Machine({ bytes: [], codeEnd: origin + end }, started.memory.length);
  run.memory.set(started.memory);
  run.regs.set(started.regs);
  run.pc = started.pc;
  run.memory.set(m.memory.subarray(sectionOne, sectionOne + get('CABUF')), origin);
  run.memory.set(
    m.memory.subarray(get('CODE'), get('CODE') + get('PPCURR')),
    origin + get('CABUF'),
  );
  const data = new DataView(run.memory.buffer);
  const targets = new Map();
  for (const [name, sites] of Object.entries(calls)) {
    assert.equal(m.memory[tagAt(name) + 3] & 15, 0);
    const target = chain(name) * 4;
    assert.equal(data.getUint32(origin + target), 0x50fb003c);
    targets.set(origin + target, name);
    for (const [base, site, short] of sites) {
      assert.equal((target - base) >> 12, far ? 1 : 0);
      if (!short) assert.equal(data.getUint32(origin + site), far ? 0x5aac0104 : 0x41dd0000);
      assert.equal(
        data.getUint32(origin + site + (short ? 0 : 4)),
        0x45fa0000 + ((target - base) & 4095),
      );
    }
  }
  const local = (n) => frame + offset(n);
  const ptr = (n) => data.getUint32(local(n));
  for (const name of ['TAGS', 'WORD']) run.memory.fill(165, ptr(name), ptr(name) + 4096);
  // This fragment needs the original PERM page table rather than the
  // bootstrap's fault vectors occupying the same offsets.
  run.regs[12] = 1760000;
  data.setUint32(1760260, 4096);
  const visits = [];
  while (!run.done && run.steps < 100000) {
    if (targets.has(run.pc)) visits.push(targets.get(run.pc));
    try {
      run.step();
    } catch (error) {
      throw Error('generated PC ' + run.pc + ' visits ' + visits, { cause: error });
    }
  }
  assert.ok(run.done);
  assert.deepEqual(visits, ['SETPERMBASE', 'PCONST', 'PCONST', 'PCONST']);
  assert.equal(ptr('PPCURR'), 12);
  assert.equal(ptr('CA'), 12);
  assert.equal(
    Buffer.from(run.memory.subarray(ptr('CODE'), ptr('CODE') + 12)).toString('hex'),
    '58cd005c50fb003c45fc004c',
  );
  for (const name of ['WORD', 'TAGS'])
    assert.ok(
      run.memory.subarray(ptr(name), ptr(name) + 4096).every((x) => x === 0),
      name,
    );
  assert.equal(data.getInt32(ptr('REGISTER') + 48), -1);
  assert.equal(data.getUint32(ptr('GRUSE') + 48), 18);
  assert.equal(ptr('I'), 11);
  console.log(
    'Patched local calls executed SET PERMBASE and PCONST',
    far ? 'across pages' : 'in page',
  );
  return run;
}

// Run the compiled WARN procedure with the standard R11 parameter area.
// Check the normal, duplicate and full-table returns against lines 559–563.
function checkWarnings(cpu, value, started, state, offset, entry) {
  const { origin, gla } = state;
  const m = new Machine({ bytes: [], codeEnd: 4096 }, started.memory.length);
  m.memory.set(started.memory);
  m.memory.set(cpu.memory.subarray(sectionOne, sectionOne + value('CABUF')), origin);
  m.memory.set(
    cpu.memory.subarray(value('CODE'), value('CODE') + value('PPCURR')),
    origin + value('CABUF'),
  );
  const mem = new DataView(m.memory.buffer);
  const base = mem.getUint32(gla + offset('WARNINGS'));
  assert.ok(base > 0);
  const stack = started.regs[11];
  for (const [count, last, line, expected] of [
    [0, 0, 123, [1, 123]],
    [1, 123, 123, [1, 123]],
    [1, 123, 124, [2, 124]],
    [30, 456, 999, [31, 1777]],
  ]) {
    m.regs.set(started.regs);
    m.regs[15] = 4096;
    for (let r = 4; r < 15; r++) mem.setUint32(stack + 4 * r, m.regs[r]);
    mem.setUint32(stack + 64, line);
    mem.setInt16(base + 2 * count, last);
    mem.setInt16(base, count);
    mem.setInt16(base + 62, 1777);
    m.pc = origin + entry;
    while (!m.done && m.steps < 2000) m.step();
    assert.ok(m.done);
    assert.equal(m.regs[11], stack);
    assert.equal(mem.getInt16(base), expected[0]);
    assert.equal(mem.getInt16(base + 2 * expected[0]), expected[1]);
    // The listing increments the count on overflow but stores no line.
    assert.equal(mem.getInt16(base + 62), 1777);
    if (count === 30) assert.equal(mem.getInt16(base + 60), last);
  }
}

function verifyEmitters(cpu, value, started, state, offset, words, opt, get, tail, beforePname) {
  const { frame } = state;
  const origin = 2000000;
  const m = new Machine({ bytes: [], codeEnd: 4096 }, started.memory.length);
  m.memory.set(started.memory);
  m.memory.set(cpu.memory.subarray(sectionOne, sectionOne + value('CABUF')), origin);
  m.memory.set(
    cpu.memory.subarray(value('CODE'), value('CODE') + value('PPCURR')),
    origin + value('CABUF'),
  );
  const mem = new DataView(m.memory.buffer);
  const stack = started.regs[11];
  function call(name, ...args) {
    m.regs.set(started.regs);
    m.regs[15] = 4096;
    for (let r = 4; r < 15; r++) mem.setUint32(stack + 4 * r, m.regs[r]);
    args.forEach((a, i) => mem.setUint32(stack + 64 + 4 * i, a));
    for (let i = 0; i <= 63; i++) mem.setUint32(m.regs[12] + 256 + 4 * i, 4096 * i);
    m.pc = origin + 4 * (words(name)[1] >>> 16);
    const end = m.steps + 10000;
    while (!m.done && m.steps < end) {
      try {
        m.step();
      } catch (cause) {
        throw Error(
          name + ' pc ' + m.pc + ' code ' + mem.getUint32(m.pc).toString(16) + ' regs ' + m.regs,
          { cause },
        );
      }
    }
    assert.ok(m.done, name);
    assert.equal(m.regs[11], stack);
  }
  // Load globals added within procedure definitions and relocate their headers.
  const cv = new DataView(cpu.memory.buffer);
  const gla = state.gla,
    raw = get('GLADATA');
  m.memory.set(cpu.memory.subarray(get('SHARED'), get('SHARED') + value('SSTL')), get('SHARED'));
  m.memory.set(
    cpu.memory.subarray(get('PRIVATEAREA'), get('PRIVATEAREA') + value('CONSTPTR')),
    get('PRIVATEAREA'),
  );

  m.memory.set(cpu.memory.subarray(raw + tail, raw + value('GLACA')), gla + tail);
  for (let i = 0; i < get('RELCOUNT'); i++) {
    const rel = cv.getUint32(get('RELOCS') + 4 * i),
      at = rel & 0xffffff;
    if (at >= tail)
      mem.setUint32(
        gla + at,
        cv.getUint32(raw + at) + get(rel >>> 24 === 5 ? 'PRIVATEAREA' : 'SHARED'),
      );
  }
  const ptr = (name) => frame + offset(name);
  const read = (name) => mem.getUint32(ptr(name));
  mem.setUint32(ptr('PPCURR'), 0);
  mem.setUint32(ptr('CA'), 0);
  call('PLANT', 0xabcd1234);
  call('PCONST', 0xdeadbeef);
  call('PRR', 0x18, 10, 11);
  assert.equal(read('CA'), 8);
  assert.equal(read('PPCURR'), 8);
  assert.equal(
    Buffer.from(m.memory.slice(read('CODE'), read('CODE') + 8)).toString('hex'),
    '1234deadbeef18ab',
  );
  mem.setUint32(ptr('LCA'), 4);
  mem.setUint32(ptr('CABUF'), 0);
  call('MOVEBACKPC');
  assert.equal(read('PPCURR'), 4);
  assert.equal(read('CA'), 4);
  mem.setUint32(ptr('CABUF'), 8);
  call('MOVEBACKPC');
  assert.equal(read('CABUF'), 4);
  assert.equal(read('PPCURR'), 0);
  // The compiled PRX and PMVC routines share the rewind state.
  mem.setUint32(ptr('PPCURR'), 0);
  mem.setUint32(ptr('CA'), 0);
  mem.setUint32(ptr('CABUF'), 0);
  m.memory[ptr('CHECKSP')] = 0;
  m.memory[ptr('DCOMP')] = 0;
  const buf = read('CODE');
  call('PRX', 0x58, 2, 0, 9, 16);
  assert.equal(mem.getUint32(buf), 0x58209010);
  call('PRX', 0x58, 3, 0, 9, 20);
  assert.equal(read('CA'), 4);
  assert.equal(mem.getUint32(buf), 0x98239010);
  call('PSI', 0x92, 35, 9, 12);
  assert.equal(mem.getUint32(buf + 4), 0x9223900c);
  call('PMVC', 4, 9, 32, 9, 80);
  call('PMVC', 6, 9, 36, 9, 84);
  assert.equal(read('CA'), 14);
  assert.equal(Buffer.from(m.memory.slice(buf + 8, buf + 14)).toString('hex'), 'd20990209050');
  call('CNOP', 0, 8);
  assert.equal(read('CA'), 16);
  assert.equal(mem.getUint16(buf + 14), 0x0700);
  call('PLUG', 1, 2, 0xbcde);
  assert.equal(mem.getUint16(buf + 2), 0xbcde);
  call('SETPERMBASE');
  assert.equal(mem.getUint32(buf + 16), 0x58cd005c);
  const data = read('GLABUF');
  mem.setUint32(ptr('GLACA'), 128);
  mem.setUint32(ptr('GLACURR'), 0);
  call('PGLA', 4, 8, buf);
  assert.deepEqual(m.memory.slice(data, data + 8), m.memory.slice(buf, buf + 8));
  assert.equal(read('GLACURR'), 8);
  mem.setUint32(3400, 3500);
  call('PRHEX', 0x1234abcd, 8);
  assert.equal(readListing(m), '1234ABCD');
  mem.setUint32(3400, 3500);
  call('MESSAGE', 1);
  assert.equal(readListing(m), ' (REPEAT TOO MANY) ');
  const head = 930000,
    bot = head + 4,
    results = head + 8;
  const asl = read('ASL'),
    list = read('ASLIST');
  mem.setUint16(head, 0);
  mem.setUint16(bot, 0);
  const info = read('GRINF'),
    use = read('GRUSE'),
    at = read('GRAT');
  mem.setUint32(read('REGISTER') + 8, 0);
  mem.setUint32(info + 8, 123456);
  mem.setUint32(use + 8, 7);
  mem.setUint32(at + 8, 987654);
  call('GETENV', head);
  const saved = mem.getUint16(head);
  assert.ok(saved > 0);
  for (const p of [info, use, at]) mem.setUint32(p + 8, 0);
  call('RESTORE', saved << 16);
  assert.deepEqual(
    [info, use, at].map((p) => mem.getUint32(p + 8)),
    [123456, 7, 987654],
  );
  assert.equal(read('ASL'), asl);
  mem.setUint16(head, 0);
  call('PUSH123', head, 11, 22, 33);
  assert.equal(mem.getUint16(head), asl);
  call('PUSH123', head, 44, 55, 66);
  const second = mem.getUint16(head);
  assert.equal(mem.getUint16(list + second + 14), asl);
  call('FIND', 22, second);
  assert.equal(m.regs[1], asl);
  call('FIND3', 66, second);
  assert.equal(m.regs[1], second);
  call('REPLACE2', second, 155);
  call('FROM2', second);
  assert.equal(m.regs[1], 155);
  call('POP123', head, results, results + 4, results + 8);
  assert.deepEqual(
    [0, 4, 8].map((i) => mem.getUint32(results + i)),
    [44, 155, 66],
  );
  assert.equal(mem.getUint16(head), asl);
  call('CLEARLIST', head);
  assert.equal(mem.getUint16(head), 0);
  assert.equal(read('ASL'), asl);
  call('BINSERT', head, bot, 1, 2, 3);
  call('BINSERT', head, bot, 4, 5, 6);
  assert.equal(mem.getUint16(list + mem.getUint16(head) + 14), mem.getUint16(bot));
  call('FROM3', mem.getUint16(bot));
  assert.equal(m.regs[1], 6);
  {
    const run = new Machine({ bytes: [], codeEnd: origin + beforePname }, m.memory.length);
    run.memory.set(started.memory);
    run.memory.set(m.memory.subarray(origin, origin + value('CA')), origin);
    run.regs.set(started.regs);
    run.regs[10] += origin - state.origin;
    run.pc = started.pc + origin - state.origin;
    const data = new DataView(run.memory.buffer);
    for (let i = 0; i < 64; i++) data.setUint32(run.regs[12] + 256 + i * 4, 4096 * i);
    const visits = [];
    const expected = ['SETPERMBASE', 'PCONST', 'PCONST', 'PCONST'];
    const targets = new Map(expected.map((n) => [origin + 4 * (words(n)[1] >>> 16), n]));
    while (!run.done && run.steps < 100000) {
      if (targets.has(run.pc)) visits.push(targets.get(run.pc));
      run.step();
    }
    assert.deepEqual(visits, expected);
    assert.ok(run.done);
    const readBack = (n) => data.getUint32(frame + offset(n));
    assert.equal(readBack('CA'), 12);
    assert.equal(readBack('J'), 11);
    assert.equal(readBack('Q'), readBack('CC') + 1);
    assert.equal(run.memory[readBack('Q') + 11], 59);
  }
}

function verifyRtJump(cpu, value, words, started, state, offset) {
  const origin = 2000000,
    stop = 4096,
    stack = 820000,
    css = 700000;
  const m = new Machine({ bytes: [], codeEnd: stop }, cpu.memory.length);
  const mem = new DataView(m.memory.buffer);
  for (const [pending, short, expected] of [
    [true, false, [0x5aac0000, 0x45fa0000]],
    [true, true, [0x45fa0000]],
    [false, false, [0x45fa04b0]],
  ]) {
    m.memory.set(started.memory);
    m.memory.set(cpu.memory.subarray(sectionOne, sectionOne + value('CABUF')), origin);
    m.memory.set(
      cpu.memory.subarray(value('CODE'), value('CODE') + value('PPCURR')),
      origin + value('CABUF'),
    );
    m.regs.set(started.regs);
    m.regs[8] = css;
    m.regs[11] = stack;
    m.regs[15] = stop;
    for (let r = 4; r < 15; r++) mem.setUint32(stack + 4 * r, m.regs[r]);
    for (let i = 0; i < 64; i++) mem.setUint32(m.regs[12] + 256 + 4 * i, 4096 * i);
    const ptr = (n) => state.frame + offset(n),
      read = (n) => mem.getUint32(ptr(n));
    for (const n of ['CA', 'CODEBASE', 'CABUF', 'PPCURR']) mem.setUint32(ptr(n), 0);
    mem.setInt32(ptr('LCA'), -1);
    mem.setUint32(ptr('LEVEL'), 3);
    mem.setUint8(ptr('SBFLAG'), Number(short));
    mem.setUint8(ptr('DCOMP'), 0);
    for (const [n, x] of [
      ['J', pending ? 15 : 0],
      ['OLDI', 3],
      ['CSSMODE', 1],
    ])
      mem.setUint32(css + offset(n), x);
    const list = read('ASLIST'),
      link = 16,
      free = read('ASL');
    mem.setUint16(list + link + 4, pending ? 0 : 300);
    [0x45, 15, link, 10].forEach((v, i) => mem.setUint32(stack + 64 + 4 * i, v));
    m.pc = origin + 4 * (words('RTJUMP')[1] >>> 16);
    const limit = m.steps + 10000;
    while (!m.done && m.steps < limit) m.step();
    assert.equal(m.pc, stop);
    assert.equal(m.regs[11], stack);
    assert.equal(read('PPCURR'), expected.length * 4);
    assert.deepEqual(
      expected.map((_, i) => mem.getUint32(read('CODE') + 4 * i)),
      expected,
    );
    assert.equal(mem.getUint16(list + link + 4), pending ? free : 300);
    if (pending)
      assert.deepEqual(
        [0, 4, 8, 12].map((i) => mem.getUint32(list + free + i)),
        [0, 0, Number(short), 0],
      );
  }
}
function verifySort(cpu, value, words, started) {
  const origin = 2000000,
    stop = 4096,
    stack = 820000,
    records = 930000;
  const m = new Machine({ bytes: [], codeEnd: stop }, cpu.memory.length);
  m.memory.set(started.memory);
  m.memory.set(cpu.memory.subarray(sectionOne, sectionOne + value('CABUF')), origin);
  m.memory.set(
    cpu.memory.subarray(value('CODE'), value('CODE') + value('PPCURR')),
    origin + value('CABUF'),
  );
  const mem = new DataView(m.memory.buffer);
  const entry = origin + 4 * (words('QSORT')[1] >>> 16);
  for (const input of [[7], [2, 1], [5, -1, 8, 0, -3, 17], [1, 2, 3, 4], [7, 7, 0, 7, -5, 7]]) {
    m.regs.set(started.regs);
    m.regs[11] = stack;
    m.regs[15] = stop;
    for (let r = 4; r < 15; r++) mem.setUint32(stack + 4 * r, m.regs[r]);
    for (let i = 0; i < 64; i++) mem.setUint32(m.regs[12] + 256 + 4 * i, 4096 * i);
    [records, 1, input.length].forEach((v, i) => mem.setUint32(stack + 64 + 4 * i, v));
    m.memory.fill(165, records, records + 16 * (input.length + 2));
    input.forEach((v, i) =>
      [v, i, ~v, i + 27].forEach((x, j) => mem.setInt32(records + 16 * (i + 1) + 4 * j, x)),
    );
    m.pc = entry;
    const limit = m.steps + 50000;
    while (!m.done && m.steps < limit) m.step();
    assert.equal(m.pc, stop);
    assert.equal(m.regs[11], stack);
    const result = input.map((_, i) =>
      [0, 4, 8, 12].map((d) => mem.getInt32(records + 16 * (i + 1) + d)),
    );
    assert.deepEqual(
      result.map((row) => row[0]),
      [...input].sort((a, b) => a - b),
    );
    assert.deepEqual(
      result.map((row) => row[1]).sort((a, b) => a - b),
      input.map((_, i) => i),
    );
    for (const [v, i, c, d] of result) assert.deepEqual([v, c, d], [input[i], ~v, i + 27]);
    for (const i of [0, input.length + 1])
      assert.ok(m.memory.slice(records + i * 16, records + i * 16 + 16).every((x) => x === 165));
  }
}
export function checkGeneration(
  overlay,
  memory,
  end,
  built,
  program,
  source,
  verifyFetch = false,
  outputPath,
) {
  // Supply a process-local COMREG map via R13. Exercise both outcomes
  // of the original FILEADDR test, including its threshold comparisons.

  for (const [space, options, expected, probeSource] of [
    [0, 0, 255],
    [8000, 0, 255],
    [8001, 0, 511],
    [32000, 0, 511],
    [32001, 0, 1023],
    [409600, 0, 1023],
    [409601, 0, 2047],
    [1, 8, 2047],
    [4096, 1 << 23, 255],
    [100, 2 | 4 | 16 | 32 | 64 | 8192 | 32768 | 65536 | 262144, 255],
    [409601, 2 | 4 | 16 | 32 | 64 | 8192 | 32768 | 65536 | 262144, 2047],
    [null, 0, null],
    [50, 0, 255, Buffer.from('\n\n%BEGIN\n%TRUSTEDPROGRAM\n%INTEGER ALPHA,Z\n%ENDOFPROGRAM\n')],
  ]) {
    const cpu = new Machine({ bytes: [], codeEnd: 65534 }, 8 * 1024 * 1024);
    cpu.memory.set(memory.subarray(1900000, 2010000), 180000);
    cpu.memory.set(memory.subarray(1760000, 1763072), 40960 - 3072);
    cpu.memory.set(built.bytes, 1800000);
    cpu.memory.set(memory.slice(1750000, 1752048), 1750000);
    cpu.memory.set(Buffer.from(overlay.perm20, 'base64'), 1750000);
    cpu.pc = cpu.regs[10] = 1800000;
    installPerm(cpu, overlay, 1750000, 1000000);
    cpu.regs[13] = 40960 - 3072;
    const v = new DataView(cpu.memory.buffer);
    cpu.regs[8] = 8192;
    cpu.regs[9] = 32768;
    cpu.regs[11] = 49152;
    // Require both P20 and the startup XC instructions to clear dirty storage.
    cpu.memory.fill(165, 49152, 49152 + 128);
    for (const [offset, length] of [
      [100, 108],
      [208, 24],
      [248, 144],
    ])
      cpu.memory.fill(165, 32768 + offset, 32768 + offset + length);
    v.setInt32(40960 + 46 * 4, space === null ? 0 : 45056);
    v.setInt32(40960 + 27 * 4, options);
    v.setInt32(45056, space ?? 0);
    v.setInt32(45060, 24);
    v.setInt32(40960 + 4, 60000);
    installReader(cpu, overlay, program, probeSource ?? source, built);
    const advance = (stop) => {
      const deadline = cpu.steps + 5000000;
      while (cpu.pc !== stop && cpu.steps < deadline) {
        try {
          cpu.step();
        } catch (e) {
          const bank = Object.entries(overlay.declarations.traps).find(
            ([, address]) => address === cpu.pc,
          )?.[0];
          const line = v.getInt32(32768 + overlay.globals.LINE);
          throw Error(
            'Generation failed on line ' +
              line +
              ' at PC ' +
              cpu.pc +
              ' in ' +
              (bank ?? cpu.regs[10]),
            { cause: e },
          );
        }
      }
      assert.equal(cpu.pc, stop);
    };
    advance(1800000 + built.starts.get(183));
    // FREE and TOTAL go out of scope. Their storage is reused below.
    const total = v.getInt32(32768 + 2800),
      free = v.getInt32(32768 + 2796);
    // P13 saved the vector address in the GLA. AVLWSP is the first
    // dynamic allocation, so the descriptor and head must still be intact.
    const matrix = v.getUint32(cpu.regs[13] + 36);
    assert.ok(matrix >= 32768 && matrix + 44 <= 32768 + 2796);
    assert.deepEqual(
      Array.from({ length: 11 }, (_, i) => v.getUint32(matrix + 4 * i)),
      [0x20002, 0, 7, 8, 0, 11, 96, 49344, 49344, matrix, 8],
    );
    assert.equal(cpu.regs[11], 49152 + 192 + 192 + 40 + 2 * 272);
    let top = cpu.regs[11];
    cpu.memory.fill(165, top, 150000);
    advance(1800000 + built.starts.get(284));
    const names = expected ?? 255;
    for (const [head, dv, width, length] of [
      [2800, 2784, 1, (space === null ? 350 : names + 100) + 11],
      [2832, 2816, 1, (space === null ? 10816 : Math.min(names * 28, 32760) & -16) + 33],
      [2864, 2848, 1, v.getInt16(32848) + 21],
      [2896, 2880, 2, names + 1],
      [2912, 2880, 2, names + 1],
    ]) {
      const words = (offset) => [0, 4, 8, 12].map((d) => v.getUint32(32768 + offset + d));
      assert.deepEqual(words(head), [top, top, 32768 + dv, width]);
      assert.deepEqual(words(dv), [65536 + width, 0, length - 1, length]);
      top = (top + length * width + 7) & -8;
    }
    assert.equal(v.getInt32(32768 + 8), top);
    assert.equal(cpu.regs[11], top + 128 + 4 * 24);
    assert.equal(v.getInt32(32768 + 436), 500);
    for (const [offset, length] of [
      [100, 108],
      [208, 24],
      [248, 144],
    ])
      assert.ok(cpu.memory.slice(32768 + offset, 32768 + offset + length).every((n) => n === 0));
    // WARNINGS is the eleventh array pointer in the GLA, starting at 108.
    const warnings = v.getUint32(cpu.regs[13] + 148);
    assert.equal(warnings, cpu.regs[13] + 152);
    v.setUint32(warnings, 0xffffffff);
    advance(1800000 + built.starts.get(335));
    const listing = readListing(cpu);
    const variant = options & (1 << 23) ? 'IMPS' : 'IMP';
    const asl = space === null ? 10816 : Math.min(names * 28, 32760) & -16;
    assert.equal(
      listing,
      '\n\n\n' +
        ' '.repeat(20) +
        'E.R.C.C. ' +
        variant +
        ' COMPILER RELEASE 9 VERSION 18\n\n\n' +
        String(names).padStart(6) +
        String(asl).padStart(6),
    );
    // Follow the L instructions' actual base/displacement operands. Dirty each
    // target before the XC instructions run and verify their full extent.
    const targets = new Map();
    for (const [line, length] of [
      [335, 48],
      [336, 24],
      [337, 24],
      [338, 24],
      [339, 24],
      [340, 192],
      [341, 92],
      [342, 92],
      [343, 92],
      [344, 92],
      [347, 40],
    ]) {
      const pc = 1800000 + built.starts.get(line);
      assert.equal(v.getUint16(pc), 0x5810);
      const operand = v.getUint16(pc + 2),
        head = cpu.regs[operand >> 12] + (operand & 4095);
      const target = v.getUint32(head);
      assert.ok(
        (target >= 32768 + 448 && target + length <= 32768 + 2796) ||
          (target >= 49152 && target + length <= 49152 + 424),
        'array at ' + line + ' address ' + target,
      );
      targets.set(line, { target, length });
      cpu.memory.fill(165, target, target + length);
    }
    advance(1800000 + built.starts.get(345));
    for (const [line, { target, length }] of targets)
      if (line !== 347)
        assert.ok(
          cpu.memory.slice(target, target + length).every((x) => x === 0),
          'XC ' + line,
        );
    advance(1800000 + built.starts.get(348));
    const register = targets.get(341).target,
      usage = targets.get(342).target;
    for (const index of [10, 11, 13]) assert.equal(v.getInt32(register + 4 * index), -1);
    assert.equal(v.getInt32(usage + 40), 12);
    assert.ok(
      cpu.memory.slice(targets.get(347).target, targets.get(347).target + 40).every((x) => x === 0),
    );
    advance(1800000 + built.starts.get(355));
    const list = v.getUint32(32768 + 2832);
    for (let i = 0; i < asl; i += 16) assert.equal(v.getUint16(list + i + 30), i);
    for (const i of [0, 4, 8]) assert.equal(v.getInt32(list + i), -1);
    assert.equal(v.getUint32(list + 12), 0xffff0000);
    advance(1800000 + built.starts.get(367));
    const freeBefore = v.getInt32(32852);
    const word = v.getUint32(32768 + 2896),
      tag = v.getUint32(32768 + 2912);
    for (const ptr of [word, tag])
      assert.ok(cpu.memory.slice(ptr, ptr + 2 * (names + 1)).every((x) => x === 0));

    advance(1800000 + built.starts.get(377));
    verifyNames(v, names, freeBefore, word, tag, list);
    advance(1800000 + built.starts.get(378));
    const a = v.getUint32(32768 + overlay.a);
    assert.equal(v.getInt16(a - 14), 2);
    assert.equal(v.getBigUint64(a - 12), 0x413243f6a8885a31n);
    const code = 49152 + 424 + 272;
    const firstWords = '58cd005c50fb003c45fc004c';
    assert.equal(Buffer.from(cpu.memory.slice(code, code + 12)).toString('hex'), firstWords);
    assert.equal(v.getUint32(32768 + 104), 12);
    assert.equal(v.getUint32(32768 + 164), 12);
    assert.equal(v.getInt32(register + 48), -1);
    assert.equal(v.getInt32(usage + 48), 18);
    if (space === 0) {
      console.log(listing);
      // A separate boundary test. Execute the same two PCONST calls with
      // a nearly full buffer, forcing the last call through CODEOUT.
      const probe = new Machine(
        { bytes: [], codeEnd: 1800000 + built.starts.get(358) },
        cpu.memory.length,
      );
      probe.memory.set(cpu.memory);
      probe.regs.set(cpu.regs);
      probe.pc = 1800000 + built.starts.get(356);
      const d = new DataView(probe.memory.buffer);
      d.setUint32(32768 + 104, 248);
      d.setUint32(32768 + 164, 248);
      for (let i = 0; i < 248; i++) probe.memory[code + i] = i;
      while (!probe.done && probe.steps < 10000) {
        try {
          probe.step();
        } catch (cause) {
          throw Error(
            'CODEOUT at ' +
              probe.pc +
              ' near ' +
              [...built.starts].filter(([, o]) => o <= probe.pc - 1800000).at(-1),
            { cause },
          );
        }
      }
      assert.ok(probe.done);
      const object = readObject(probe, 1750000);
      assert.equal(object.sections[0].length, 256);
      assert.equal(d.getUint32(32768 + 104), 0);
      assert.equal(d.getUint32(32768 + 100), 256);
      assert.equal(d.getUint32(32768 + 164), 256);
      assert.deepEqual(
        object.sections[0].slice(0, 248),
        Uint8Array.from({ length: 248 }, (_, i) => i),
      );
      assert.equal(Buffer.from(object.sections[0].slice(248)).toString('hex'), firstWords.slice(8));
      console.log('PCONST and CODEOUT flushed 256 verified bytes through LPUT');
    }

    const caller = cpu.regs.slice();
    advance(1750000 + 3200);
    assert.equal(v.getInt16(a), 0);
    assert.equal(v.getInt16(a + 2), 12);
    // A second %BEGIN requires the general block path, including checks
    // and an entry point. It must not repeat the synthetic prologue.
    if (space === 0) {
      const nested = new Machine(
        { bytes: [], codeEnd: 1753200 + overlay.unsupported },
        cpu.memory.length,
      );
      nested.memory.set(cpu.memory);
      nested.regs.set(cpu.regs);
      nested.pc = cpu.pc;
      const nv = new DataView(nested.memory.buffer);
      nv.setInt32(32768 + overlay.globals.LEVEL, 1);
      while (!nested.done && nested.steps < 100) nested.step();
      assert.equal(nested.pc, 1753200 + overlay.unsupported);
      assert.equal(nv.getInt32(32852), freeBefore - 54 * 16);
    }
    advance(1800000 + built.starts.get(379));
    const addr = (n) => 32768 + overlay.globals[n];
    const value = (n) => v.getInt32(addr(n));
    const half = (n) => v.getUint16(addr(n));
    const numbered = !(options & (4 | 65536));
    const prefix = firstWords + '189b41bb0000' + (numbered ? '9200d0179200d016' : '');
    assert.equal(value('CA'), prefix.length / 2);
    assert.equal(value('PPCURR'), prefix.length / 2);
    assert.equal(Buffer.from(cpu.memory.slice(code, code + value('CA'))).toString('hex'), prefix);
    assert.equal(cpu.memory[addr('MONE')], numbered ? 0 : 1);
    for (const [name, expected] of Object.entries({
      LEVEL: 1,
      RLEVEL: 1,
      RBASE: 9,
      N: 64,
      NMAX: 64,
      CCSTATE: -1,
      FLAG: 0,
    }))
      assert.equal(value(name), expected, name);
    assert.equal(half('RNEXT'), 411);
    assert.equal(v.getInt32(value('SET') + 4), 16);
    assert.equal(v.getInt16(value('NAMES') + 2), -1);
    for (const n of ['L', 'M']) assert.equal(v.getInt16(value(n) + 2), 0);
    assert.equal(v.getInt32(register + 36), -1);
    assert.equal(v.getInt32(usage + 36), 0);
    const saved = freeBefore - 54 * 16;
    assert.equal(half('LEVELINF'), saved);
    const cell = (offset) => [0, 4, 8, 12].map((n) => v.getUint32(list + offset + n));
    assert.deepEqual(cell(saved), [0, 12, 0, 0]);
    assert.equal(v.getInt32(32852), saved - 16);
    assert.equal(cpu.regs[8], caller[8]);
    assert.equal(cpu.regs[10], caller[10]);
    advance(1800000 + built.starts.get(395));
    assert.equal(v.getUint32(40960 + 24 * 4), 16);
    let nextCell = saved - 16;
    let head = 0;
    const push = (word, location) => {
      assert.deepEqual(cell(nextCell), [word >>> 0, 0, location, head]);
      head = nextCell;
      nextCell -= 16;
    };
    for (let i = 1; i <= 3; i++) {
      push(i, 0x800000e0 + 4 * i);
      push(i << 12, 0x80000100 + 4 * i);
    }
    push(-1, 16);
    push(255, 24);
    push(-4, 0x800000f8);
    push(-8, 0x800000fc);
    assert.equal(half('CONSTL4'), head);
    head = 0;
    push(0x41100000, 0x800000c8);
    assert.equal(half('CONSTL8'), head);
    head = 0;
    push(0, 0);
    const dummy = head;
    head = 0;
    push(0, dummy);
    assert.equal(half('DUMMYFORMAT'), head);
    assert.equal(half('CONSTL6'), 0);
    assert.equal(v.getInt32(32852), nextCell);
    const main = 1800000 + built.starts.get(8575);
    assert.equal(v.getUint32(1750000 + 1012), main);
    advance(main);
    assert.equal(cpu.regs[10], main);
    if (space === 409601 && verifyFetch)
      checkEveryFetch(cpu, overlay, program, memory, end, main, 1800000 + built.starts.get(8581));
    const entryLine = probeSource ? 3 : 2;
    const variables = probeSource ? ['ALPHA', 'Z'] : ['I', 'J', 'K'];
    const nextRecord = (line, form) => {
      advance(1700000);
      advance(1800000 + built.starts.get(8581));
      assert.equal(value('STMTSHELD'), 1);
      assert.equal(v.getInt16(value('STPTRS') + 2), 1);
      assert.equal(v.getInt16(a), line);
      assert.equal(value('LINE'), line);
      assert.equal(v.getInt16(a + 2), form);
      assert.equal(v.getInt16(a + 2 * value('R')), 0);
      assert.equal(cpu.memory[addr('HIT')], 1);
    };
    nextRecord(entryLine, 12);
    assert.equal(value('R'), 2);
    nextRecord(entryLine + 1, 20);
    assert.equal(value('LEVEL'), 2);
    assert.equal(value('RLEVEL'), 1);
    assert.equal(value('N'), 76);
    assert.equal(v.getInt16(value('L') + 4), entryLine);
    assert.equal(half('LEVELINF'), nextCell);
    assert.deepEqual(cell(nextCell), [0, 0x400040, 411 << 16, saved]);
    assert.equal(cpu.memory[addr('CPRMODE')], 1);
    assert.equal(Buffer.from(cpu.memory.slice(1753096, 1753101)).toString('latin1'), '\x04S#GO');
    nextRecord(entryLine + 2, 7);
    assert.equal(value('MARGIN'), 512);
    assert.equal(cpu.memory[addr('COMPILER')], options & 65536 ? 1 : 0);
    assert.equal(value('R'), 6 + variables.length);
    const ids = variables.map((name, i) => {
      const id = v.getUint16(a + 12 + 2 * i);
      assert.ok(id <= names);
      const pos = value('LETT') + v.getUint16(word + 2 * id);
      assert.equal(cpu.memory[pos], name.length);
      assert.equal(
        Buffer.from(cpu.memory.slice(pos + 1, pos + 1 + name.length)).toString('latin1'),
        name,
      );
      return id;
    });
    nextRecord(6, probeSource ? 8 : 17);
    assert.equal(value('N'), 76 + 4 * ids.length);
    assert.equal(v.getUint16(value('NAMES') + 4), ids.at(-1));
    for (const [i, id] of ids.entries()) {
      const offset = v.getUint16(tag + 2 * id);
      assert.equal(offset, nextCell - 16 * (i + 1));
      assert.deepEqual(cell(offset), [
        0x10290,
        4,
        (76 + 4 * i) << 16,
        ((ids[i - 1] ?? 65535) << 16) >>> 0,
      ]);
    }
    const bytes =
      prefix +
      '90ab9040' +
      (options & 64 ? '' : '580d0014500090484100000' + entryLine + '4000d014') +
      (numbered ? '920' + entryLine + 'd0179200d016' : '') +
      '05a0';
    assert.equal(value('CODEBASE'), bytes.length / 2);
    assert.equal(v.getInt32(value('GRINF') + 40), bytes.length / 2);
    const expectedCode =
      bytes +
      (options & 65536 ? '' : '410000049812d040121147a0a0125820200019b24720c054') +
      (numbered ? '920' + (entryLine + 2) + 'd017' : '') +
      (options & 16 ? '' : probeSource ? '9280904cd206904d904c' : '9280904cd20a904d904c');
    assert.equal(value('CA'), expectedCode.length / 2);
    assert.equal(value('PPCURR'), value('CA'));
    assert.equal(
      Buffer.from(cpu.memory.slice(code, code + value('CA'))).toString('hex'),
      expectedCode,
    );
    assert.equal(value('STMTS'), 4);
    assert.equal(v.getInt32(2097152 + program.fields.STMTS), 4);
    if (!probeSource) {
      assert.equal(value('R'), 22);
      assert.equal(v.getUint32(a + 34), 121);
      const pool = v.getUint32(a + 38);
      assert.equal(pool, 180000);
      assert.deepEqual(
        cpu.memory.slice(2097152 + pool, 2097152 + pool + 121),
        memory.slice(1900000, 1900121),
      );
      assert.equal(v.getInt32(2097152 + program.fields.PHYSICAL), 29);
    }
    if (!probeSource) {
      // Inspect the queue after each fetch. Only the CPU modifies it.
      const queue = 1800000 + built.starts.get(8581);
      for (let i = 5; i <= 57; i++) {
        advance(main);
        advance(queue);
        assert.equal(value('STMTS'), i);
        if (space === 0 && value('LINE') === 151) {
          advance(main);
          checkHeaders(cpu, overlay, program, source, main, tag, queue);
          advance(queue);
          i++;
          assert.equal(value('LINE'), 153);
        }
      }
      assert.equal(value('LINE'), 157);
      assert.equal(value('LEVEL'), 3);
      assert.equal(value('RLEVEL'), 1);
      assert.equal(v.getInt16(a + 2), 1);
      assert.equal(v.getInt16(a + 44), 46);
      const opt = !!(options & 65536);
      const fields = overlay.declarations.fields;
      const get = (n) => v.getUint32(fields[n]);
      const dict = new Map();
      function refresh() {
        dict.clear();
        for (let i = 0; i <= names; i++) {
          const at = value('LETT') + v.getUint16(word + 2 * i);
          if (cpu.memory[at])
            dict.set(
              Buffer.from(cpu.memory.subarray(at + 1, at + 1 + cpu.memory[at])).toString('latin1'),
              i,
            );
        }
      }
      refresh();
      const id = (n) => {
        assert.ok(dict.has(n), n);
        return dict.get(n);
      };
      const head = (n) => v.getUint16(tag + 2 * id(n));
      const words = (n) => {
        assert.ok(head(n), n);
        return cell(head(n));
      };
      const offset = (n) => words(n)[2] >>> 16;
      assert.equal(v.getUint16(a + 10), id('FILEADDR'));
      assert.equal(v.getUint16(a + 28), id('COMREG'));
      assert.equal(get('RELCOUNT'), 33);
      const gla = get('GLADATA'),
        shared = get('SHARED'),
        priv = get('PRIVATEAREA');
      const vectors = [
        ['OPC', 0, 120, 1],
        ['NEM', 0, 120, 4],
        ['HASHALT', 0, 218, 1],
        ['FIXEDGLA', 0, 28, 4, true],
        ['TSNAME', 0, 53, 2],
        ['BYTES', 0, 7, 1],
        ['GRMAP', 0, 14, 1],
        ['PRECEDENCE', 1, 12, 1],
        ['TRTABS', 0, 1283, 1, true],
        ['TYPEFLAG', 1, 6, 1, true],
        ['WARNINGS', 0, 30, 2, true],
      ];
      let pool = 180000;
      for (const [i, [name, low, high, width, own]] of vectors.entries()) {
        const off = offset(name),
          at = gla + off;
        assert.equal(off, 108 + i * (opt ? 12 : 16), name);
        const start = v.getInt32(at + 4);
        assert.equal(v.getInt32(at), start - low * width, name);
        const data = (own ? priv : shared) + start;
        const length = (high - low + 1) * width;
        if (name === 'WARNINGS')
          assert.ok(cpu.memory.slice(data, data + length).every((x) => x === 0));
        else
          assert.deepEqual(
            cpu.memory.slice(data, data + length),
            memory.slice(1900000 + pool - 180000, 1900000 + pool - 180000 + length),
            name,
          );
        if (name !== 'WARNINGS') pool = (pool + length + 7) & -8;
        for (let j = 0; j < 3; j++)
          assert.equal(
            v.getUint32(get('RELOCS') + 12 * i + 4 * j),
            ((own && j < 2 ? 5 : 4) << 24) + off + 4 * j,
            name,
          );
        if (!opt) {
          const dv = shared + v.getUint32(at + 8);
          assert.deepEqual(
            [0, 4, 8, 12].map((k) => v.getInt32(dv + k)),
            [65536 + width, low, high, high - low + 1],
            name,
          );
          assert.equal(v.getInt32(at + 12), width);
        }
      }
      assert.equal(v.getUint32(gla + offset('MASK1')), 0x0f0f0f0f);
      assert.equal(v.getUint32(gla + offset('PI2')), 0xa8885a31);
      assert.equal(v.getUint16(gla + offset('MAXLEVELS')), 11);
      assert.equal(words('MAXLEVELS')[2] & 65535, 11);
      assert.equal(words('FETCHAR')[0], (10000 << 16) | 0x29f);
      assert.equal(words('FETCHAR')[2], 4096);
      for (const [name, kind, formal] of [
        ['STOREAR', 10000, 1001],
        ['COMREG', 12001, 1],
      ]) {
        const [s1, s2, s3] = words(name);
        assert.equal(s1, (kind << 16) | (name === 'COMREG' ? 0x29e : 0x29f));
        assert.equal(s3 & 65535, 4097);
        assert.deepEqual(cell(s3 >>> 16), [formal, 0x40040, 0, 0]);
        if (name === 'COMREG') assert.equal((s2 >>> 16) * 4, get('XREF'));
      }
      assert.equal(get('XNAME'), id('COMREG'));
      assert.equal(words('OPTFORM')[1], 16);
      let field = offset('OPTFORM');
      for (const [name, pos, width] of [
        ['COUNT', 0, 1],
        ['TYPE', 1, 1],
        ['BITS', 4, 4],
        ['PTYPE', 8, 4],
        ['XTRA', 12, 4],
      ]) {
        const [s1, s2, s3, s4] = cell(field);
        assert.equal(s1 >>> 20, id(name));
        assert.equal(s2, width);
        assert.equal(s3 >>> 16, pos);
        field = s4;
      }
      assert.equal(field, 0);
      assert.equal(words('OPTINF')[2] & 65535, head('OPTFORM'));
      assert.equal(value('N'), opt ? 3072 : 804);
      assert.equal(offset('FREE'), value('N') - 8);
      assert.equal(offset('TOTAL'), value('N') - 4);
      const before = value('CA');
      const after = 1704096 + overlay.queueSlots.AFTER;
      advance(after);
      assert.equal(value('LINE'), 157);
      assert.equal(value('CA'), before + (numbered ? 12 : 8));
      const state = verifyPrologue(
        cpu,
        overlay,
        value,
        offset,
        shared,
        bytes.length / 2 + (opt ? 0 : 24),
        opt,
        built,
      );
      assert.equal(dict.size, 233);
      assert.equal(value('CA'), opt ? 362 : 660);
      let peak = value('STMTSHELD');
      for (const line of [
        158, 159, 159, 160, 161, 162, 163, 163, 164, 164, 165, 166, 167, 168, 169, 170, 171, 172,
        173, 174, 175, 176, 176, 177, 178, 179, 180, 180, 181,
      ]) {
        cpu.step();
        advance(after);
        assert.equal(value('LINE'), line);
        peak = Math.max(peak, value('STMTSHELD'));
      }
      const locals = Object.fromEntries(
        ['FREE', 'TOTAL', 'NNAMES', 'ASL', 'CCSIZE', 'DSIZE'].map((name) => [name, offset(name)]),
      );
      const counter = (n) => v.getUint32(1704096 + overlay.queueSlots[n]);
      assert.deepEqual([peak, counter('SAVED'), counter('SHIFTS')], opt ? [13, 30, 29] : [1, 0, 0]);
      cpu.step();
      advance(after);
      assert.equal(value('LINE'), 182);
      assert.equal(value('LEVEL'), 2);
      assert.equal(head('FREE'), 0);
      assert.equal(head('TOTAL'), 0);
      assert.equal(value('N'), opt ? 3052 : 784);
      assert.equal(value('STMTSHELD'), 1);
      assert.equal(value('TOPPTR'), 500);
      assert.equal(value('CA'), opt ? 846 : 1260);
      const arrayStart = value('CA'),
        outer = value('N');
      for (const line of [183, 185]) {
        cpu.step();
        advance(after);
        assert.equal(value('LINE'), line);
      }
      refresh();
      for (const name of ['CC', 'ASLIST', 'LETT', 'WORD', 'TAGS']) {
        locals[name] = offset(name);
        assert.equal(words(name)[0] >>> 16, name === 'WORD' || name === 'TAGS' ? 121 : 111);
      }
      assert.equal(value('N'), outer + 144);
      // The reconstructed object service uses R1–R4. Keep unavailable
      // imports on the PERM IDL trap, with their displacement in R13.
      function linkImports() {
        const { test, gla: target } = state;
        const image = new DataView(test.memory.buffer);
        const adapter = Buffer.from(overlay.declarations.lputAdapter, 'base64');
        assert.ok(lputAdapterAddress + adapter.length <= 1752048);
        test.memory.set(adapter, lputAdapterAddress);
        const refs = new Map();
        for (let i = 0; i < get('IMPORTCOUNT'); i++) {
          const item = v.getUint32(get('IMPORTS') + i * 4);
          refs.set(item >>> 16, item & 65535);
        }
        assert.equal(refs.size, 4);
        assert.equal(refs.get(id('COMREG')), get('XREF'));
        for (const name of ['LPUT', 'IOCP', 'RECODE']) {
          const d = refs.get(id(name));
          assert.equal(d, (words(name)[1] >>> 16) * 4);
          const entry =
            name === 'LPUT' ? [1750000, 0, lputAdapterAddress, 0] : [1750000, d, 1750224, 0];
          entry.forEach((word, i) => image.setUint32(target + d + i * 4, word));
        }
        return refs;
      }
      const arrayEnd = value('CA');
      assert.equal(arrayEnd, opt ? 1048 : 1486);
      while (value('LINE') < (names === 255 ? 195 : 240)) {
        cpu.step();
        advance(after);
      }
      refresh();
      assert.equal(value('CA'), arrayEnd);
      function checkSpec(name, kind, formal, simple = true) {
        const [s1, s2, s3] = words(name);
        assert.equal(s1 >>> 16, kind, name);
        assert.equal(s3 & 65535, (simple ? 4096 : 0) + formal.length, name);
        let node = s3 >>> 16;
        for (const [type, width, at] of formal) {
          assert.ok(node, name);
          const [t, w, k, next] = cell(node);
          assert.deepEqual([t, w, k], [type, width * 65536 + at, 0], name);
          node = next & 65535;
        }
        assert.equal(node, 0, name);
        return (s2 >>> 16) * 4;
      }
      assert.equal(
        checkSpec('IOCP', 10000, [
          [1, 4, 64],
          [1, 4, 68],
        ]),
        get('XREF') + 16,
      );
      assert.equal(checkSpec('CODEOUT', 10000, []), 0);
      if (names !== 255) {
        assert.equal(value('STMTS'), 138);
        assert.equal(dict.size, 309);
        checkSpec('FIND', 10001, [
          [1, 4, 64],
          [1, 4, 68],
        ]);
        checkSpec('PUSH123', 10000, [
          [1021, 4, 64],
          [1, 4, 68],
          [1, 4, 72],
          [1, 4, 76],
        ]);
        checkSpec(
          'READLINE',
          10000,
          [
            [11, 1, 64],
            [11, 1, 65],
          ],
          false,
        );
        checkSpec(
          'TOAR8',
          10000,
          [
            [1, 4, 64],
            [32, 8, 72],
          ],
          false,
        );
        checkSpec('FROMAR8', 10000, [
          [1, 4, 64],
          [1032, 4, 68],
        ]);
        assert.equal(
          checkSpec('LPUT', 10000, [
            [1, 4, 64],
            [1, 4, 68],
            [1, 4, 72],
            [1, 4, 76],
          ]),
          get('XREF') + 32,
        );
        for (const line of [241, 243, 250, 252, 280, 281, 282, 283, 283]) {
          cpu.step();
          advance(after);
          assert.equal(value('LINE'), line);
        }
        refresh();
        for (const [num, name] of [
          [1, 'OFL'],
          [2, 'OFL'],
          [9, 'INEND'],
          [18, 'SUBSCHAR'],
        ])
          assert.equal(v.getUint32(get('HANDLERS') + num * 4), 16384 + id(name));
        const data = shared + v.getUint32(gla + offset('ILETT') + 4);
        assert.deepEqual(
          cpu.memory.slice(data, data + 411),
          memory.slice(1900000 + pool - 180000, 1900000 + pool - 180000 + 411),
        );
        while (value('LINE') < 320) {
          cpu.step();
          advance(after);
        }
        assert.equal(value('LINE'), 320);
        assert.equal(value('CA'), opt ? 1920 : 2622);
        assert.equal(value('STMTS') - value('STMTSHELD') + 1, 200);
        if (space === 409601 && !opt)
          checkObjectCalls(cpu, overlay, program, source, after, offset, state, linkImports(), id);
        cpu.step();
        advance(after);
        assert.equal(value('LINE'), 325);
        for (const line of [326, 326, 327, 328, 329, 330, 331, 332, 333, 334, 334]) {
          cpu.step();
          advance(after);
          assert.equal(value('LINE'), line);
        }
        for (let record = 213; record <= 245; record++) {
          cpu.step();
          advance(after);
        }
        assert.equal(value('LINE'), 354);
        assert.equal(value('CA'), opt ? 2442 : 3236);
        assert.equal(value('STMTS') - value('STMTSHELD') + 1, 245);
      } else {
        // PNAME sees the full 256-slot hash table while parsing LPUT.
        // Stop a copy at LIMIT, before the parser swaps low memory back.
        assert.equal(value('STMTS'), 99);
        const probe = new Machine({ bytes: [], codeEnd: program.errors.LIMIT }, cpu.memory.length);
        probe.memory.set(cpu.memory);
        probe.regs.set(cpu.regs);
        probe.pc = after;
        while (!probe.done && probe.steps < 100000) probe.step();
        assert.ok(probe.done);
        const pv = new DataView(probe.memory.buffer);
        assert.equal(pv.getInt32(program.fields.PHYSICAL), 196);
        for (let i = 0; i <= names; i++) assert.notEqual(pv.getUint16(2097152 + word + i * 2), 0);
      }
      // Relocate the generated GLA in the test machine, keeping the
      // process-local map and the frame made by the prologue.
      const { gla: target, test } = state;
      test.memory.set(cpu.memory.subarray(priv, priv + value('CONSTPTR')), priv);
      test.memory.set(cpu.memory.subarray(shared, shared + value('SSTL')), shared);
      const image = new DataView(test.memory.buffer);
      test.memory.set(cpu.memory.subarray(gla + 108, gla + value('GLACA')), target + 108);
      for (let i = 0; i < get('RELCOUNT'); i++) {
        const rel = v.getUint32(get('RELOCS') + 4 * i);
        const at = target + (rel & 0xffffff);
        image.setUint32(at, image.getUint32(at) + (rel >>> 24 === 5 ? priv : shared));
      }
      test.memory.set(Buffer.from(overlay.perm20, 'base64').subarray(80), 1750080);
      if (names !== 255) linkImports();
      const started = verifyGeneratedStartup(
        cpu,
        value,
        (n) => locals[n] ?? offset(n),
        before,
        state,
        outer,
        arrayStart,
        arrayEnd,
        numbered,
      );
      if (names !== 255) {
        function compileLines(lines) {
          for (const line of lines) {
            cpu.step();
            advance(after);
            assert.equal(value('LINE'), line);
          }
        }
        compileLines([355, 356, 357, 358, 359, 359, 360, 366, 366, 366, 367]);
        assert.equal(value('CA'), opt ? 2620 : 3458);
        const loopStart = value('CA');
        let linked;
        if (space === 409601 && !opt)
          for (const layout of ['short-overflow', 'near', 'far'])
            linked = verifyRoutineLinks(
              cpu,
              overlay,
              program,
              source,
              after,
              head,
              offset,
              state,
              started,
              layout,
            );
        compileLines([368, 369, 370, 371, 371, 372, 372]);
        const beforePname = value('CA');
        if (linked) {
          // Run the first iteration up to the pending PNAME call.
          const { origin, frame } = state;
          const loop = new Machine(
            { bytes: [], codeEnd: origin + value('CA') },
            linked.memory.length,
          );
          loop.memory.set(linked.memory);
          loop.regs.set(linked.regs);
          loop.pc = origin + loopStart;
          for (let i = loopStart; i < value('CA'); i++) {
            loop.memory[origin + i] =
              cpu.memory[i < value('CABUF') ? sectionOne + i : value('CODE') + i - value('CABUF')];
          }
          while (!loop.done && loop.steps < 10000) loop.step();
          assert.ok(loop.done);
          const lv = new DataView(loop.memory.buffer);
          const read = (name) => lv.getUint32(frame + offset(name));
          assert.equal(read('J'), 11);
          assert.equal(read('R'), 2);
          assert.equal(read('Q'), read('CC') + 1);
          const list = lv.getUint32(state.gla + offset('ILETT'));
          assert.deepEqual(
            loop.memory.slice(read('Q'), read('Q') + 11),
            loop.memory.slice(list + 1, list + 12),
          );
          assert.equal(loop.memory[read('Q') + 11], 59);
        }
        compileLines([372, 373, 373, 373, 374, 377, 377, 377, 378, 378, 378, 379, 380]);
        assert.equal(value('CA'), opt ? 2966 : 3884);
        assert.equal(value('STMTS') - value('STMTSHELD') + 1, 276);
        const through = (record, line) => {
          while (value('STMTS') - value('STMTSHELD') + 1 < record) {
            cpu.step();
            advance(after);
          }
          assert.equal(value('LINE'), line);
          assert.equal(value('STMTS') - value('STMTSHELD') + 1, record);
          refresh();
        };
        const tail = value('GLACA');
        through(444, 572);
        checkWarnings(cpu, value, started, state, offset, 4 * (words('WARN')[1] >>> 16));
        through(655, 807);
        through(782, 929);
        through(1017, 1141);
        verifyEmitters(cpu, value, started, state, offset, words, opt, get, tail, beforePname);
        through(1107, 1279);
        if (names > 511) {
          through(1393, 1550);
          through(1581, 1738);
          through(1997, 2168);
          through(2373, 2543);
          through(2569, 2730);
          through(2784, 3011);
          through(3251, 3464);
          verifySort(cpu, value, words, started);
          through(3533, 3788);
          through(3851, 4223);
          if (names === 2047) {
            through(4507, 4859);
            through(4768, 5106);
            through(5768, 6087);
            through(6484, 7046);
            through(7051, 7558);
            through(7078, 7596);
            verifyRtJump(cpu, value, words, started, state, offset);
            through(7692, 8273);
            through(8087, 8573);
            through(8488, 8860);
            through(9023, 9418);
            through(9024, 9420);
            assert.equal(value('CA'), opt ? 205866 : 248762);
            const pending = [...dict]
              .filter(
                ([n]) =>
                  head(n) &&
                  [10000, 10001].includes(words(n)[0] >>> 16) &&
                  (words(n)[0] & 15) === 15,
              )
              .map(([n]) => [n, words(n)[1] >>> 16]);
            assert.deepEqual(pending, []);
            if (space === 409601 && !options) {
              const object = compileSelf(cpu, overlay, state, value, get, source, words, {
                installPerm,
                readObject,
                sectionOne,
                lputAdapterAddress,
              });
              if (outputPath) writeFileSync(outputPath, JSON.stringify(object) + '\n');
            }
            assert.equal(value('STMTS'), 9024);
            assert.equal(v.getInt32(2097152 + program.fields.PHYSICAL), 9420);
          }
        }
      }
    }
    if (probeSource || expected === 2047) {
      advance(65534);
      assert.ok(cpu.done);
      assert.equal(value('STMTSHELD'), 0);
      assert.equal(value('PPCURR'), 0);
      assert.equal(value('CABUF'), value('CA'));
      assert.equal(v.getUint32(sectionOne + value('CA') - 4), 0x45f00028);
    }
    assert.equal(built.stats.firstGap, 410);
    // The independent saved-handler tests start in the outer frame.
    cpu.regs.set(caller);
    assert.equal(cpu.memory[1753000], 1);
    assert.deepEqual(
      [0, 1, 2, 3].map((i) => v.getUint32(1753004 + i * 4)),
      [0, options & (1 << 23) ? 3 : 1, 9, 18],
    );
    assert.equal(v.getUint32(warnings), 0x0000ffff);
    assert.equal(v.getBigUint64(32768 + 240), 0x487fffffff000000n);
    assert.equal(v.getInt32(32768 + 156), 26999);
    assert.equal(v.getInt32(32768 + 176), 3 << 30);
    assert.equal(cpu.memory[v.getUint32(32768 + 2864)], 0);
    assert.equal(v.getUint32(32768 + 320), space === null ? 0 : 45056 + 24);
    assert.equal(v.getUint32(32768 + 324), space === null ? 0 : 45056 + space);
    for (const [offset, bit] of [
      [217, 2],
      [220, 4],
      [228, 16],
      [209, 32],
      [221, 64],
      [215, 8192],
      [223, 65536],
    ])
      assert.equal(cpu.memory[32768 + offset], options & bit ? 0 : 1, 'flag ' + offset);
    assert.equal(cpu.memory[32768 + 229], (options >> 15) & 1);
    assert.equal(cpu.memory[32768 + 216], (options >> 18) & 1);
    // Exercise each saved eight-byte jump without executing the still
    // incomplete fault reporting routines themselves.
    const handlers = new Map([
      [1, 742],
      [2, 742],
      [9, 741],
      [18, 743],
    ]);
    for (let n = 1; n <= 32; n++) {
      const save = v.getUint32(top + 4 * (n - 1));
      if (!handlers.has(n)) {
        assert.equal(save, 0);
        continue;
      }
      assert.equal(v.getUint32(save), 32768);
      assert.equal(v.getUint32(save + 8), cpu.regs[11]);
      assert.equal(v.getUint32(save + 16), cpu.regs[13]);
      cpu.pc = v.getUint32(save + 12) & 0xffffff;
      cpu.step();
      cpu.step();
      assert.equal(cpu.pc, 1800000 + built.starts.get(handlers.get(n)));
    }
    if (space === null) {
      assert.equal(free, 60000 - (32768 + 2800) - 6000);
      assert.equal(v.getInt32(32856), 255);
      assert.equal(freeBefore, 10816);
      assert.equal(v.getInt16(32844), 350);
      continue;
    }
    assert.equal(total, space);
    assert.equal(v.getInt32(32768 + 88), expected);
    assert.equal(v.getInt16(32768 + 80), expected * 7);
    assert.equal(freeBefore, Math.min(expected * 28, 32760) & -16);
    assert.equal(v.getInt16(32768 + 76), expected + 100);
  }
  console.log(
    'Verified 54 special names and 13 runtime array cases per image. Five small tables filled at line 196. Seven runs compiled through line 1279. Five reached line 4223. Three completed all 9024 records through line 9420. Alternate input reached %ENDOFPROGRAM.',
  );
  const next = bootstrapProgram(overlay, memory, end, false, built.bodies.BINSERT);
  assert.deepEqual(next.stats, built.stats);
  assert.deepEqual(next.bytes, built.bytes);
  assert.deepEqual(next.bodies, built.bodies);
  console.log('Regenerated BINSERT reproduced', next.bytes.length, 'bytes including traps');
}

export function executeSmall(program, overlay, source, insert) {
  const { memory } = executeParser(program, Buffer.from(source, 'latin1'), 6 * 1024 * 1024);
  const end = new DataView(memory.buffer).getInt32(program.fields.OUTPTR);
  const { bytes, stats } = bootstrapProgram(overlay, memory, end, true, insert);
  const cpu = new Machine({ bytes: [], codeEnd: 4096 + bytes.length }, 290000);
  cpu.memory.set(memory.subarray(1900000, 2010000), 180000);
  cpu.pc = cpu.regs[10] = 4096;
  cpu.regs[8] = 8192;
  cpu.regs[9] = 16384;
  cpu.regs[13] = 32768 - 3072;
  cpu.memory.set(memory.subarray(1760000, 1763072), cpu.regs[13]);
  cpu.regs[11] = 36864;
  installPerm(cpu, overlay, 49152, 49152);
  cpu.memory.set(bytes, 4096);
  while (!cpu.done && cpu.steps < 100000) {
    assert.ok(
      (cpu.pc >= 4096 && cpu.pc < 4096 + bytes.length) ||
        (cpu.pc >= 16 && cpu.pc < 3300) ||
        (cpu.pc >= 49152 + 2048 && cpu.pc < 49152 + 3000) ||
        cpu.pc === 49152 + 52 ||
        (cpu.pc >= 49152 + 512 && cpu.pc < 49152 + 1024),
    );
    cpu.step();
  }
  assert.ok(cpu.done);
  return {
    stats,
    listing: readListing(cpu),
    object: readObject(cpu, 49152),
    data: new DataView(cpu.memory.buffer, 16384),
    comreg: new DataView(cpu.memory.buffer, 32768, 1024),
    steps: cpu.steps,
  };
}

// Exercise archive linkage independently of the flat example ABI. The
// forward call and nested call both use the emitted R12 vector slots.
export function checkCalls(program, overlay, insert) {
  const source = readFileSync(new URL('examples/calls.imp', import.meta.url), 'latin1');
  const small = executeSmall(program, overlay, source, insert);
  assert.equal(small.data.getInt32(64), 42);
  assert.equal(small.data.getInt32(68), 42);
  assert.equal(small.comreg.getInt32(24 * 4), 42);
  assert.equal(small.comreg.getInt32(47 * 4), 16);
  const sample = `%BEGIN
%INTEGER A,B
%ROUTINESPEC DOUBLE(%INTEGER N)
A=5
B=11
DOUBLE(B)
B=A+1
A=0
%ROUTINE DOUBLE(%INTEGER N)
ADD(N,N)
ADD(2,N)
%END
%ROUTINE ADD(%INTEGER X,Y)
A=A+X+Y
%END
%ENDOFPROGRAM
`;
  const { memory } = executeParser(program, Buffer.from(sample), 6 * 1024 * 1024);
  const v = new DataView(memory.buffer);
  const built = bootstrapProgram(
    { ...overlay, bodyNames: {} },
    memory,
    v.getInt32(program.fields.OUTPTR),
    false,
    insert,
  );
  assert.equal(built.stats.gaps, 0);
  assert.equal(built.stats.counts[23], 3);
  assert.equal(built.stats.counts[24], 2);
  const cpu = new Machine({ bytes: [], codeEnd: 1800000 + built.starts.get(8) }, memory.length);
  cpu.memory = memory;
  cpu.pc = cpu.regs[10] = 1800000;
  cpu.regs[12] = 1750000;
  cpu.regs[9] = 800000;
  cpu.regs[8] = 820000;
  memory.fill(0, 800000, 850000);
  while (!cpu.done && cpu.steps < 300) cpu.step();
  assert.ok(cpu.done);
  assert.equal(v.getInt32(800064), 40);
  assert.equal(v.getInt32(800068), 41);
  assert.equal(cpu.regs[8], 820000);
  assert.equal(cpu.regs[10], 1800000);
  console.log('Forward and nested procedure calls returned 40 and 41');
}
