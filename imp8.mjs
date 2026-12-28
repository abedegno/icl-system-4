import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { pathToFileURL } from 'node:url';
import { buildImp8, imp8Session } from './docs/imp8.js';

const read = (path) => readFileSync(new URL(path, import.meta.url));
// The bundled I8INIT binds MLEVEL to the word after IOUT. Only 8d
// declares that pair. Reuse 8d's initial depth in a separate guest cell
// for the 8e reconstruction, retaining the original I8DIAG and ERMESS.
function bindMonitorDepth(files) {
  const old = files.get('sints').toString('latin1');
  const init = files.get('intsyss').toString('latin1');
  const binding = '          MLEVEL = IO+4\n';
  const local = '          I8MODE)\n%INTEGER MON HEX ADDR\n';
  const depth = old.match(/^ +MLEVEL = (X'FFFF')$/m);
  if (!depth || !old.includes('SYSOUT, IOUT, MLEVEL') ||
      init.split(binding).length !== 2 || init.split(local).length !== 2)
    throw Error('Unexpected archived monitor layout');
  const adapted = init
    .replace(local, local + `%OWNINTEGER DIAG DEPTH = ${depth[1]}\n`)
    .replace(binding, '          MLEVEL = ADDR(DIAG DEPTH)\n');
  files.set('intsyss', Buffer.from(adapted, 'latin1'));
}

export function imp8Sources(version = '8d', { archivedInit = false, external } = {}) {
  if (!['8d', '8e'].includes(version)) throw Error('Unknown SINTS version');
  const archive = read('archive/impis.txt');
  const files = new Map();
  for (const line of read('impi-members.tsv').toString().trimEnd().split('\n').slice(1)) {
    const [path, offset, size, sha] = line.split('\t');
    const data = path === 'impis.txt' ? archive : archive.subarray(+offset, +offset + +size);
    if (data.length !== +size || createHash('sha256').update(data).digest('hex') !== sha)
      throw Error('IMPIS source mismatch for ' + path);
    files.set(
      path
        .split('/')
        .pop()
        .replace(/\.txt$/, ''),
      data,
    );
  }
  if (version === '8e') {
    const bytes = read('archive/sints8e.txt');
    if (createHash('sha256').update(bytes).digest('hex') !==
        'cbfffbcc940d3df5500787fca1ae9328f1500c0a2dfebe5ddccae4e39bd0e39d')
      throw Error('SINTS 8e source mismatch');
    files.set('sints8e', bytes);
    if (!archivedInit) bindMonitorDepth(files);
    files.set('impi8e', read('src/impi8e.imp'));
  } else if (external !== null) {
    files.set('external', external ?? read('examples/imp8-mon.imp'));
  }
  return files;
}

export function loadImp8(version = '8d', options) {
  return buildImp8(
    imp8Sources(version, options),
    read('docs/asss.txt').toString('latin1'),
    read('docs/minperms.txt').toString('latin1'),
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , path] = process.argv;
  const session = imp8Session(loadImp8('8d', { external: path ? readFileSync(path) : undefined }));
  const terminal = createInterface({ input: process.stdin, crlfDelay: Infinity });
  function show(result) {
    process.stdout.write(result.output + (process.stdin.isTTY ? result.prompt : ''));
    return result.done;
  }
  try {
    let done = show(session.run());
    for await (const line of terminal) {
      done = show(session.run(line + '\n'));
      if (done) break;
    }
    if (!done) {
      console.error('Input ended before %ENDOFPROGRAM');
      process.exitCode = 1;
    }
  } finally {
    terminal.close();
  }
}
