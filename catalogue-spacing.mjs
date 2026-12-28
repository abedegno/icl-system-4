// Compare numeric column spacing without assuming that the entries really
// point into one file. The historical layouts and their sources are in EUCS.md.
import { readFileSync } from 'node:fs';
import { ftpCatalogue } from './docs/volumes.js';

const [path] = process.argv.slice(2);
if (!path) throw Error('Usage: node catalogue-spacing.mjs FTP-listing');
const { complete, entries } = ftpCatalogue(readFileSync(path));
if (!complete || entries.length < 2) throw Error('Need a complete listing with at least two rows');
if (entries.some((e) => !/^[ -~]+$/.test(e.name) || !Number.isSafeInteger(e.id))) {
  throw Error('Expected ASCII names and integer identifiers');
}
const sorted = entries.slice().sort((a, b) => a.id - b.id);
const pairs = sorted.slice(1).map((next, i) => ({
  row: sorted[i],
  gap: next.id - sorted[i].id,
}));
const align = (n, unit) => Math.ceil(n / unit) * unit;
function score(prefix, unit = 4, extra = 1, name = 'base') {
  return pairs.filter(({ row, gap }) => gap === prefix + align(row[name].length + extra, unit))
    .length;
}
// Fit the constant to the differences, independently of ftpCatalogue.expectedNext.
const prefixes = new Map();
for (const { row, gap } of pairs) {
  const fixed = gap - align(row.base.length + 1, 4);
  prefixes.set(fixed, (prefixes.get(fixed) ?? 0) + 1);
}
function crossings(block, origin = 0) {
  return pairs.filter(
    ({ row, gap }) =>
      gap === 96 + align(row.base.length + 1, 4) && ((row.id + origin) % block) + gap > block,
  ).length;
}
console.log(
  JSON.stringify(
    {
      pairs: pairs.length,
      minCrossings512: Math.min(
        ...Array.from({ length: 512 }, (_, origin) => crossings(512, origin)),
      ),
      inferredPrefixCounts: Object.fromEntries(prefixes),
      matches: {
        ufsMinimum: score(8),
        sunStatPlusName: score(64),
        bsdStatPlusName: score(96),
        withGenerationSuffix: score(96, 4, 1, 'name'),
        noExtraByte: score(96, 4, 0),
        eightBytePadding: score(96, 8),
      },
      crossingsIfOffsetsFromZero: { block512: crossings(512), page4096: crossings(4096) },
    },
    null,
    2,
  ),
);
