// Search for callers of the 7.10 PERM. A hit is a lead, not a runtime identification.
import { readFileSync, readdirSync, lstatSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const startup = Buffer.from([9, 0x89, 20, 0]); // TRAP 9, UNDER
const external = Buffer.from([4, 1, 24, 0x89]); // BR .+10. / TRAP 24.
const polish = Buffer.from([0x1f, 9, 0x30, 1]); // JSR R4,@#460 (octal)
const source = /\b(?:MUSS-?11|MIN STK|WAITYY|SK114K|SK11A|SKIMP11|SYSSTK|BLKENT|PLSH)\b|\*\s*(?:ENDCO1?|STB\s*:)|ERCC IMP-11 COMPILER/gi;

function scanWords(bytes, order, hits) {
  for (let p = bytes.indexOf(startup); p >= 0; p = bytes.indexOf(startup, p + 1)) {
    if (p < 10 || p + 10 > bytes.length) continue;
    const word = d => bytes.readUInt16LE(p + d);
    // Immediate operands in IMP11S, PC-relative labels for the IMP11 assembly.
    const immediate = word(-10) === 0o12706 && word(-6) === 0o12701;
    const relative = word(-10) === 0o16706 && word(-6) === 0o16701;
    if (!(immediate || relative) || word(-2) !== 0o10111) continue;
    const line = word(8) === 0o104445;
    const at = line ? 12 : 8;
    if (p + at + 2 > bytes.length) continue;
    const next = word(at);
    const block = next === 0o104404 ? 'TRAP 4' :
      next === 0o4437 && p + at + 4 <= bytes.length ? 'BLKENT ' + word(at + 2).toString(8) : 'unclassified';
    hits.push({ order, offset: p - 10, block });
  }
  for (let p = bytes.indexOf(external); p >= 0; p = bytes.indexOf(external, p + 1)) {
    const name = bytes.toString('latin1', p + 4, p + 10);
    if (/^[A-Z][A-Z0-9]{5}$/.test(name)) hits.push({ order, offset: p, external: name });
  }
  // Independent clue in a program converting an integer to real for INTPT.
  for (let p = bytes.indexOf(polish); p >= 0; p = bytes.indexOf(polish, p + 1)) {
    if (p + 12 <= bytes.length && bytes.readUInt16LE(p + 4) === 0o470 &&
        bytes.readUInt16LE(p + 6) === 0o474 && bytes.readUInt16LE(p + 10) === 0o540)
      hits.push({ order, offset: p, floating: 'PLSH FLT STST EXIT' });
  }
}

export function clues(bytes) {
  const hits = [];
  // ILINK V01.03 reads a 026-byte (octal) DEC record containing eight
  // MUSS11 header words. Require a four-character name and valid checksum.
  const header = Buffer.from([1, 0, 0o26, 0]);
  for (let p = bytes.indexOf(header); p >= 0; p = bytes.indexOf(header, p + 1)) {
    if (p + 23 > bytes.length) break;
    const name = bytes.toString('latin1', p + 8, p + 12);
    if (!/^[A-Z0-9 ]{4}$/.test(name) || !name.trim()) continue;
    if (bytes.subarray(p, p + 23).reduce((sum, b) => sum + b, 0) & 255) continue;
    hits.push({ offset: p, possibleMuss11: name, entry: bytes.readUInt16LE(p + 14).toString(8) });
  }
  scanWords(bytes, 'LE', hits);
  for (const start of [0, 1]) {
    const length = bytes.length - start;
    if (length < 10) continue;
    const swapped = Buffer.from(bytes.subarray(start, start + length - length % 2));
    const found = [];
    scanWords(swapped.swap16(), 'BE', found);
    for (const hit of found) hits.push({ ...hit, offset: hit.offset + start });
  }
  const names = [...new Set((bytes.toString('latin1').match(source) ?? []).map(s => s.toUpperCase()))];
  if (names.length) hits.push({ names });
  return hits;
}

function* files(path) {
  const stat = lstatSync(path);
  if (stat.isFile()) yield path;
  if (stat.isDirectory()) for (const name of readdirSync(path)) yield* files(join(path, name));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let count = 0;
  if (process.argv.length < 3) throw Error('Supply unpacked files or directories');
  for (const root of process.argv.slice(2)) {
    for (const file of files(root)) {
      const hits = clues(readFileSync(file));
      if (hits.length) console.log(JSON.stringify({ file, hits }));
      count++;
    }
  }
  console.error('Scanned ' + count + ' files');
}
