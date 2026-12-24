import assert from 'node:assert/strict';
import { Machine } from './docs/machine.js';
import { vectors } from './imp-control.mjs';

// Run the actual branch in each section, setting its condition code to
// select the taken path. Only the destination fragment is under test.
export function checkControl(model, names, trtabs) {
  const code = 4096,
    vector = 12288,
    input = 50000;
  function load(cpu, section, at) {
    for (const part of section.parts) cpu.memory.set(part.bytes, at + part.pc);
  }
  function setup(scope) {
    const cpu = new Machine({ bytes: [], codeEnd: 65534 }, 65536);
    const v = new DataView(cpu.memory.buffer),
      regs = cpu.regs;
    load(cpu, scope.section, code);
    for (const i of [7, 8, 9, 11, 13]) regs[i] = i * 3072;
    regs[10] = code;
    regs[12] = vector;
    regs[6] = input;
    const slot = (n) => model.variable(scope, names.indexOf(n));
    function address(n, index) {
      const x = slot(n);
      return regs[x.B] + x.D + (index === undefined ? 0 : 16 + x.width * (index - x.lower));
    }
    function until(pc) {
      const start = cpu.steps;
      while (cpu.pc !== pc) {
        assert.ok(
          cpu.steps - start < 500 && !cpu.done,
          scope.name + ' at ' + cpu.pc + ' expected ' + pc,
        );
        cpu.step();
      }
    }
    return { cpu, v, regs, address, until };
  }
  const visited = [];
  for (const ref of model.refs) {
    if (ref.B !== 10 || ['inline', 'expression', 'return'].includes(ref.landsOn)) continue;
    const section = model.sections.find((s) => s.line === ref.section);
    const part = section.parts.find((p) => p.pc === ref.D);
    const scope = part.scope;
    const end = code + part.pc + part.size;
    for (const mode of [0, 1]) {
      const { cpu, v, regs, address, until } = setup(scope);
      cpu.pc = code + ref.pc;
      assert.equal(cpu.memory[cpu.pc], 0x47);
      cpu.cc = [0, 1, 2, 3].find((i) => cpu.memory[cpu.pc + 1] & (128 >> i));
      cpu.step();
      assert.equal(cpu.pc, code + part.pc);
      const label = (n) => code + scope.labels.get(n).D;
      switch (part.kind) {
        case 'call': {
          const name = part.control.call;
          if (name === 'FAULT') {
            const [n, variable] = {
              2836: [65, 'ENAME'],
              7068: [16, 'FNAME'],
              8566: [103],
              9223: [103],
            }[ref.target];
            if (variable) v.setInt32(address(variable), 123 + mode);
            until(vector + vectors.FAULT);
            assert.equal(regs[1], n);
            assert.equal(regs[2], variable ? 123 + mode : 0);
          } else {
            assert.equal(name, 'GETLINE');
            until(vector + vectors.GETLINE);
          }
          assert.equal(regs[15] & 0xffffff, end);
          break;
        }
        case 'result':
          v.setInt32(regs[7] + 16 + 11 * 4, 65534);
          until(65534);
          assert.equal(regs[1], -1);
          break;
        case 'cycle': {
          const count = mode ? 15 : 2;
          v.setInt32(address('STMTSHELD'), count);
          v.setInt32(address('J'), 10);
          for (let j = 1; j <= count; j++) v.setInt16(address('STPTRS', j), j * j + 100);
          const last = section.parts.find((t) => t.record[0] === 8615 && t.kind === 'array');
          until(code + last.pc + last.size);
          for (let j = 1; j < count; j++)
            assert.equal(v.getInt16(address('STPTRS', j)), (j + 1) ** 2 + 90);
          assert.equal(v.getInt16(address('STPTRS', count)), 1);
          assert.equal(v.getInt32(address('I')), count);
          break;
        }
        case 'condition':
          v.setInt32(address('FILEADDR'), mode);
          if (mode) until(end);
          else {
            until(vector + vectors.GETLINE);
            cpu.memory.set([7, 255], cpu.pc);
            cpu.step();
            until(code + part.control.finish.pc);
          }
          break;
        case 'branch':
          cpu.memory[input] = mode ? 65 : 64;
          cpu.memory[address('IMPS')] = mode;
          until(mode ? end : label(3));
          if (mode && ref.target === 9343) {
            cpu.step();
            assert.equal(cpu.pc, label(2));
          }
          break;
        case 'move':
          until(vector + vectors.CONSTLIST);
          assert.equal(v.getInt32(address('Q')), input);
          v.setInt32(address('Q'), input + 6);
          cpu.memory.set([7, 255], cpu.pc);
          cpu.step();
          until(label(1));
          assert.equal(regs[6], input + 6);
          break;
        case 'array':
          if (ref.target >= 9359 && ref.target <= 9361) {
            const index = mode ? 800 : -7;
            v.setInt32(address('R'), index);
            until(label(1));
            assert.equal(v.getInt16(address('A', index)), ref.target - 9358);
            assert.equal(regs[6], input + 1);
          } else {
            cpu.memory[input] = mode ? 255 : 0;
            v.setInt32(address('I'), -1);
            until(end);
            assert.equal(v.getInt32(address('I')), mode ? 255 : 0);
          }
          break;
        default:
          assert.fail(part.kind);
      }
    }
    visited.push(ref.line);
  }
  assert.deepEqual(
    visited,
    [
      2828, 5865, 7050, 8569, 8609, 8688, 8749, 8812, 9162, 9165, 9169, 9170, 9181, 9182, 9184,
      9185, 9186, 9226, 9353, 9354, 9355,
    ],
  );
  // Run the actual PNAME body from the two COMPARE call sites. The vector
  // saves the caller's register window and switches section base to PNAME.
  const caller = model.scopes.find((s) => s.name === 'COMPARE');
  const callee = model.scopes.find((s) => s.name === 'PNAME');
  assert.ok(callee.section.parts.every((p) => p.kind !== 'gap'));
  const { cpu, v, regs, address, until } = setup(caller);
  load(cpu, callee.section, 16384);
  cpu.memory.set([0x47, 0xf0, 0xc0, 64], vector + vectors.PNAME);
  cpu.memory.set([0x90, 0x8f, 0x80, 32, 0x58, 0xa0, 0xc0, 80, 0x07, 0xfa], vector + 64);
  v.setInt32(vector + 80, 16384);
  cpu.memory.set(trtabs, 44000);
  for (const [name, value] of Object.entries({
    TRTABS: 44000,
    HH1: 0x47002f,
    HH2: 0x610035,
    NNAMES: 2047,
    LETT: 52000,
    WORD: 56000,
    NEXT: 1,
  })) {
    v.setInt32(address(name), value);
  }
  v.setInt16(address('DSIZE'), 3000);
  const ids = [];
  for (const [index, text] of ['ALPHA', 'BETA', 'ALPHA'].entries()) {
    const line = index ? 9294 : 9290;
    const parts = caller.section.parts.filter((p) => p.record[0] === line);
    cpu.memory.set(Buffer.from(text + ','), input);
    v.setInt32(address('R'), index + 1);
    regs[6] = input;
    cpu.pc = code + parts[0].pc;
    until(code + parts[2].pc + parts[2].size);
    assert.equal(regs[10], code);
    assert.equal(regs[6], input + text.length);
    assert.equal(cpu.memory[address('HIT')], 1);
    const id = v.getInt16(address('A', index + 1));
    ids.push(id);
    const loc = 52000 + v.getInt16(56000 + 2 * id);
    assert.equal(
      Buffer.from(cpu.memory.slice(loc + 1, loc + 1 + cpu.memory[loc])).toString(),
      text,
    );
  }
  assert.equal(ids[0], ids[2]);
  assert.notEqual(ids[0], ids[1]);
  return { visited, runs: visited.length * 2, pname: ids };
}
