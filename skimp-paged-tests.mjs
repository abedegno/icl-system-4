import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Terminal } from './docs/terminal.js';
import { TimeShare } from './docs/timeshare.js';
import { mk2Files } from './docs/skimp-guest.js';
import { example } from './skimp-mk2.mjs';

const files = Object.fromEntries(Object.entries(mk2Files).map(([key, path]) =>
  [key, readFileSync(new URL('docs/skimp/' + path, import.meta.url))]));

async function login(snapshot, system, version) {
  const t = new Terminal(snapshot, false, system, 'GUEST1', version);
  await t.line('GUEST1');
  await t.line('DEMO');
  if (!snapshot) await t.importMk2(files);
  return t;
}

test('Paged Mk II saves a complete listing, then SKIMPAI runs from the restarted catalogue', async () => {
  const t = await login();
  const owner = t.director.process;
  assert.equal(await t.line('.SKIMP HANOI'), 'MK2OUT saved');
  assert.equal(t.last.activityOwner, owner);
  assert.ok(t.last.temporary.catalogueReads && t.last.temporary.catalogueWrites);
  assert.ok(t.last.faults > 0 && t.last.slices > 1);
  const reference = example('HANOI', '3 1 3 0\n');
  assert.equal(t.director.read('MK2OUT'), 'S' + reference.listing);
  await assert.rejects(t.line('.SKIMP TEST'), /already exists/);
  for (const name of Object.keys(files)) if (name !== 'SKIMPAI') assert.equal(t.director.call(163,name),0);
  const next = await login(t.snapshot());
  assert.equal(await next.line('.SKIMPAI 3 1 3 0'), reference.output);
  assert.equal(next.last.activityOwner, next.director.process);
  assert.ok(next.last.temporary.catalogueReads && !next.last.temporary.catalogueWrites);
  assert.equal(await next.line('.SKIMPAI /TR 0'), example('HANOI', '0\n', true).output);
  assert.equal(next.director.read('MK2OUT'), 'S' + reference.listing);
});

test('Two Mk II logins share the scheduler and keep separate MK2OUT files', async () => {
  const system = new TimeShare(512, 24, 16);
  const a = await login(undefined, system);
  const b = await login(undefined, system, '8e');
  // Observe the owners that the guest selected, without choosing a job here.
  const runSlice = system.runSlice.bind(system);
  const owners = [];
  system.runSlice = () => {
    const job = runSlice();
    if (job?.activityOwner && owners.at(-1) !== job.id) owners.push(job.id);
    return job;
  };
  async function both(x,y) {
    owners.length = 0;
    const results = await Promise.all([a.line(x),b.line(y)]);
    assert.ok(owners.length >= 3, 'Expected interleaved login slices for ' + x);
    return results;
  }
  await both('.SKIMP HANOI','.SKIMP TEST');
  assert.equal(a.director.read('MK2OUT'), 'S' + example('HANOI').listing);
  assert.equal(b.director.read('MK2OUT'), 'S' + example('TEST').listing);
  const [moves,monitor] = await both('.SKIMPAI 1 2 3 0','.SKIMPAI');
  assert.equal(moves, example('HANOI','1 2 3 0\n').output);
  assert.equal(monitor, example('TEST','').output);
  assert.equal(a.last.activityOwner, a.director.process);
  assert.equal(b.last.activityOwner, b.director.process);
  assert.notEqual(a.last.id, b.last.id);
  assert.equal(await a.line('.SKIMP TESTL,LEX,ANAL REPLACE'), 'MK2OUT saved');
  assert.equal(a.director.read('MK2OUT'), 'S' + example('TESTL').listing);
  assert.equal(b.director.read('MK2OUT'), 'S' + example('TEST').listing);
});

test('Paged Mk II accepts editor files and preserves an existing listing after incomplete input', async () => {
  const t = await login();
  t.director.saveSource('MYHANOI1', files.HANOI.toString('ascii'));
  await t.line('.SKIMP MYHANOI1');
  const saved = t.director.read('MK2OUT');
  assert.match(saved, /SOURCE: MYHANOI1/);
  await assert.rejects(t.line('.SKIMPAI 1 2 3'), /final zero/);
  t.director.saveSource('X','%BEGIN\n');
  await assert.rejects(t.line('.SKIMP X REPLACE'), /ENDOFPROGRAM/);
  assert.equal(t.director.read('MK2OUT'), saved);
  assert.equal(await t.line('.SKIMPAI 1 2 3 0'), example('HANOI','1 2 3 0\n').output);
  t.director.saveSource('X','%BEGIN\n%ENDOFPROGRAM\n');
  assert.equal(await t.line('.SKIMP X REPLACE'), 'MK2OUT saved');
  assert.match(t.director.read('MK2OUT'),/SOURCE: X\n/);
});
