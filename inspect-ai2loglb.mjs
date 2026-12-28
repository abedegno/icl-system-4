// Inspect the archived AI2LOGLB copy. Offsets refer to the complete 8192-byte file.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

const b = readFileSync(process.argv[2]);
assert.equal(createHash('sha256').update(b).digest('hex'),
  '2f31706496437270a44b1083dc880ef287b4816dba1216ba864fd179163c53ac',
  'This decoder is specific to the March 1983 AI2LOGLB archive copy');
const word = p => b.readUInt32BE(p);
const name = p => b.toString('ascii', p + 1, p + 1 + b[p]);
const base = 4096;
const table = base + word(base + 24);
const groups = new Map();
for (let i = 0; i < word(base + 32); i++) {
  const p = base + 36 + i * 20;
  if (!b[p+1]) continue;
  const file = name(table + word(p+12));
  assert.match(file, /^(ECMI05|CONLIB)\./);
  if (!groups.has(file)) groups.set(file, []);
  groups.get(file).push(name(p+1));
}
for (const [file, symbols] of groups)
  console.log(file, symbols.length, symbols.sort().join(' '));
