// Run from a clean build. Each restart gets a new machine and only the saved volume.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildRecovery, newVolume, Recovery } from './docs/recovery.js';

const source = (name) => readFileSync(new URL('./docs/' + name + '.txt', import.meta.url), 'utf8');
const code = buildRecovery(source('mains'), source('directors'), source('prioritys'));
const names = ['Start', 'Queued', 'Delivered', 'Saved', 'Confirmed'];
console.log(
  'IMP 9/18 code bytes',
  code.main.sections[0].length,
  'MAIN,',
  code.director.sections[0].length,
  'Director',
);
function run(image, stop) {
  const machine = new Recovery(code, image);
  let step;
  do {
    step = machine.advance();
    const { disc } = machine;
    console.log(
      names[step].padEnd(10),
      'core',
      machine.word(12300),
      'disc',
      disc.getInt32(12288),
      'outstanding',
      disc.getInt32(8),
      'resent',
      machine.word(40),
      'duplicates',
      machine.word(44),
    );
  } while (step < stop);
  assert.equal(step, stop);
  return image.slice();
}
console.log('Uninterrupted run');
const reference = run(newVolume(), 4);
const disc = new DataView(reference.buffer);
assert.deepEqual([disc.getInt32(4096), disc.getInt32(4100)], [17, 42]);
assert.equal(disc.getInt32(8208), 2);
for (const stop of [1, 2, 3]) {
  console.log('\nCut power after', names[stop]);
  const saved = run(newVolume(), stop);
  console.log('Cold boot from saved disc');
  assert.deepEqual(run(saved, 4), reference);
}
console.log('\nAll recovered discs match the uninterrupted run byte for byte.');
