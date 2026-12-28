// Read the guest's trace at $TRACE OFF, while II#DATA is still connected.
import { readFileSync } from 'node:fs';
import { loadImp8 } from '../imp8.mjs';
import { openImpi, packImpi } from '../docs/imp8.js';
import { extentTable } from '../docs/storage.js';

function report(session) {
  const directory = Buffer.from(session.job.terminal);
  for (let i = extentTable; i < extentTable + 12 * 24; i += 24) {
    if (directory.toString('ascii', i + 1, i + 1 + directory[i]) !== 'II#DATA') continue;
    const base = directory[i + 14] << 16;
    if (!base) throw Error('II#DATA disconnected');
    const header = Buffer.from(session.read(base, 16));
    const end = header.readUInt32BE(0);
    const start = header.readUInt32BE(12);
    if (
      start !== 16 + 9 * 128 ||
      end < start ||
      (end - start) % 8 ||
      end > directory.readUInt32BE(i + 16) * 4096
    )
      throw Error('Invalid trace header');
    const file = Buffer.from(session.read(base, end));
    console.log('Event  Routine   Est. CPU ms  Page turns');
    for (let p = start; p < end; p += 8) {
      const t = file.readUInt32BE(p);
      const name = 16 + 9 * (file[p + 4] & 127);
      if (file[name] > 8) throw Error('Invalid routine name');
      const routine = file.toString('ascii', name + 1, name + 1 + file[name]);
      console.log(
        t >>> 31 ? 'enter ' : 'exit  ',
        routine.padEnd(8),
        String(t & 0x7fffffff).padStart(12),
        String(file.readUIntBE(p + 5, 3)).padStart(11),
      );
    }
    return;
  }
  throw Error('Missing II#DATA');
}

const file = packImpi(loadImp8());
const session = openImpi(file);
const lines = readFileSync(new URL('imp8-trace.in', import.meta.url), 'ascii');
session.run();
for (const line of lines.trimEnd().split('\n')) {
  const result = session.run(line + '\n');
  if (line === '$TRACE OFF') report(session);
  if (result.done) break;
}

// The new job connects the file by name. No trace bytes are passed here.
const analyser = openImpi(file, '', session.system, undefined, 'VAGRANCY');
process.stdout.write('\n' + analyser.run().output);
