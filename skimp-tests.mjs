import { test } from 'node:test';
import assert from 'node:assert/strict';
import { example, skimp } from './skimp.mjs';

const run = await skimp();
const answer = example('answer.in').toString('ascii');
const sum = example('sum.in').toString('ascii');

test('SKIMPS leaves the raw SKIMPO file intact as SKIMPAIS reads reconstructed symbols', () => {
  const r = run(answer);
  assert.ok(r.raw.includes('.\0\0PR:\n'));
  assert.match(r.raw, /WRITE  \n/);
  assert.match(r.listing, /0\.PR:$/m);
  assert.match(r.listing, /B,     ,      WRITE\n/);
  assert.doesNotMatch(r.listing, /\0| +$/m);
  assert.match(r.listing, / 0 FAULTS IN PROG\.\n$/);
  assert.match(r.output, /\n 42\n\nSTOPPED AT +13$/);
});

test('SKIMPAIS switches back to stream zero and executes the compiled backward branch', () => {
  for (const [data, value] of [['10\n',55],['6\n',21],['1\n',1]]) {
    const r = run(sum,data);
    assert.ok(r.output.includes('\n ' + value + '\n\nSTOPPED AT   23'));
  }
  assert.throws(() => run(sum), /exhausted input/);
});

test('Guest reconstructs the source deck and data, including quote deletion and the right margin', () => {
  const source = sum.replace('T=0', 'T=7"0'.padEnd(80) + 'JUNK');
  const r = run(source,'19"\0' + '0  \n');
  assert.match(r.output, /\n 55\n/);
  assert.doesNotMatch(r.raw, /JUNK/);
});

test('A source fault is reported through the archived SKIMPAIS refusal path', () => {
  const r = run('%BEGIN\nX=1\n%ENDOFPROGRAM\n');
  assert.match(r.raw, / 1 FAULTS IN PROG\./);
  assert.equal(r.output, '\nPROGRAM FAULTY !\n');
});

test('Compiled READ SYMBOL sees internal spaces, skips NUL and loses only right padding', () => {
  const read = example('read.in').toString('ascii');
  assert.match(run(read,'A\0   \n').output, /\n 65 10\n/);
  assert.match(run(read,'A B  \n').output, /\n 65 32\n/);
  assert.match(run(read,'A\0B  \n').output, /\n 65 66\n/);
});

test('The measured differences in the loop listing account for every byte', () => {
  const {raw, listing} = run(sum,'10\n');
  assert.equal(raw.length, 9776);
  assert.equal(listing.length, 9750);
  assert.equal(raw.split('\0').length - 1, 8);
  assert.equal(raw.split('\f').length - 1, 2);
  assert.equal(listing, raw.replace(/[\0\f]/g,'').replace(/ +$/gm,''));
});

import { Terminal } from './docs/terminal.js';

test('Paged SKIMPS publishes exact SKIMPO bytes and SKIMPAIS reads them after restart', async () => {
  async function login(snapshot) {
    const t = new Terminal(snapshot);
    await t.line('GUEST1');
    await t.line('DEMO');
    return t;
  }
  const t = await login();
  const files = Object.fromEntries(['skimps','skimpps','skimpais'].map(k => [k, example(k+'.txt')]));
  await t.importSkimp(files,sum);
  assert.equal(t.director.read('SKIMPS').slice(1), files.skimps.toString('ascii'));
  const owner = t.director.process;
  assert.equal(await t.line('.SKIMPS'), 'SKIMPO saved');
  assert.ok(t.last.activityOwner === owner);
  assert.ok(t.last.temporary.catalogueReads && t.last.temporary.catalogueWrites);
  const raw = run(sum,'10\n').raw;
  assert.equal(t.director.read('SKIMPO'), 'S'+raw);
  await assert.rejects(t.line('.SKIMPS'), /already exists/);
  const next = await login(t.snapshot());
  assert.match(await next.line('.SKIMPAIS 10'), /\n 55\n\nSTOPPED AT +23$/);
  assert.ok(next.last.temporary.catalogueReads);
  assert.equal(next.last.temporary.catalogueWrites,0);
  assert.equal(next.director.read('SKIMPO'), 'S'+raw);
  assert.match(await next.line('FILES'), /SKIMPO +SOURCE/);
  next.director.saveSource('SKIMPI',answer);
  assert.equal(await next.line('.SKIMPS REPLACE'),'SKIMPO saved');
  assert.match(await next.line('.SKIMPAIS'), /\n 42\n/);
  next.director.saveSource('SKIMPI',example('hanoi.in').toString());
  await next.line('.SKIMPS REPLACE');
  for (const name of ['SKIMPI','SKIMPS','SKIMPPS']) assert.equal(next.director.call(163,name),0);
  assert.match(await next.line('.SKIMPAIS 3 1 3 0'), / 1 3\n 1 2\n 3 2\n 1 3\n 2 1\n 2 3\n 1 3/);
});

test('Rees Appendix 1 Hanoi, with explicit I/O specs, solves three discs in seven legal moves', () => {
  const r = run(example('hanoi.in').toString(), example('hanoi.dat').toString());
  assert.match(r.listing, / 0 FAULTS IN PROG\./);
  const moves = [...r.output.matchAll(/^ ([123]) ([123])$/gm)];
  assert.equal(moves.length, 7);
  const pegs = [[3,2,1],[],[]];
  for (const [,from,to] of moves) {
    assert.notEqual(from,to);
    const disc = pegs[Number(from)-1].pop();
    const target = pegs[Number(to)-1];
    assert.ok(disc && (!target.length || target.at(-1) > disc));
    target.push(disc);
  }
  assert.deepEqual(pegs,[[],[],[3,2,1]]);
});
