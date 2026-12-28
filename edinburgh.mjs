import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { createInterface } from 'node:readline';
import { filename, hashes, required, runEdinburgh } from './docs/edinburgh.js';

export function edinburgh(mode, popset) {
  const files = {};
  for (const name of required(mode)) {
    const bytes = readFileSync(new URL('./docs/' + filename(name), import.meta.url));
    if (createHash('sha256').update(bytes).digest('hex') !== hashes[name])
      throw Error('Archive checksum mismatch for ' + name);
    files[name] = bytes;
  }
  return runEdinburgh(mode, files, popset);
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const [, , mode, file] = process.argv;
  const reconstructed = mode === 'pop2' && file === '--reconstructed';
  const path = reconstructed ? new URL('./docs/ecmi05/popset11-reconstructed.txt', import.meta.url) : file;
  if (reconstructed) console.error('Experimental reconstruction of POPSET11');
  const s = edinburgh(mode, mode === 'pop2' && path ? readFileSync(path) : undefined);
  if (mode === 'probe') console.error('Separate POP2 arithmetic test build');
  function show(result) {
    process.stdout.write(result.output);
    if (result.status === 'missing POPSET11') {
      console.error('Stopped at the first read of ECMI05.POPSET11');
      process.exitCode = 2;
    }
    if (result.status === 'input' && process.stdin.isTTY) process.stdout.write(result.prompt);
    return result.status === 'input';
  }
  if (show(s.run())) {
    const input = createInterface({ input: process.stdin });
    for await (const line of input) if (!show(s.run(line + '\n'))) break;
  }
}
