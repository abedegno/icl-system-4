import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import {
  ftpCatalogue,
  ArchiveDrive,
  archive,
  backupTapes,
  backupUsers,
  hunt,
  media,
} from './docs/volumes.js';

const [mode, path, out, index, ...extra] = process.argv.slice(2);
const readers = new Map([
  ['ftp', ftpCatalogue],
  ['hunt', hunt],
  ['arch', archive],
  ['btapenew', backupTapes],
  ['indexbackup', backupUsers],
]);
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');
function run() {
  if (mode === 'restore') {
    if (!path || !out || !index || extra.length !== 1)
      throw Error('Usage: restore capture.tap index descriptor-offset new-directory');
    const catalog = readFileSync(out),
      af = archive(catalog);
    const entry = af.entries.find((e) => e.offset === Number(index));
    if (!af.checksumOK || !entry) throw Error('Bad index checksum or unknown descriptor');
    const input = readFileSync(path),
      drive = new ArchiveDrive(entry.tape);
    drive.mount(media(input).records);
    const { info, pages } = drive.restore(entry);
    const payload = Buffer.concat(pages);
    const result = {
      request: drive.request,
      moves: drive.moves,
      info,
      entry,
      source: hash(input),
      catalogue: hash(catalog),
      sha256: hash(payload),
    };
    mkdirSync(extra[0], { mode: 0o700 });
    writeFileSync(join(extra[0], 'file.pages'), payload, { flag: 'wx', mode: 0o600 });
    writeFileSync(join(extra[0], 'manifest.json'), JSON.stringify(result, null, 2) + '\n', {
      flag: 'wx',
      mode: 0o600,
    });
    return result;
  }
  if (!path || extra.length || (!['tap', 'pages'].includes(mode) && (!readers.has(mode) || out)))
    throw Error(
      'Usage: node recover-volumes.mjs tap|pages input [new-directory [#ARCH]] or ftp|hunt|arch|btapenew|indexbackup input',
    );
  const bytes = readFileSync(path);
  if (readers.has(mode)) return { sha256: hash(bytes), ...readers.get(mode)(bytes) };
  const { records, report } = media(bytes, mode === 'pages');
  const catalogue = index ? readFileSync(index) : undefined;
  const af = catalogue && archive(catalogue);
  if (out) mkdirSync(out, { mode: 0o700 });
  function save(name, data) {
    if (out) writeFileSync(join(out, name), data, { flag: 'wx', mode: 0o600 });
    return { name, sha256: hash(data), length: data.length };
  }
  const files = report.files.map((f) => {
    if (f.issues.length || f.layout === 'split') return f;
    const { record, start, info } = f;
    const matches = af?.checksumOK
      ? af.entries
          .filter((e) =>
            ['tape', 'chapter', 'owner', 'name', 'pages'].every((k) => e[k] === info[k]),
          )
          .map((e) => e.offset)
      : undefined;
    return {
      ...f,
      matches,
      header: save(record + '.header', records[record]),
      payload: save(record + '.pages', Buffer.concat(records.slice(start, start + info.pages))),
    };
  });
  // Retain every identifier byte. Report 5 does not locate the 24 bytes
  // within each block or specify the encoding of the identification page.
  const candidates = report.candidates.map((c) => {
    if (c.layout !== 'Wight chapter' || c.blocks < 2 || c.blocks > 1025) return c;
    return {
      ...c,
      raw: save(
        c.record + '.chapter',
        Buffer.concat(records.slice(c.record, c.record + c.blocks + 1)),
      ),
    };
  });
  const systemAreas = report.systemAreas.map((a) => ({
    ...a,
    raw: save(
      a.start + '.system-candidate',
      Buffer.concat(records.slice(a.start, a.start + a.pages)),
    ),
  }));
  const result = {
    mode,
    sha256: hash(bytes),
    catalogue: af && { sha256: hash(catalogue), checksumOK: af.checksumOK },
    ...report,
    systemAreas,
    candidates,
    files,
  };
  if (out) save('manifest.json', JSON.stringify(result, null, 2) + '\n');
  return result;
}
try {
  console.log(JSON.stringify(run(), null, 2));
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
}
