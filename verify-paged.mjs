import { TimeShare } from './docs/timeshare.js';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
const system = new TimeShare(5000, 48, process.argv.includes('--async') ? 64 : 0);
const compiler = await system.rebuild(readFileSync(new URL('./docs/imp918s.txt', import.meta.url)));
const hello = system.submit('hello', "%begin\n%printtext 'Hello!'\n%endofprogram", '', true);
while (hello.status === 'ready') assert.ok(system.runSlice());
assert.equal(hello.status, 'finished', hello.error);
assert.equal(hello.output, 'Hello!');
assert.equal(compiler.status, 'ready', compiler.error);
assert.ok(compiler.clock > 0);
console.log(hello.output, 'IMP 9/18 is still compiling itself.');
while (system.runSlice()) {
  if (system.slices % 1000 === 0)
    console.log(compiler.instructions, 'instructions', compiler.faults, 'faults');
}
assert.equal(compiler.status, 'finished', compiler.error);
const { bytes, count, links, sizes } = compiler.result;
assert.equal(count, 9024);
assert.equal(links.length, 87);
assert.equal(sizes[5], 112048);
assert.ok(compiler.evictions > 0 && compiler.pruned > 0 && compiler.writebacks > 0);
const hash = createHash('sha256').update(bytes).digest('hex');
assert.equal(hash, '99e10f4f4ff08b5d22b4fd2c7b077a4ac6e5be86877c3a743ef6a572122729b9');
const { instructions, faults, clock, evictions, pruned, writebacks } = compiler;
console.log({ instructions, faults, clock, evictions, pruned, writebacks, count, sizes, hash });

if (system.storage) {
  const {
    reads,
    hits,
    preemptions,
    discReads,
    discWrites,
    interrupts,
    overlaps,
    idle,
    resident,
    pending,
  } = system.storage;
  console.log({ reads, hits, preemptions, discReads, discWrites, interrupts, overlaps, idle });
  assert.ok(preemptions > 0 && overlaps > 0 && hits > 0 && discReads > 0 && discWrites > 0);
  assert.equal(interrupts, reads);
  assert.equal(reads, compiler.faults + hello.faults);
  assert.equal(pending + resident, 0);
}
