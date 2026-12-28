// Experimental listing restoration only. No changes to the installed volumes.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { loadImp8 } from './imp8.mjs';
import { compileArchive } from './docs/imp-self.js';
import { Terminal } from './docs/terminal.js';
import { impiAt } from './docs/terminal-layout.js';
import { imp8Session, packImpi } from './docs/imp8.js';

const read = path => readFileSync(new URL(path, import.meta.url), 'latin1');
const listing = read('archive/sints85.txt');
assert.equal(createHash('sha256').update(listing, 'latin1').digest('hex'),
  '9b8cb0f4e434d1c2b4b8d9f2f91b4d08fc3249981bcbd76b840a439440910434');
const build = loadImp8('8e'); // verifies both donor archives
const blocks = text => text.match(/%ENDOFLIST\n[\s\S]*?%LIST\n/g);
const [, offset, size] = read('impi-members.tsv').split('\n')
  .find(row => row.startsWith('impis-unpacked/sints.txt\t')).split('\t');
const d = blocks(read('archive/impis.txt').slice(+offset, +offset + +size));
const e = blocks(read('archive/sints8e.txt'));
assert.equal(e.length, 2);
assert.equal(d[0], e[0]);
assert.equal(d[1].replace(/ +$/gm, ''), e[1].replace(/ +$/gm, ''));
const compile = text => compileArchive(Buffer.from(text, 'latin1'), 0x810040);
function checkFailure(label, text, expected) {
  assert.throws(() => compile(text), err => {
    const faults = err.log?.split('\n').filter(l => l.startsWith('*')) ?? [];
    console.log(label, faults.slice(0, 9).map(f => f.replace(/\uFFFD+/g, ' ')));
    return expected.test(faults.join('\n'));
  });
}
checkFailure('Unchanged', listing, /I8INIT/);
let adjusted = 0;
const fitted = listing.split('\n').map(line => {
  if (line.length <= 72 || !line.startsWith(' ')) return line;
  adjusted++;
  return line.slice(Math.min(line.length - 72, line.match(/^ */)[0].length));
}).join('\n');
checkFailure('Indentation only', fitted, /BINAMES/);
function supply(donor) {
  let i = 0;
  const text = fitted.replace(/^ *%ENDOFLIST\n/gm, () => donor[i++]);
  assert.equal(i, 2);
  return text;
}
const restored = supply(e);
assert.equal(adjusted, 405);
checkFailure('Without the donor trust directive', restored.replace('%TRUSTEDPROGRAM', ''), /FAULT 30/);
const object = compile(restored);
const alternative = compile(supply(d));
assert.deepEqual(alternative.sections, object.sections);
assert.deepEqual(alternative.links, object.links);
console.log('Both donors produce identical sections and linkage records.');
const original = build.objects[0].object;
const earlier = loadImp8().objects[0].object;
for (const [version, o] of [['8d', earlier], ['8e', original], ['8.5 experiment', object]]) {
  console.log(version, {statements: o.count, sections: o.sections.map(x => x.length), links: o.links.length});
  console.log(o.links.filter(l => /IIGEN|SIGNAL|LOAD$|AGENCY/.test(l.name)).map(l => l.name));
}
function counts(o) {
  const entries = new Map();
  for (const {kind, name} of o.links) {
    const key = kind + '/' + (name || 'anonymous');
    entries.set(key, (entries.get(key) ?? 0) + 1);
  }
  return entries;
}
assert.equal(object.count, 6290);
assert.equal(object.sections[0].length, 64616);
const expected = counts(original);
assert.equal(expected.get('18/anonymous'), 83);
expected.set('18/anonymous', 84);
assert.deepEqual(counts(object), expected);
console.log('One additional kind 18 relocation. All named link counts match 8e.');
await exercise(object);
if (process.argv[2]) {
  // ECSC03 IMPIL_SINT. Keep the archive file external to the project.
  const bytes = readFileSync(process.argv[2]);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),
    'f01cdd0cf2b5e5804ebaeff99100bb0ecd88f676180f72642306fe145c1c999b');
  const rows = [];
  for (const line of bytes.toString('latin1').split('\n')) {
    const label = line.slice(0, 6).trim();
    if (label === String(rows.length + 1)) rows.push(line.slice(10));
    else if (label === 'C') rows[rows.length - 1] += '\n' + line.slice(10);
  }
  assert.equal(rows.length, 7328);
  assert.equal(rows.at(-1).trim(), '%ENDOFPROGRAM');
  const compact = text => text.replace(/\s/g, '');
  for (const [i, first, last] of [[0,7,415], [1,1406,1436]]) {
    const donor = e[i].split('%ENDOFLIST')[1].split('%LIST')[0];
    assert.equal(compact(rows.slice(first-1,last).join('')), compact(donor));
  }
  const source = rows.join('\n').split('\n').map(line =>
    line.slice(Math.min(Math.max(0,line.length-72),line.match(/^ */)[0].length))
  ).join('\n') + '\n';
  const opt = compileArchive(Buffer.from(source, 'latin1'), 0x810000);
  assert.equal(opt.count, 6287);
  assert.deepEqual(opt.sections.map(x => x.length), [68760,1784,0,11216,288]);
  const runtime = compile(source);
  assert.equal(runtime.count, 6287);
  assert.deepEqual(runtime.sections.map(x => x.length), [64648,1784,0,7480,288]);
  console.log('14 March 1978 listing, both tables verified. Running with OPT, NO TRACE.');
  await exercise(runtime);
}

