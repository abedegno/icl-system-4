import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { buildMk2, examples as options } from './docs/skimp-mk2.js';

const bytes = path => readFileSync(new URL(path, import.meta.url));
const text = path => bytes(path).toString('ascii');
export const compile = buildMk2(
  Array.from('abcde', c => bytes('docs/skimp/skimp' + c + 's.txt')),
  text('docs/asss.txt'), text('docs/minperms.txt'), text('docs/skimp/mk2/skimpai.imp'),
);
export { options };
// Figure 3.2 and the two READPS loops in SKIMPAS.
export const grammar = text('archive/skimp/skimp.gram').replace('"->"', "'->'") + '$\n';
export function example(name, input, trace = false) {
  if (name !== 'TEST' && !options.has(name)) throw Error('Choose TESTL, TESTE, TESTT, HANOI or TEST');
  return compile(name, text('docs/skimp/mk2/' + name + '.in'), grammar, options.get(name), input, trace);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const name = process.argv[2] ?? 'TESTL';
  const run = process.argv.indexOf('--run');
  const trace = process.argv.includes('--trace');
  const data = run < 0 ? [] : process.argv.slice(run + 1).filter(arg => arg !== '--trace');
  const input = run < 0 ? undefined : name === 'HANOI' ? (data.join(' ') || '3 1 3 0') + '\n' : '';
  const result = example(name, input, trace);
  process.stdout.write(run >= 0 ? result.output : process.argv.includes('--phrases') ? result.phrases : result.listing);
}
