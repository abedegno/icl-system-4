import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { prepareSkimp, skimpHashes } from './docs/skimp.js';

export const example = file => readFileSync(new URL('./docs/skimp/' + file, import.meta.url));
export function skimp() {
  return prepareSkimp(Object.fromEntries(Object.keys(skimpHashes).map(k => [k, example(k + '.txt')])));
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const [source, data, view = 'output'] = process.argv.slice(2);
  if (!['raw','listing','output'].includes(view))
    throw Error('Usage: node skimp.mjs source.in [data.txt] [output|raw|listing]');
  const run = await skimp();
  const result = run(source ? readFileSync(source,'ascii') : example('answer.in').toString('ascii'),
    data ? readFileSync(data,'ascii') : '');
  process.stdout.write(result[view]);
  if (!result.output.includes('STOPPED AT')) process.exitCode = 1;
}