async function exercise(object) {
  const experiment = {...build, objects: build.objects.map((o, n) => n ? o :
    {...o, object, statements: object.count, steps: object.steps})};
  const s = imp8Session(experiment);
  const run = cmd => {
    const {output} = s.run(cmd);
    console.log(output.replace('\x07', '').trim());
    return output;
  };
  assert.match(run(''), /version 8\.5/i);
  assert.match(run('%INTEGER N\nN=7\nWRITE(N*6,1)\n'), / 42/);
  assert.match(run('%EXTRINSICINTEGER INTSIZE\nWRITE(INTSIZE,1)\n'), / 16/);
  assert.match(run('%EXTERNALROUTINESPEC HEX(%INTEGER N)\nHEX(45)\n'), /0000002D/);
  assert.match(run('N=0\nWRITE(42//N,1)\n'), /DIVIDE ERROR[\s\S]+MONITOR ENTERED[\s\S]+LOCAL VARIABLES\s+INTSIZE = 16\s+N = 0/);
  assert.equal(s.interrupt('Q'), true);
  assert.match(run(''), /INT:Q ignored/);
  assert.match(run('$CANCEL\n'), /\*\* CANCEL \*\*/);
  assert.match(run('$RESTART\n'), /version 8\.5/i);
  assert.match(run(read('examples/imp8.in')), /SQUARES\s+1\s+4\s+9/);

  // Inject the experimental object into a disposable copy of the 8e system.
  const t = new Terminal(undefined, false, undefined, 'GUEST1', '8e');
  await t.line('GUEST1');
  await t.line('DEMO');
  const image = packImpi(experiment);
  t.system.transfer(t.director.process, impiAt, image, true);
  assert.deepEqual(t.director.interpreterFile('#IMPIOBJ'), image);
  assert.match(await t.line('IMPI(/DECLS)'), /version 8\.5/i);
  const deck = read('examples/imp8-sendto.in').trimEnd().split('\n');
  for (const line of deck.slice(0, -2)) await t.line(line);
  assert.match(await t.line(deck.at(-2)), /2 procedures output to file DECLS/);
  assert.match(await t.line(deck.at(-1)), /DECLS saved/);
  assert.match(await t.line('IMPIP(DECLS)'), /RT\/FN\/MAP ADD[\s\S]+RT\/FN\/MAP TWICE/);
  await t.line('N=20');
  await t.line('TWICE');
  assert.equal(await t.line('WRITE(N,1)'), ' 22');
  await t.line('%ENDOFPROGRAM');
  console.log('Reconstructed 8.5 saved and reloaded ADD and TWICE. Result 22.');
}
