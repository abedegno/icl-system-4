import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';

test('EMAP contents pp. 9–18 have one finding per unit and working local references', () => {
  const audit = readFileSync(new URL('./EMAP-INDEX.md', import.meta.url), 'utf8');
  const range = (prefix, n) => Array.from({ length: n }, (_, i) => prefix + (i + 1));
  const groups = (letter, sizes) =>
    sizes.flatMap((n, i) => (n ? range(letter + (i + 1) + '.', n) : [letter + (i + 1)]));
  const expected = [
    'B',
    ...range('C', 7),
    ...range('D', 7),
    ...groups('E', [1, 8, 5, 6, 3, 3, 1, 7, 5, 6, 12, 1]),
    ...groups('F', [5, 6, 8, 4, 8, 3, 9, 1, 8, 2, 3]),
    ...groups('G', [9, 6, 7, 0, 2, 0, 0]),
    ...range('H', 8),
    ...range('J', 8),
  ];
  const counts = { Partial: 0, Analogue: 0, Indirect: 0, Absent: 0, Unresolved: 0 };
  const actual = [];
  for (const row of audit.slice(audit.indexOf('## Reload')).split('\n')) {
    if (!row.startsWith('| ') || row.startsWith('| Unit ')) continue;
    const [, unit, pages, status, project, finding] = row.split('|').map((s) => s.trim());
    actual.push(unit.split(' ')[0]);
    const match = pages.match(/^\[(?:Contents )?(\d+)(?:–(\d+))?\]\(https:.*#page=(\d+)\)$/);
    assert.ok(match && match[1] === match[3] && +(match[2] || match[1]) <= 450, unit);
    assert.ok(Object.hasOwn(counts, status) && finding.length > 15, unit);
    assert.equal(project === '—', ['Absent', 'Unresolved'].includes(status), unit);
    counts[status]++;
  }
  assert.deepEqual(actual, expected);
  for (const unit of ['F7.6 SETISO', 'G1.7 CREATOR1', 'G1.8 DESTROYER1'])
    assert.ok(audit.includes('| ' + unit + ' |'), unit);
  for (const [label, n] of Object.entries(counts))
    assert.ok(audit.includes('| ' + label + ' | ' + n + ' |'), label);
  for (const [, path] of audit.matchAll(/\]\((?!https:)([^)]+)\)/g))
    assert.ok(existsSync(new URL(path, import.meta.url)), path);
});
