import assert from 'node:assert/strict';
import { encode } from './imp-subset.mjs';

// Bridge the original parser harness (absolute data, R10 link) to the
// emitted section (R9 outer frame, R13 static data, R10 code base).
// All copying and linkage takes place on the emulated machine.
export function installPname(report, m, sym) {
  const section = report.sections.find((s) => s.name === 'PNAME');
  assert.ok(section.parts.every((p) => p.kind !== 'gap'));
  const body = Buffer.concat(section.parts.map((p) => Buffer.from(p.hex, 'hex')));
  const globals = report.scopes.find((s) => s.line === 2).variables;
  const item = (n) => globals.find((x) => x.name === n);
  const frame = 400000,
    entry = frame + 512,
    bridge = 128;
  const start = sym('PNAME'),
    saved = start + 32,
    bases = saved + 32;
  assert.ok(bases + 20 < sym('PNDFULL'));
  const v = new DataView(m.buffer);
  // Keep R11 pointing at the recursive parser stack.
  const setup = [[0x90, 8, 15, 0, saved]];
  for (const [i, reg] of [8, 9, 10, 12, 13].entries()) {
    v.setInt32(bases + 4 * i, [frame, frame + 4096, entry, frame + 96, frame + 8192][i]);
    setup.push([0x58, reg, 0, 0, bases + 4 * i]);
  }
  setup.push([0x47, 15, 0, 8, bridge]);
  m.set(setup.flatMap(encode), start);
  m.set(encode([0x47, 15, 0, 0, sym('LIMIT')]), frame + 96 + report.vectors.FAULT);
  m.set(body, entry);
  const ops = [];
  function copy(n, out = false) {
    const { B, D } = item(n);
    const len = n === 'DSIZE' ? 2 : n === 'HIT' ? 1 : 4;
    ops.push(out ? [0xd2, len, 0, sym(n), B, D] : [0xd2, len, B, D, 0, sym(n)]);
  }
  for (const n of ['Q', 'R', 'NEXT', 'NNAMES', 'TRTABS', 'WORD', 'LETT', 'DSIZE', 'HH1', 'HH2'])
    copy(n);
  const offset = () => bridge + ops.flatMap(encode).length;
  ops.push([0x41, 15, 0, 8, offset() + 10], [0x90, 8, 15, 8, 32], [7, 15, 10]);
  for (const n of ['HIT', 'NUM', 'NEXT', 'Q']) copy(n, true);
  const a = item('A');
  ops.push(
    [0x95, 0, 0, 0, sym('HIT')],
    [0x47, 8, 0, 8, offset() + 22],
    [0x58, 1, 0, 0, sym('R')],
    [0x1a, 1, 1],
    [0x48, 2, 1, a.B, a.D + 16 - a.lower * a.width],
    [0x40, 2, 1, 0, sym('A') + 30],
    [0x98, 8, 15, 0, saved],
    [7, 15, 10],
  );
  assert.ok(offset() < 512);
  m.set(ops.flatMap(encode), frame + bridge);
  return { entry, size: body.length };
}
