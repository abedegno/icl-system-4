import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { Machine } from './docs/machine.js';
import { compileSubset, encode } from './imp-subset.mjs';

// PRX includes the optional combining pass. Its diagnostic PRINTTEXT
// is specialised away for DCOMP=0. Link MOVEBACKPC inside the PRX section.
const paths = {
  PLANT: [781, 784],
  PCONST: [788, 792],
  PRR: [795, 799],
  PRX: [809, 830],
  PSI: [833, 838],
  PSS: [841, 848],
};
const flush = 4000,
  exit = 4004,
  frame = 8192,
  outer = 16384,
  buffer = 24576;
function request(op) {
  const [code, a, b, c, d, e] = op;
  if (op.length === 3) return ['PRR', [code, a, b]];
  if (op.length === 6) return ['PSS', [code, a, b, c, d, e]];
  if (code >= 0x90 && code !== 0x90 && code !== 0x98) return ['PSI', [code, a * 16 + b, c, d]];
  return ['PRX', op];
}
export function generations(source, model, names, seed, parserOps) {
  const lines = source.split('\n');
  const scopes = Object.fromEntries(
    Object.keys(paths).map((n) => [n, model.scopes.find((s) => s.name === n)]),
  );
  function slot(scope, name) {
    const item = model.variable(scope, names.indexOf(name));
    if (name === 'CODE') return { ...item, size: 1, indirect: true };
    return item;
  }
  const layout = (n) => outer + slot(scopes.PRR, n).D;
  const cursor = layout('PPCURR'),
    ca = layout('CA');
  // A native line is a complete sequence of RR and RX/RS instructions.
  // Re-issue it through the emitter being tested so fixups count its real size.
  const native = new Map();
  function splice(n, emit) {
    for (const bytes of native.get(Number(n.slice(6)))) {
      for (let i = 0; i < bytes.length; ) {
        const code = bytes[i++],
          fields = bytes[i++];
        const args = [code, fields >> 4, fields & 15];
        if (code >= 64) {
          const address = bytes[i++];
          args.push(address >> 4, (address & 15) * 256 + bytes[i++]);
        }
        emit(...args);
      }
    }
  }
  const rows = (start, end) =>
    lines
      .slice(start - 1, end)
      .map((text, i) => (native.has(start + i) ? 'NATIVE' + (start + i) : text));
  function plan(name) {
    const [first, last] = paths[name],
      scope = scopes[name];
    const body = rows(first, last);
    if (name === 'PRX') body[815 - first] = '';
    let link = false;
    const { requests, pc } = compileSubset(body, {
      slot: (n) => slot(scope, n),
      call(n, emit, arity) {
        if (n.startsWith('NATIVE')) return splice(n, emit);
        if (n === 'MOVEBACKPC') {
          link = true;
          emit(0x45, 6, 0, 10, 0);
          return;
        }
        if (n === 'PRX') {
          // Tail call immediately followed by %RETURN. Arguments have all been
          // evaluated into registers before overwriting the current parameters.
          assert.equal(arity, 5);
          for (const [i, key] of ['OPCODE', 'R1', 'R2', 'B', 'D'].entries()) {
            const { B, D } = slot(scope, key);
            emit(0x50, i + 1, 0, B, D);
          }
          emit(0x47, 15, 0, 10, 0);
          return;
        }
        assert.equal(n, 'CODEOUT');
        assert.equal(arity, 0);
        emit(0x45, 6, 0, 0, flush);
      },
    });
    requests.push([7, 15, 7]);
    if (link) {
      const helper = compileSubset(rows(802, 804), {
        call: splice,
        origin: pc + 2,
        slot: (n) => slot(scope, n),
      });
      const bal = requests.find((op) => op[0] === 0x45 && op[3] === 10);
      bal[4] = pc + 2;
      requests.push(...helper.requests, [7, 15, 6]);
    }
    return requests;
  }
  let executions = 0,
    steps = 0,
    flushes = 0;
  function runner(bodies, stream = false) {
    const cpu = new Machine({ bytes: new Uint8Array(), codeEnd: exit }, 65536),
      v = new DataView(cpu.memory.buffer);
    const entry = {};
    let address = 4096;
    for (const [name, body] of Object.entries(bodies)) {
      entry[name] = address;
      cpu.memory.set(body, address);
      address += body.length;
    }
    assert.ok(address < frame);
    cpu.regs[13] = 32768;
    cpu.memory[layout('CHECKSP')] = 1;
    cpu.regs[9] = outer;
    cpu.regs[8] = frame;
    cpu.regs[7] = exit;
    v.setInt32(layout('CODE'), buffer);
    let emitted = 0;
    cpu.memory.fill(0xa5, buffer, buffer + 270);
    v.setInt32(ca, 2048);
    return (name, args, start = 0, combine = false) => {
      const params = [...scopes[name].vars.values()].filter((x) => x.B === 8);
      assert.equal(params.length, args.length);
      args.forEach((x, i) => v.setInt32(frame + params[i].D, x));
      cpu.memory[layout('CHECKSP')] = combine ? 0 : 1;
      if (stream) {
        start = v.getInt32(cursor);
        assert.equal(v.getInt32(ca), 2048 + emitted);
        if (!start) cpu.memory.fill(0xa5, buffer, buffer + 270);
      } else {
        if (!combine || start === 0) cpu.memory.fill(0xa5, buffer, buffer + 270);
        v.setInt32(cursor, start);
        v.setInt32(ca, 2048 + start);
      }
      cpu.pc = cpu.regs[10] = entry[name];
      const before = cpu.steps;
      let flushed = 0;
      while (!cpu.done) {
        if (cpu.pc === flush) {
          flushed = v.getInt32(cursor);
          assert.ok(flushed >= 256);
          v.setInt32(cursor, 0);
          cpu.pc = cpu.regs[6] & 0xffffff;
          continue;
        }
        assert.ok(
          cpu.steps - before < 500 &&
            cpu.pc >= entry[name] &&
            cpu.pc < entry[name] + bodies[name].length,
          name,
        );
        cpu.step();
      }
      steps += cpu.steps - before;
      executions++;
      const end = flushed || v.getInt32(cursor);
      if (stream) {
        emitted += end - start;
        assert.equal(v.getInt32(ca), 2048 + emitted);
        if (flushed) flushes++;
      } else assert.equal(v.getInt32(ca), 2048 + end);
      assert.equal(!!flushed, end >= 256);
      assert.equal(cpu.memory[buffer + end], 0xa5);
      if (start && !combine && !stream) assert.equal(cpu.memory[buffer + start - 1], 0xa5);
      return Buffer.from(cpu.memory.slice(buffer + (combine ? 0 : start), buffer + end));
    };
  }
  function build(emit) {
    const bodies = {};
    for (const name of Object.keys(paths)) {
      const ops = plan(name);
      bodies[name] = Buffer.concat(
        ops.map((op) => {
          const bytes = Buffer.from(emit(...request(op)));
          assert.deepEqual([...bytes], encode(op), name + ' ' + op);
          return bytes;
        }),
      );
    }
    return bodies;
  }
  const first = build(seed),
    second = build(runner(first, true)),
    third = build(runner(second, true));
  assert.deepEqual(second, first);
  assert.deepEqual(third, second);
  const run = runner(third);
  const tests = [
    ['PLANT', [0x1234], '1234'],
    ['PCONST', [0x89abcdef], '89abcdef'],
    ['PRR', [0x1a, 14, 15], '1aef'],
    ['PRX', [0x58, 3, 2, 9, 4095], '58329fff'],
    ['PSI', [0x92, 255, 8, 512], '92ff8200'],
    ['PSS', [0xd2, 256, 3, 4, 5, 6], 'd2ff30045006'],
    ['PSS', [0xd2, 0, 3, 4, 5, 6], 'd20030045006'],
  ];
  for (const [name, args, hex] of tests)
    for (const start of [0, 128, 254]) {
      const actual = run(name, args, start);
      assert.equal(actual.toString('hex'), hex);
      assert.deepEqual(actual, Buffer.from(seed(name, args)));
    }
  // Combine three adjacent loads or stores, then force a register gap.
  for (const opcode of [0x58, 0x50]) {
    const combine = runner(third);
    for (let i = 0; i < 3; i++) {
      const bytes = combine('PRX', [opcode, 2 + i, 0, 9, 64 + i * 4], i ? 4 : 0, true);
      assert.deepEqual([...bytes], [i ? opcode + 64 : opcode, 0x20 + (i ? 2 + i : 0), 0x90, 64]);
    }
    assert.equal(combine('PRX', [opcode, 6, 0, 9, 76], 4, true).length, 8);
  }
  // Use the third generation to emit the parser subset and independently
  // re-encode each instruction dispatched from the archived analysis records.
  const stream = runner(third, true);
  const parser = Buffer.concat(parserOps.map((op) => stream(...request(op))));
  assert.deepEqual([...parser], parserOps.flatMap(encode));
  const image = Buffer.concat(Object.values(third));
  const digest = createHash('sha256').update(image).digest('hex');
  console.log('Emitter generations', {
    bytes: image.length,
    digest,
    parserBytes: parser.length,
    executions,
    steps,
    flushes,
  });
  function rebuild(records) {
    let replacements = 0;
    for (const [first, last] of [...Object.values(paths), [802, 804]]) {
      for (let line = first; line <= last; line++) {
        const group = records.filter((r) => r.record[0] === line);
        if (!group.length || !group.every((r) => r.dispatch.status === 'ASSIGNED')) continue;
        assert.equal(group.length, lines[line - 1].split(';').length);
        native.set(
          line,
          group.map((r) => r.dispatch.bytes),
        );
        replacements += group.length;
      }
    }
    assert.equal(replacements, 20);
    const fourth = build(stream);
    const next = runner(fourth, true);
    assert.deepEqual(build(next), fourth);
    assert.deepEqual(Buffer.concat(parserOps.map((op) => next(...request(op)))), parser);
    const images = Object.fromEntries(
      Object.entries(fourth).map(([n, b]) => [n, b.toString('hex')]),
    );
    return { replacements, lines: [...native.keys()], images };
  }
  return {
    rebuild,
    emitCode(ops) {
      const bytes = Buffer.concat(ops.map((op) => stream(...request(op))));
      assert.deepEqual(bytes, Buffer.from(ops.flatMap(encode)));
      return bytes;
    },
    run: stream,
    flushes,
    digest,
    parser: parser.toString('hex'),
    images: Object.fromEntries(Object.entries(third).map(([n, b]) => [n, b.toString('hex')])),
  };
}
