import { Director } from './docs/director.js';
import { TimeShare } from './docs/timeshare.js';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
const system = new TimeShare(5000, 48, process.argv.includes('--async') ? 64 : 0);
const director = process.argv.includes('--terminal') ? new Director(system) : undefined;
const record = director?.process.record;
const payload = 'S' + 'ABcd'.repeat(3500);
if (director) director.write('TEST', payload);
const compiler = await system.rebuild(readFileSync(new URL('./docs/imp918s.txt', import.meta.url)));
const hello = system.submit('hello', "%begin\n%printtext 'Hello!'\n%endofprogram", '', true);
while (hello.status === 'ready') assert.ok(system.runSlice());
assert.equal(hello.status, 'finished', hello.error);
assert.equal(hello.output, 'Hello!');
assert.equal(compiler.status, 'ready', compiler.error);
assert.ok(compiler.clock > 0);
console.log(hello.output, 'IMP 9/18 is still compiling itself.');
if (director) {
  assert.equal(director.cpu, system.cpu);
  assert.equal(director.interpret('FILES').message, 'TEST      SOURCE    16 pages');
  assert.deepEqual(director.listing(), ['TEST']);
  assert.equal(director.interpret('LIST(TEST)').message, payload.slice(1));
  assert.equal(compiler.status, 'ready');
}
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

if (director) {
  const tty = director.process;
  assert.equal(director.read('TEST'), payload);
  assert.equal(tty.record, record);
  assert.equal(tty.status, 'input');
  assert.ok(tty.evictions > 0 && tty.waits > 0);
  assert.equal(system.runSlice(), undefined);
  console.log(
    'Terminal',
    tty.id,
    'record',
    record.toString(16),
    'input waits',
    tty.inputWaits,
    'evictions',
    tty.evictions,
    'faults',
    tty.faults,
  );
}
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
  assert.equal(reads, compiler.faults + hello.faults + (director?.process.faults ?? 0));
  assert.equal(pending, 0);
  if (!director) assert.equal(resident, 0);
}

// Install this run's compiler and compile a second program from the volume.
if (director) {
  assert.ok(director.saveObject('IMP918', compiler.result));
  const stored = director.library('IMP918');
  assert.deepEqual(stored.sections, compiler.result.sections);
  assert.equal(stored.links.length, links.length);
  director.saveSource('SECOND', "%begin\n%printtext 'Rebuilt IMP'\n%endofprogram\n");
  assert.equal(director.interpret('IMP SECOND,SECONDOB').job, 240);
  const plan = director.compilerProgram();
  assert.ok(plan.stored);
  const child = system.submit('SECOND', plan);
  while (system.runSlice()) {}
  assert.equal(child.status, 'finished', child.error);
  const report = director.compilerReport();
  assert.equal(director.interpret('RUN SECONDOB').job, 241);
  const program = system.submit('SECONDOB', director.buildProgram());
  while (system.runSlice()) {}
  assert.equal(program.status, 'finished', program.error);
  assert.equal(program.output, 'Rebuilt IMP');
  console.log('Stored IMP918', report, program.output);
}
