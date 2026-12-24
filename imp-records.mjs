import { generateStream } from './imp-backend.mjs';
import { checkControl } from './imp-control-tests.mjs';
import { prepareControl, fixControl, vectors } from './imp-control.mjs';
import { checkAssignments } from './imp-assignment-tests.mjs';
import { dispatcher, verifyDispatch } from './imp-dispatch.mjs';
import { generations } from './imp-generations.mjs';
import { verifyBodies } from './imp-functions.mjs';
import { analyse } from './imp-semantics.mjs';
// Dispatch IMP 9/18 lines 3286–3366 using the section layout from analyse().
import assert from 'node:assert/strict';
import { bootstrap } from './docs/imp-bootstrap.js';
import { assemble } from './docs/usercode.js';
import { Machine } from './docs/machine.js';
import { imp } from './docs/imp-browser.js';

export function emitRecords(source, ops, records, names, parserOps, parse, trtabs) {
  const seed = records.map(({ record }) => ({ record }));
  let model = analyse(seed, names, { layoutOnly: true });
  const image = assemble(bootstrap(source, true), ops);
  assert.ok(image.bytes.length < 2048);
  const cpu = new Machine(image),
    view = new DataView(cpu.memory.buffer);
  function addr(name) {
    assert.ok(image.symbols.has(name), name);
    return image.symbols.get(name);
  }
  function invoke(name, fields = {}) {
    for (const [key, value] of Object.entries(fields)) view.setInt32(addr(key), value);
    cpu.pc = addr(name);
    cpu.regs[13] = cpu.regs[14] = cpu.regs[15] = 4094;
    const start = cpu.steps;
    while (cpu.pc !== 4094) {
      if (cpu.steps - start > 50000) throw Error(name);
      cpu.step();
    }
  }
  function reset() {
    for (const key of ['PPCURR', 'CA']) view.setInt32(addr(key), 0);
  }
  function bytes() {
    const n = view.getInt32(addr('PPCURR'));
    assert.equal(n, view.getInt32(addr('CA')));
    return cpu.memory.slice(addr('CODE'), addr('CODE') + n);
  }
  const operands = {
    PLANT: ['HALFWORD'],
    PCONST: ['WORD'],
    PRR: ['OPCODE', 'R1', 'R2'],
    PRX: ['OPCODE', 'R1', 'R2', 'B', 'D'],
    PSI: ['OPCODE', 'J', 'B', 'D'],
    PSS: ['OPCODE', 'N', 'B1', 'D1', 'B2', 'D2'],
  };
  const {
    run: generated,
    emitCode,
    rebuild,
    ...bootstrapResult
  } = generations(
    source,
    model,
    names,
    (name, args) => {
      reset();
      // PLANT and PCONST can be invoked directly via their R13 link.
      invoke(name, Object.fromEntries(operands[name].map((key, i) => [key, args[i]])));
      return bytes();
    },
    parserOps,
  );
  const counts = { PRR: 0, PRX: 0, PSI: 0, PSS: 0 };
  let symbolic = 0,
    prints = 0;
  function inline(r) {
    const a = r.record;
    reset();
    const [, , , kind, OPCODE, R1, R2] = a;
    // Retain the host path as an independent encoding oracle. Only the
    // machine-driven CUCI pass records relocations in the final layout.
    const native = repeat.run(a, r.scope, (p) => model.resolve(r, p));
    let p = 5,
      hasSymbol = false;
    function symbolicAddress() {
      hasSymbol = true;
      const { B, D, p: next } = model.resolve(r, p, false);
      p = next;
      return { B, D };
    }
    function dlb() {
      if (a[p++] === 1) return { D: a[p++], length: a[p++] || 1, B: a[p++] };
      return { ...symbolicAddress(), length: a[p++] || 1 };
    }
    function db(indexed = false) {
      if (a[p++] === 1) {
        const address = symbolicAddress();
        const X = indexed && a[p++] === 1 ? a[p++] : 0;
        return { ...address, X };
      }
      const D = a[p++],
        alt = a[p++];
      const X = indexed && alt === 1 ? a[p++] : 0;
      const B = alt <= (indexed ? 2 : 1) ? a[p++] : 0;
      return { B, D, X };
    }
    let name, fields, reference;
    const address = (b, d) => [(b << 4) | (d >> 8), d & 255];
    if (kind === 1 && OPCODE) {
      name = 'PRR';
      fields = { OPCODE, R1, R2 };
      reference = [OPCODE, R1 * 16 + R2];
      p += 2;
    } else if ([2, 3, 5].includes(kind)) {
      p += kind === 3 ? 2 : 1;
      const operand = db(kind === 2);
      const { B, D, X } = operand;
      const index = kind === 3 ? R2 : X;
      name = 'PRX';
      fields = { OPCODE, R1, R2: index, B, D };
      reference = [OPCODE, R1 * 16 + index, ...address(B, D)];
    } else if (kind === 4) {
      const operand = db();
      const { B, D } = operand;
      let J = 0;
      if (a[p++] === 1) {
        assert.equal(a[p++], 1);
        assert.equal(a[p++], 0);
        J = a[p++];
      }
      name = 'PSI';
      fields = { OPCODE, J, B, D };
      reference = [OPCODE, J, ...address(B, D)];
    } else if (kind === 6 || kind === 7) {
      const { B: B1, D: D1, length } = dlb();
      const operand = kind === 6 ? db() : dlb();
      const n = kind === 6 ? length - 1 : (length - 1) * 16 + operand.length - 1;
      const { B: B2, D: D2 } = operand;
      name = 'PSS';
      fields = { OPCODE, N: n + 1, B1, D1, B2, D2 };
      reference = [OPCODE, n, ...address(B1, D1), ...address(B2, D2)];
    } else throw Error('Unhandled inline record ' + a);
    assert.equal(p, a.length, a.join(','));
    invoke(name, fields);
    assert.deepEqual([...bytes()], reference, a.join(','));
    assert.deepEqual(
      [
        ...generated(
          name,
          operands[name].map((n) => fields[n]),
        ),
      ],
      reference,
    );

    counts[name]++;
    if (hasSymbol) symbolic++;
    assert.equal(native.status, 'EMITTED');
    assert.equal(native.p, a.length, a.join(','));
    assert.deepEqual([...native.bytes], reference, a.join(','));
    r.bytes = native.bytes;
  }

  const engine = dispatcher(source, model, names, bootstrapResult.images);
  const totals = {};
  for (const [i, r] of records.entries()) {
    r.dispatch = engine.run(r.record, seed[i].scope);
    const key = r.dispatch.status;
    totals[key] = (totals[key] ?? 0) + 1;
  }
  console.log('Native dispatch', engine.sections, totals);
  assert.equal(totals.ASSIGNED, 803);
  const hybrid = rebuild(records);
  const repeat = dispatcher(source, model, names, hybrid.images);
  for (const [i, r] of records.entries()) {
    assert.deepEqual(repeat.run(r.record, seed[i].scope), r.dispatch, 'recompile ' + r.record[0]);
  }
  const probes = verifyDispatch(repeat, parse, names);
  console.log('Hybrid emitter assignments', hybrid.replacements, 'execution probes', probes);
  prepareControl(records, seed, model, names);
  model = analyse(records, names, { native: true });
  const control = fixControl(records);
  console.log(control);
  const runs = checkAssignments(records, model);
  console.log('Assignment executions', runs);
  for (const r of records) {
    const a = r.record;
    reset();
    if (r.dispatch.status === 'ASSIGNED') continue;
    if (r.ops) {
      for (const [OPCODE, R1, R2, B, D] of r.ops) {
        if (OPCODE === 0x92) invoke('PSI', { OPCODE, J: R1, B, D });
        else if (B === undefined) invoke('PRR', { OPCODE, R1, R2 });
        else invoke('PRX', { OPCODE, R1, R2, B, D });
      }
      r.bytes = bytes();
      assert.equal(r.bytes.length, r.size);
      continue;
    }
    if (r.dispatch.status === 'PRINT') {
      // A(4) is the length halfword. Pass the actual record to TEXTOUT.
      invoke('INIT');
      a.forEach((value, i) => view.setInt16(addr('A') + 2 * i, value));
      invoke('PRINT', { P: r.dispatch.p });
      invoke('FINISH');
      const text = Buffer.from(cpu.memory.slice(addr('A') + 10, addr('A') + 10 + a[4])).toString(
        'latin1',
      );
      assert.equal(imp.execute(bytes()).output, text, 'text at ' + a[0]);
      prints++;
      continue;
    }
    if (r.dispatch.status !== 'INLINE' || a[r.dispatch.p] !== 3) continue;
    inline(r);
  }
  assert.equal(prints, 48);
  assert.equal(symbolic, 600);
  console.log({ counts, symbolic, prints, steps: cpu.steps });
  assert.deepEqual(counts, { PRR: 138, PRX: 683, PSI: 45, PSS: 157 });
  const references = [1, 2, 3].map((k) => model.refs.filter((x) => x.form === k).length);
  assert.deepEqual(references, [476, 175, 8]);
  const targets = {};
  for (const ref of model.refs) targets[ref.landsOn] = (targets[ref.landsOn] ?? 0) + 1;
  assert.deepEqual(targets, {
    storage: 476,
    inline: 140,
    return: 5,
    expression: 17,
    call: 5,
    result: 1,
    cycle: 1,
    condition: 2,
    branch: 3,
    move: 1,
    array: 8,
  });
  const verification = checkControl(model, names, trtabs);
  console.log(verification);
  console.log({ references, targets });
  const binaries = verifyBodies(model, names);
  // A separate assembler pass over FIND checks label placement, RR/RX/RS
  // encodings and index/base order independently of the record decoder.
  const find = model.scopes.find((s) => s.name === 'FIND');
  const aslist = model.variable(find, names.indexOf('ASLIST'));
  const listing = ` LM 0,1,64(8)
 L 2,${aslist.D}(0,9)
 LTR 15,1
 BC 8,FAIL(0,10)
AGAIN C 0,4(1,2)
 BC 8,FOUND(0,10)
 LH 1,14(1,2)
 LTR 15,1
 BC 7,AGAIN(0,10)
FAIL L 1,0(15,2)
FOUND LM 8,15,32(8)
 BCR 15,15`;
  assert.equal(Buffer.from(assemble(listing, ops).bytes).toString('hex'), binaries.FIND);
  return {
    bootstrapResult,
    compileStream(memory, start, end, nameBases) {
      const { runtime } = dispatcher(source, model, names, hybrid.images);
      const result = generateStream({
        nameBases,
        memory,
        start,
        end,
        source,
        ops,
        model,
        records,
        runtime,
        emitCode,
      });
      assert.equal(checkAssignments(records, model), runs);
      assert.deepEqual(verifyBodies(model, names), binaries);
      return {
        ...result,
        aslist: aslist.D,
        verified: {
          BINSERT: repeat.images.BINSERT,
          ...Object.fromEntries(Object.keys(result.routines).map((n) => [n, binaries[n]])),
        },
      };
    },
    emitCode,
    control,
    vectors,
    verification,
    dispatch: { totals, probes, runs, hybrid, images: repeat.images, sections: engine.sections },
    format:
      'IMP 9/18 experimental sections, offsets in bytes. Gap entries are traps. See dispatch for isolated assignment and bootstrap tests.',
    binaries,
    references: model.refs,
    scopes: model.scopes.map((s) => ({
      name: s.name,
      line: s.line,
      parent: s.parent?.line,
      variables: [...s.vars.values()],
    })),
    sections: model.sections
      .filter((s) => s.parts.some((p) => p.kind === 'inline' || p.kind === 'expression'))
      .map((s) => ({
        name: s.name,
        line: s.line,
        size: s.size,
        parts: s.parts.map((r) => ({
          line: r.record[0],
          offset: r.pc,
          kind: r.kind,
          call: r.control?.call,
          native: r.dispatch.status === 'ASSIGNED' || undefined,
          hex: Buffer.from(r.bytes).toString('hex'),
        })),
      })),
  };
}
