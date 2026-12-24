// Link the complete executable body of COMPARE. The storage layout is the
// same as FETCH AR's. Inline code comes from the CUCI section pass.
import assert from 'node:assert/strict';
import { compileSubset, encode } from './imp-subset.mjs';

export function linkCompare({
  report,
  lines,
  slot,
  sym,
  m,
  compiledBase,
  fetch,
  formats,
  emitCode,
}) {
  const original = report.sections.find((s) => s.name === 'COMPARE');
  const inline = original.parts.filter((p) => p.kind === 'inline');
  const refs = report.references.filter((r) => r.section === original.line);
  const vars = [2, original.line].flatMap(
    (line) => report.scopes.find((s) => s.line === line).variables,
  );
  const rows = [],
    patches = [];
  let index = 0;
  const entry = 320000;
  // Remove both earlier implementations before running the new one. The
  // surrounding FETCH AR and TEXTTEXT code is still called at its old offsets.
  m.fill(0x80, sym('COMPARE'), sym('PNAME'));
  m.fill(0x80, compiledBase + fetch.pc + 4, compiledBase + formats.pc);
  // Register 9 addresses all of COMPARE. TEXTTEXT temporarily borrows
  // that register for its continuation link. Its caller restores the base.
  const pointer = 2300;
  const v = new DataView(m.buffer);
  v.setInt32(pointer, entry);
  // Replace the bootstrap COMPARE entry with a transfer to the linked routine.
  m.set([0x58, 0x90, pointer >> 8, pointer & 255, 7, 0xf9], sym('COMPARE'));
  for (let n = 9064; n <= 9417; n++) {
    let row = lines[n - 1].trim();
    // A continued comment at the end of 9106 occupies the next card.
    if (!row || row.startsWith('!') || n === 9107) continue;
    row = row.replace(/;\s*!.*/, '').replace(/%COMMENT.*/, '');
    const label = /^(\w+):/.exec(row);
    if (label) {
      rows.push(label[0]);
      row = row.slice(label[0].length);
    }
    for (let part of row.split(';')) {
      part = part.trim();
      if (!part) continue;
      if (part.startsWith('*')) {
        const rec = inline[index];
        assert.equal(rec.line, n, part);
        const dest = /<(\w+)>/.exec(part)?.[1];
        patches.push({ rec, dest });
        part = 'INLINE' + index++;
      }
      rows.push(part === '%RETURN' ? 'EXITCOMPARE' : part);
    }
  }
  assert.equal(index, inline.length);
  const { requests, labels, pc } = compileSubset(rows, {
    slot,
    base: 9,
    call(name, emit) {
      if (name === 'EXITCOMPARE') return emit(7, 15, 13);
      if (name.startsWith('INLINE')) {
        const item = patches[Number(name.slice(6))];
        const b = Buffer.from(item.rec.hex, 'hex');
        const args = [b[0], b[1] >> 4, b[1] & 15];
        if (b.length === 6) args.splice(1, 2, b[1] + 1);
        for (let j = 2; j < b.length; j += 2) args.push(b[j] >> 4, b.readUInt16BE(j) & 4095);
        item.args = emit(...args);
        return;
      }
      assert.ok(['FAULT', 'PNAME', 'CONST', 'CONSTLIST', 'TEXTTEXT', 'TOAR8'].includes(name), name);
      emit(0x45, 10, 0, 0, sym(name));
      if (name === 'TEXTTEXT') emit(0x58, 9, 0, 0, pointer);
    },
  });
  assert.ok(pc <= 4096, 'COMPARE size ' + pc);
  let offset = 0,
    patched = 0;
  const byArgs = new Map(patches.map((x) => [x.args, x]));
  // Inline opcodes may repeat, so follow their emission order by identity.

  for (const op of requests) {
    const item = byArgs.get(op);
    if (item) {
      const { rec, dest } = item;
      for (const ref of refs.filter((x) => x.pc === rec.offset)) {
        let j = op.length === 6 ? 2 : 3;
        if (op[j] !== ref.B || op[j + 1] !== ref.D) j += 2;
        assert.equal(op[j], ref.B);
        assert.equal(op[j + 1], ref.D);
        if (ref.B === 10) {
          const d = dest ? labels.get(dest) : offset + ref.D - rec.offset;
          assert.ok(Number.isInteger(d) && d >= 0 && d < pc, String(dest));
          op[j] = 9;
          op[j + 1] = d;
        } else {
          const x = vars.find((x) => x.name === ref.target && x.B === ref.B);
          assert.ok(x, ref.target);
          // Inline references to A include the descriptor and lower bound
          // adjustment explicitly. High-level subscripts use the adjusted slot.
          op[j] = 0;
          op[j + 1] = (ref.target === 'A' ? sym('A') : slot(ref.target).D) + ref.D - x.D;
        }
        patched++;
      }
    }
    if (op.length > 3) {
      const displacements = op.length === 6 ? [op[3], op[5]] : [op[4]];
      for (const d of displacements) assert.ok(Number.isInteger(d) && d >= 0 && d < 4096);
    }
    offset += encode(op).length;
  }
  assert.equal(offset, pc);
  assert.equal(patched, refs.length);
  const bytes = emitCode(requests);
  assert.equal(bytes.length, pc);
  m.set(bytes, entry);
  // NEXTTEXT uses the old failure address when a continuation is needed.
  m.set(
    [0x58, 0x90, pointer >> 8, pointer & 255, ...encode([0x47, 15, 0, 9, labels.get('3')])],
    sym('N3'),
  );
  return {
    entry,
    size: pc,
    inline: index,
    patched,
    labels: Object.fromEntries([...labels].filter(([n]) => typeof n === 'string')),
    hex: bytes.toString('hex'),
  };
}
