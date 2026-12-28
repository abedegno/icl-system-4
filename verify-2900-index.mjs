// Verify two online indexes in the specific Edinburgh boot capture.
// Director Note 12 pp. 66–67, PROBEINDEX34 TRACECHAIN and PRINTCHAIN.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

if (!process.argv[2]) throw Error('Usage: node verify-2900-index.mjs boottape.bin');
const tape = readFileSync(process.argv[2]);
assert.equal(createHash('sha256').update(tape).digest('hex'),
  'b158c9d82588958438ed9bd112bec6978b1281878991944a42b76bc359f51ce1');
assert.equal(tape.includes(Buffer.from('ERCC28')), false);
for (const [base, owner, expected] of [
  [0x150000, 'ERCC08', [['TAPE64Y', 18, '1507e9']]],
  [0x15d000, 'ERCC07', [['TAPE64S', 59, '15d961'], ['TAPE64Y', 60, '15d96a']]]
]) {
  const page = tape.subarray(base, base + 4096);
  const word = offset => page.readUInt32BE(offset);
  assert.equal(page[0], 6);
  assert.equal(page.toString('latin1', 1, 7), owner);
  const links = word(0x14), cells = word(0x18);
  const first = word(0x24), end = word(0x28);
  assert.ok(links + 256 <= cells && cells + 1024 <= first && first <= end && end <= word(0x2c));
  assert.equal(word(0x30), page.length);
  const seen = new Set();
  let surname = '';
  for (let n = page[0x0f]; n !== 255; n = page[links + n]) {
    assert.ok(!seen.has(n), 'Repeated surname cell');
    seen.add(n);
    surname += page.toString('latin1', cells + n * 4, cells + n * 4 + 4);
  }
  assert.equal(surname, 'P.D.STEPHENS');
  const matches = [];
  let pos = first;
  while (pos < end) {
    const length = page[pos++];
    assert.ok(length > 0 && length <= 11 && pos + length < end);
    const file = page.toString('latin1', pos, pos + length);
    if (file.startsWith('TAPE64')) {
      matches.push([file, page[pos + length], (base + pos).toString(16)]);
    }
    pos += length + 1;
  }
  assert.equal(pos, end);
  assert.deepEqual(matches, expected);
  console.log({owner, surname, cells:[...seen], matches});
}
