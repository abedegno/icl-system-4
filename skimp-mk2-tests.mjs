import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { example, options, compile, grammar } from './skimp-mk2.mjs';
import { objectRecords } from './docs/skimp-mk2.js';

const deck = key => readFileSync(new URL('docs/skimp/mk2/' + key, import.meta.url), 'ascii');
const reference = key => readFileSync(new URL('archive/skimp/mk2/' + key, import.meta.url), 'ascii').trim();
const tokens = text => text.trim().split(/\s+/);
for (const [name, flags] of options) {
  test('Rees Appendix 1, ' + name, () => {
    const { listing, phrases } = example(name);
    assert.ok(listing.includes('OPTIONS: ' + flags.replace(',', ' ')));
    assert.match(listing, /\$ +0 FAULTS IN PROGRAM\n$/);
    const lines = listing.slice(listing.indexOf('%BEGIN')).split('\n');
    assert.ok(lines.every(line => line.length <= 72));
    assert.deepEqual(objectRecords(listing), deck(name + '.records.txt').trim().split('\n'));
    // Undo the 72-column physical breaks without joining separate numbers.
    const source = deck(name + '.in').trim().split('\n');
    assert.deepEqual(lines.filter(line => source.includes(line)), source);
    const trace = lines.filter(line => !line.includes('$') && !source.includes(line))
      .map(line => line.length === 72 ? line : line + ' ').join('');
    if (flags) assert.deepEqual(tokens(trace), tokens(reference(name + '.trace')));
    else assert.equal(trace.trim(), '');
    const tables = phrases.split('\nKEYWORDS\n')[1].replace('PHRASES', '').replace('REDUCED PHRASE STRUCTURE', '');
    assert.deepEqual(tokens(tables), tokens(reference('tables')));
  });
}
test('READPS needs its end marker', () => {
  assert.equal(deck('grammar.txt'), grammar);
  assert.throws(() => compile('TESTL', '%BEGIN\n', grammar.split('$')[0]), /EOF on stream 3/);
});
test('A new constant reaches the generated constant pool', () => {
  const { listing } = compile('OTHER', deck('TESTL.in').replace('4321','9876'), grammar);
  assert.match(listing, /24\$ +CONST,,,9876/);
  assert.doesNotMatch(listing, /4321/);
});

test('SKIMPAI source readings follow the 1979 scan, with the online transcription preserved', () => {
  const extracted = reference('skimpais.lis').split('\n').flatMap(line => {
    const match = /^ *(\d+)[ +] (.*)$/.exec(line);
    return match ? [match[2]] : [];
  });
  assert.equal(extracted.length, 307);
  assert.equal(extracted.join('\n'), reference('skimpais.imp'));
  const printed = deck('skimpai.imp').trimEnd().split('\n');
  assert.deepEqual(printed.flatMap((line, i) => line === extracted[i] ? [] : [i + 1]), [23,114,133,153,211]);
});

test('SKIMPAI reads the unaltered HANOI listing and solves the three-disc problem', () => {
  const result = example('HANOI', '3 1 3 0\n');
  assert.equal(result.listing, example('HANOI').listing);
  assert.equal(result.output, ' 1 3\n 1 2\n 3 2\n 1 3\n 2 1\n 2 3\n 1 3\n\nSTOPPED AT 50$, 395 INSTRUCTIONS EXECUTED\n');
  assert.equal(example('HANOI', '1 2 3 0\n').output, ' 2 3\n\nSTOPPED AT 50$, 89 INSTRUCTIONS EXECUTED\n');
  assert.throws(() => example('HANOI', '1 2 3\n'), /EOF on stream 1/);
});

test('The printed /TR parameter survives the switch from OUT.lis to stream 1', () => {
  assert.deepEqual(tokens(example('HANOI', '0\n', true).output),
    tokens('0$ 1$ 2$ 3$ 45$ 46$ 47$ 48$ 49$ STOPPED AT 50$, 9 INSTRUCTIONS EXECUTED'));
});

test('Rees pp 72–73, TRON, TROFF, MONITOR, stack and termination', () => {
  const result = compile('TEST', deck('TEST.in'), grammar, '', '');
  assert.deepEqual(objectRecords(result.listing), deck('TEST.records.txt').trim().split('\n'));
  assert.deepEqual(tokens(result.output), tokens(reference('TEST.output')));
});

test('SKIMPAI diagnoses faulty programs, bad assembly and the instruction limit', () => {
  const run = body => compile('OTHER', '%BEGIN\n' + body + '\n%ENDOFPROGRAM\n', grammar, '', '').output;
  assert.match(run('X=1'), /PROGRAM WAS FAULTY/);
  assert.match(run('! $ BADOP'), /INVALID OPERATION : BADOP[\s\S]*ASSEMBLY FAULTY/);
  assert.match(run('1: ->1'), /10000 INSTRUCTIONS EXECUTED\nPC=3\$/);
});

test('SKIMPAI executes integer EXP and traps an unassigned variable', () => {
  const run = body => compile('OTHER', '%BEGIN\n%INTEGER X\n' + body + 'WRITE(X,1)\n%ENDOFPROGRAM\n',
    grammar, '', '').output;
  assert.match(run('X=2**3\n'), /^ 8\nSTOPPED AT 11\$, 11 INSTRUCTIONS EXECUTED/);
  assert.match(run(''), /UNASSIGNED VARIABLE AT 11\nPC=3\$/);
});

test('HANOI makes legal moves through seven discs and retains the original eight-disc cutoff', () => {
  for (let n = 1; n <= 8; n++) {
    const { output } = example('HANOI', n + ' 1 3 0\n');
    const tower = Array.from({ length: n }, (_, i) => n - i);
    const pegs = [[], tower.slice(), [], []];
    const moves = [...output.matchAll(/^ ([123]) ([123])$/gm)];
    for (const [, from, to] of moves) {
      assert.notEqual(from, to);
      const disc = pegs[from].pop();
      assert.ok(disc && disc < (pegs[to].at(-1) ?? Infinity));
      pegs[to].push(disc);
    }
    if (n === 8) {
      assert.equal(moves.length, 194);
      assert.match(output, /\*  10000 INSTRUCTIONS EXECUTED/);
    } else {
      assert.equal(moves.length, 2 ** n - 1);
      assert.deepEqual(pegs[3], tower);
      assert.match(output, /STOPPED AT 50\$/);
    }
  }
});
