import { reader } from './imp-reader.mjs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
const { source, lines, ops, cpu, view, sym, put, get, file, ptr, raw, cc, end } = reader(
  process.argv[2],
);
view.setUint32(file, source.length + 32);
view.setUint32(file + 4, 32);
cpu.memory.set(Buffer.from(source, 'latin1'), ptr);
put('FILEPTR', ptr);
let cursor = ptr;
const through = lines.findIndex((l) => l.trim() === '%ENDOFPROGRAM') + 1;
const hash = createHash('sha256');
let long = 0;
for (let index = 0; index < through; index++) {
  const line = lines[index] + '\n';
  put('LL', file + view.getUint32(file) - cursor - 1);
  put('LENGTH', 0);
  cpu.memory[sym('NP')] = 0;
  cpu.regs[5] = 4096;
  cpu.regs[6] = 0;
  cpu.pc = 0;
  const before = cpu.steps;
  while (cpu.pc !== sym('RETURN')) {
    if (cpu.pc === sym('REFILL') || cpu.steps - before > 5000)
      throw Error('Reader stopped at line ' + (index + 1) + ' PC ' + cpu.pc);
    cpu.step();
  }
  cursor += line.length;
  assert.equal(get('FILEPTR'), cursor);
  assert.equal(get('LL'), line.length);
  const copy = cpu.memory.slice(raw + 1, raw + 1 + line.length);
  if (line.length > 72) {
    copy[72] = get('L73');
    long++;
  }
  assert.equal(Buffer.from(copy).toString('latin1'), line);
  const length = get('LENGTH');
  assert.ok(length >= 1 && length <= 73);
  const record = cpu.memory.slice(cc + 1, cc + 1 + length);
  assert.equal(record.at(-1), 10);
  if (index === 1 || index === through - 1)
    assert.deepEqual(
      [...record],
      [...line.trim().slice(1)].map((c) => c.charCodeAt(0) | 128).concat(10),
    );
  hash.update(record);
}
assert.equal(through, 9420);
assert.equal(cursor - ptr, 395127);
const inlineNames = new Set([...source.matchAll(/\*([A-Z]+)_/g)].map((m) => m[1]));
const unsupported = [...inlineNames].filter((n) => !ops.has(n)).sort();
console.log('Inline mnemonic candidates absent from the assembler subset', unsupported.join(' '));
console.log({
  through,
  bytes: cursor - ptr,
  tail: source.length - (cursor - ptr),
  long,
  steps: cpu.steps,
  readerInstructions: end,
  recordHash: hash.digest('hex'),
});
