// Repeat after npm run build. No edits to the source or emitted instructions.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { compileArchive } from './docs/imp-self.js';

const archive = readFileSync('archive/impis.txt');
for (const [version, source, move] of [
  ['8d', archive.subarray(25371, 25371 + 301324), 'd2038041804c'],
  ['8e', readFileSync('archive/sints8e.txt'), 'd20a80418050'],
]) {
  let baseline;
  for (const options of [0x81007c, 0x810040, 0x810000, 0x80007c, 0x80005c, 0x800000, 0x01007c]) {
    const label = version + ' COMREG(27) ' + options.toString(16).padStart(6, '0');
    if (!(options & 0x800000)) {
      assert.throws(() => compileArchive(source, options), (error) => {
        const missing = error.log?.match(/^\*.*FAULT 16 .*$/gm) ?? [];
        console.log(label, missing.slice(0, 3));
        return ['IIGEN', 'I8INIT', 'COMREG'].every((name) =>
          missing.some((line) => line.trimEnd().endsWith(' ' + name)),
        );
      });
      continue;
    }
    if (!(options & 0x10000)) {
      assert.throws(() => compileArchive(source, options), (error) => {
        const faults = error.log?.match(/^\*.*FAULT .+$/gm) ?? [];
        console.log(label, faults);
        return faults.some((line) => line.includes('FAULT 30 (RETURN OUT OF CONTEXT)'));
      });
      continue;
    }
    const result = compileArchive(source, options);
    if (options === 0x81007c) baseline = result;
    if (options === 0x810040) {
      assert.deepEqual(result.sections, baseline.sections);
      assert.deepEqual(result.links, baseline.links);
      // Bytes beyond the counted names can contain old compiler workspace.
      const padding = [];
      result.linkRecords.forEach((value, i) => {
        if (value === baseline.linkRecords[i]) return;
        const base = i - i % 24;
        assert.ok(i > base + 12 + result.linkRecords[base + 12]);
        padding.push(i);
      });
      console.log(label, 'changed padding offsets', padding);
    }
    const code = Buffer.from(result.sections[0]);
    // SET FILE stores the concatenated string then tests FLAG.
    const sequence = Buffer.from(move + '95008040', 'hex');
    const at = code.indexOf(sequence);
    assert.ok(at >= 0 && at === code.lastIndexOf(sequence));
    console.log(label, result.count, 'statements', code.length, 'bytes', at, move);
  }
}
