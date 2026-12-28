// Reproduce the call-site inventory in IMPI-PROCESS.md against the local
// archive. Count source occurrences, including alternative branches.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const read = path => readFileSync(new URL(path, import.meta.url));
const archive = read('archive/impis.txt');
const members = read('impi-members.tsv').toString().trimEnd().split('\n').slice(2);
const rows = [];
function scan(member, text, firstLine) {
  text.split('\n').forEach((line, i) => {
    // In these members all calls begin and finish on the same physical line.
    const code = line.split(';!')[0].trim().toUpperCase();
    if (code.startsWith('!') || /%.*ROUTINE/.test(code)) return;
    const calls = code.matchAll(/\b(FDP|IIGEN|LOAD EXTERNAL|AGENCY|RUN)\s*\(([^,)]*)/g);
    for (const [, name, arg] of calls)
      rows.push([member, firstLine + i, name, arg.trim()]);
  });
}
for (const row of members) {
  const [path, at, length, hash] = row.split('\t');
  const bytes = archive.subarray(+at, +at + +length);
  assert.equal(createHash('sha256').update(bytes).digest('hex'), hash);
  scan(path.split('/').pop().split('.')[0], bytes.toString('latin1'),
    archive.subarray(0, +at).toString('latin1').split('\n').length);
}
for (const version of ['sints8e', 'sints85'])
  scan(version, read('archive/' + version + '.txt').toString('latin1'), 1);
console.log('member\tline\tcall\tfirst argument');
for (const row of rows) console.log(row.join('\t'));
const sites = name => rows.filter(row => row[2] === name).map(row => row[1]);
assert.deepEqual(sites('FDP'), [
  818,840,853,876,903,905,907,910,2473,2577,3070,3538,7640,8905,
  10609,10613,10618,10619,10625,10629,10655,11911,12089,12096,
  12098,12101,12115,12163,12185,12198,12986,
]);
assert.deepEqual(sites('LOAD EXTERNAL'), [1421,1914,2377,6450,994,1417,1865,5779]);
assert.deepEqual(sites('IIGEN'), [2032,8369,991,579]);
