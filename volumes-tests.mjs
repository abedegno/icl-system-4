import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ftpCatalogue,
  ArchiveDrive,
  archive,
  backupUsers,
  backupTapes,
  hunt,
  media,
  scan,
  header,
} from './docs/volumes.js';
import { tapeBytes } from './docs/tape.js';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
const str = (a, i, s) => {
  a[i] = s.length;
  a.write(s, i + 1);
};
const page = Buffer.alloc(4096, 42);
function fixture() {
  const h = Buffer.alloc(4096);
  for (const [i, s] of [
    [0, 'AZ0001'],
    [7, 'TEST01'],
    [14, '../TEST'],
    [30, '01/12/72'],
    [48, '4/75'],
  ])
    str(h, i, s);
  h.writeInt32BE(1, 60);
  h.writeInt32BE(1, 64);
  h.writeInt32BE(-1, 68);
  return h;
}
test('EBCDIC VOL1 and 4/75 time exception, separated and contiguous pages', () => {
  const label = Buffer.alloc(264);
  label.set([229, 214, 211, 241, 193, 233, 240, 240, 240, 241]);
  const h = fixture();
  for (const marks of [[], [null]]) {
    const { report } = media(tapeBytes([label, null, h, ...marks, page, null, null]));
    assert.equal(report.labels[0].tape, 'AZ0001');
    assert.deepEqual(report.files[0].issues, []);
    assert.equal(report.files[0].start, 3 + marks.length);
  }
  str(h, 48, 'BACKUP');
  assert.throws(() => header(h));
  str(h, 39, '12.00.00');
  assert.equal(header(h).system4, false);
});
test('Report 5 structure does not establish file identity', () => {
  const b = Buffer.alloc(4120);
  const r = scan([
    Buffer.alloc(26),
    b,
    b,
    Buffer.alloc(80),
    b,
    b,
    null,
    page,
    null,
    page,
    null,
    null,
  ]);
  assert.deepEqual(
    r.candidates.map((c) => c.blocks),
    [2, 1],
  );
  assert.equal(r.files.length, 0);
});
test('reject incomplete, mislabelled or damaged captures', () => {
  const label = Buffer.alloc(80);
  label.write('VOL1TEST99');
  for (const records of [
    [fixture(), page],
    [fixture(), null],
    [fixture(), page, page, null],
    [label, null, fixture(), page, null],
  ])
    assert.ok(scan(records).files[0].issues.length);
  const h = fixture();
  h.writeInt32BE(4097, 64);
  assert.equal(scan([h]).rejected.length, 1);
  assert.throws(() => media(h.subarray(1), true));
});
function index() {
  const b = Buffer.alloc(4096);
  str(b, 32, 'TEST01');
  str(b, 40, '#ARCH');
  b.writeUInt32BE(256, 0);
  b.writeUInt32BE(128, 4);
  b.writeUInt32BE(512, 8);
  b.writeUInt32BE(b.length, 60);
  str(b, 512, '.NULL');
  str(b, 544, '../TEST');
  b.writeUInt32BE(parseInt('AZ0001', 36), 556);
  b.writeUInt16BE(1, 560);
  b.writeUInt16BE(2 * 512 + 12 * 32 + 1, 562);
  b.writeUInt32BE(1, 572);
  let sum = 0;
  for (let i = 0; i < b.length; i += 2) sum += b.readUInt16BE(i);
  b.writeUInt32BE(sum & 65535, 84);
  return b;
}
test('Director archive index honours offsets, compact dates, holes and checksum', () => {
  const b = index(),
    a = archive(b);
  assert.ok(a.checksumOK);
  assert.equal(a.entries.length, 1);
  assert.equal(a.entries[0].date, '01/12/72');
  assert.equal(a.entries[0].tape, 'AZ0001');
  b[20]++;
  assert.equal(archive(b).checksumOK, false);
  assert.throws(() => archive(b.subarray(0, 600)));
});
test('BTAPENEW wraps and INDEXBACKUP respects used length', () => {
  const b = Buffer.alloc(8192);
  b.writeUInt32BE(32, 4);
  b.writeUInt32BE(255, 32);
  b.writeUInt32BE(1, 36);
  for (const i of [40, 4120]) {
    str(b, i, 'AZ0001');
    str(b, i + 7, '01/12/72');
  }
  assert.deepEqual(
    backupTapes(b).entries.map((e) => e.slot),
    [255, 0],
  );
  b.writeUInt32BE(768);
  b.writeUInt32BE(3, 12);
  str(b, 49, '12.00.00');
  str(b, 40, '01/12/72');
  str(b, 60, 'TEST01');
  assert.deepEqual(backupUsers(b).users, ['TEST01']);
  b.writeUInt32BE(2, 36);
  assert.throws(() => backupUsers(b));
});
test('extract by record number, retaining padding, with catalogue correlation and no overwrite', () => {
  const dir = mkdtempSync(tmpdir() + '/volumes-');
  try {
    writeFileSync(dir + '/raw', Buffer.concat([fixture(), page]));
    writeFileSync(dir + '/index', index());
    const run = () =>
      execFileSync(
        process.execPath,
        ['recover-volumes.mjs', 'pages', dir + '/raw', dir + '/out', dir + '/index'],
        { stdio: 'pipe' },
      );
    assert.deepEqual(JSON.parse(run()).files[0].matches, [544]);
    assert.deepEqual(readFileSync(dir + '/out/0.pages'), page);
    assert.throws(run);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
test('search locates unaligned headers and indexes without assuming payload adjacency', () => {
  const r = hunt(Buffer.concat([Buffer.alloc(123), fixture(), index()]));
  assert.deepEqual(
    r.headers.map((h) => h.offset),
    [123],
  );
  assert.deepEqual(r.indexes, [{ offset: 4219, owner: 'TEST01', checksumOK: true, count: 1 }]);
});
test('old chapter preserves the full blocks and a split header cannot claim a following file', () => {
  const dir = mkdtempSync(tmpdir() + '/volumes-');
  try {
    const blocks = [Buffer.alloc(80, 32), Buffer.alloc(4120, 1), Buffer.alloc(4120, 2)];
    writeFileSync(dir + '/raw', tapeBytes([...blocks, null, fixture(), null, page, null, null]));
    const result = JSON.parse(
      execFileSync(process.execPath, ['recover-volumes.mjs', 'tap', dir + '/raw', dir + '/out']),
    );
    assert.deepEqual(readFileSync(dir + '/out/0.chapter'), Buffer.concat(blocks));
    assert.equal(result.files[0].payload, undefined);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
function vol(serial = 'AZ0001') {
  const b = Buffer.alloc(80);
  b.write('VOL1' + serial);
  return b;
}
test('FTP listing preserves order and bracketed generations, checks proposed record offsets', () => {
  const r = ftpCatalogue(
    Buffer.from(
      'ftp> ls\r\n-rw------- 904 TEST01 archive 8192 Jan 1 1986 short\r\n-r-------- 796 TEST01 archive 4096 Jan 1 1985 longname[1]\r\ndrwx------ 2000 TEST01 TEST01 7 Jan 2 1986 sub\r\n226 LIST complete\r\n',
    ),
  );
  assert.equal(r.adjacent, 1);
  assert.equal(r.entries[1].base, 'longname');
  assert.equal(r.bytes, 12288);
  assert.equal(r.directories, 1);
  assert.equal(r.complete, true);
  assert.deepEqual(r.deviations, [{ id: 904, expectedNext: 1008, actual: 2000 }]);
});
test('MAG5S seeks back one extra mark then forward, preserves same-chapter position', () => {
  const d = new ArchiveDrive('AZ0001');
  assert.equal(d.request, 'Load MT AZ0001 no ring');
  assert.throws(() => d.mount([vol('TEST01'), null, page, null]));
  d.mount([vol(), null, fixture(), page, null, page, null, page, null, null]);
  d.readPage(3);
  d.readPage(1);
  assert.deepEqual(Buffer.from(d.readPage(1)), page);
  assert.deepEqual(d.moves, [1, 2, -3, 1]);
  assert.throws(() => d.seek(4));
  const entry = archive(index()).entries[0];
  assert.equal(d.restore(entry).pages.length, 1);
  assert.throws(() => d.restore({ ...entry, date: '01/12/73' }));
});
test('SECURE chapter candidates need label, known size, end mark and no normal header', () => {
  for (const pages of [1280, 2048]) {
    const blocks = Array(pages).fill(page);
    const r = scan([vol('EST123'), null, ...blocks, null, null]);
    assert.equal(r.systemAreas[0].pages, pages);
    assert.equal(scan([vol('AZ0001'), null, ...blocks, null]).systemAreas.length, 0);
    assert.equal(scan([vol('NRS123'), null, ...blocks]).systemAreas.length, 0);
    blocks[0] = fixture();
    assert.equal(scan([vol('NRS123'), null, ...blocks, null]).systemAreas.length, 0);
  }
});
test('restore selects one checksummed descriptor and writes only the matching pages', () => {
  const dir = mkdtempSync(tmpdir() + '/volumes-');
  try {
    writeFileSync(dir + '/t', tapeBytes([vol(), null, fixture(), page, null, null]));
    const b = index();
    writeFileSync(dir + '/i', b);
    const run = () =>
      execFileSync(
        process.execPath,
        ['recover-volumes.mjs', 'restore', dir + '/t', dir + '/i', '544', dir + '/out'],
        { stdio: 'pipe' },
      );
    assert.equal(JSON.parse(run()).info.name, '../TEST');
    assert.deepEqual(readFileSync(dir + '/out/file.pages'), page);
    b[24]++;
    writeFileSync(dir + '/i', b);
    assert.throws(run, /checksum/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
