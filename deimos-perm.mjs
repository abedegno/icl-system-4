// Reproduce the two DEIMOS PERM specimens from the Edinburgh RX02 images.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const hashes = {
  a: '7ffdef6244a5ce8e019c5316364023389c449dc2d0722ad898638bfc9c717a68',
  b: 'cfd6e7ce9f6ce639cc3ffc14e010f5b210ab6db10cffd89126708a6dac612244',
  c: 'd5a6dfed9a23d0d0c4291d839b9a62d6adc437fff61c03080b9dba24cb6bc99d',
  d: '123430a65c880fe687a248ddff38b113269455e97d7af4a829becd51a52e5711',
};
export const specimen = name => readFileSync(new URL('archive/imp11/deimos/' + name + '.bin', import.meta.url));

// These absolute tapes have five NULs between records and an odd transfer
// address. Keep the stricter standalone compiler tape reader separate.
export function unpackPerm(tape) {
  const parts = [];
  let address = 0o20000;
  for (let p = 0; ; ) {
    assert(p + 7 <= tape.length && tape.readUInt16LE(p) === 1, 'missing record');
    const size = tape.readUInt16LE(p + 2);
    const target = tape.readUInt16LE(p + 4);
    assert(size >= 6 && p + size < tape.length, 'record extent');
    const record = tape.subarray(p, p + size + 1);
    assert.equal(record.reduce((sum, b) => sum + b, 0) & 255, 0, 'record checksum');
    p += record.length;
    if (size === 6) {
      assert.equal(target, 1);
      assert.equal(p, tape.length);
      assert.equal(parts.length, 11);
      return Buffer.concat(parts);
    }
    assert.equal(target, address, 'non-contiguous load');
    parts.push(record.subarray(6, -1));
    address += size - 6;
    assert(tape.subarray(p, p + 5).equals(Buffer.alloc(5)), 'record padding');
    p += 5;
  }
}

// FSLSIS uses 512-byte logical blocks. PR includes the generation number.
export function catalogue(disk) {
  assert.equal(disk.length, 1001 * 512);
  const files = new Map();
  const used = new Set();
  for (let dir = 0; dir < 64; dir++) {
    for (let slot = 0; slot < 51; slot++) {
      const pos = (97 + dir) * 512 + slot * 10;
      let block = disk.readUInt16LE(pos + 6);
      if (!block || !disk[pos]) continue;
      const pr = disk.readUInt16LE(pos + 8);
      assert.equal(pr & 4095, dir * 64 + slot, 'directory protection');
      const blocks = [];
      while (block) {
        assert(block >= 161 && block <= 1000 && !used.has(block), 'bad or reused block');
        used.add(block);
        const descriptor = 88 * 512 + block * 4;
        assert.equal(disk.readUInt16LE(descriptor), pr, 'block protection');
        blocks.push(block);
        block = disk.readUInt16LE(descriptor + 2);
      }
      const name = disk.toString('latin1', pos, pos + 6);
      const data = Buffer.concat(blocks.map(n => disk.subarray(n * 512, (n + 1) * 512)));
      files.set(dir + '/' + slot, { name, blocks, data });
    }
  }
  return files;
}

export function readRX02(directory,letter) {
  assert.ok(Object.hasOwn(hashes,letter),'unknown RX02 specimen');
  return decodeRX02(readFileSync(join(directory, 'rx02' + letter + '.bin')),letter);
}

export function decodeRX02(disk,letter) {
  if (disk.length === 524288) {
    assert.equal(disk.readUInt32BE(4),32,'bad RX02 data offset');
    assert.equal(disk.readUInt32BE(0),32+1001*512,'bad RX02 data end');
    disk = disk.subarray(32, disk.readUInt32BE(0));
  }
  assert.equal(disk.length,1001*512,'bad RX02 capacity');
  assert.equal(createHash('sha256').update(disk).digest('hex'),hashes[letter],'RX02 specimen mismatch');
  return disk;
}

export function verifyDisks(directory) {
  const results = [];
  const loaded = new Map();
  for (const letter of Object.keys(hashes)) {
    const disk = readRX02(directory,letter);
    const files = catalogue(disk);
    if (letter === 'a') {
      for (const [name, slot, start, length] of [
        ['PERM1Y', 10, 662, 1801],
        ['PERM2Y', 17, 0, 1797],
      ]) {
        const file = files.get('8/' + slot);
        assert.equal(file.name, name);
        const tape = file.data.subarray(start, start + length);
        loaded.set(name, unpackPerm(tape));
        assert(tape.equals(specimen(name)), name + ' differs from archive');
      }
    }
    if (letter === 'd') {
      const file = files.get('16/10');
      assert.equal(file.name, 'PERM1Y');
      assert(file.data.every(b => b === 0 || b === 4));
    }
    const name = letter === 'd' ? 'PERM1Y' : 'PERM2Y';
    const offset = disk.subarray(0, 88 * 512).indexOf(loaded.get(name));
    assert.equal(offset, letter === 'd' ? 13888 : 14144);
    results.push({ letter, files: files.size, name, offset });
  }
  return results;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  assert(process.argv[2], 'Usage: node deimos-perm.mjs RX02_DIRECTORY');
  console.table(verifyDisks(process.argv[2]));
}
