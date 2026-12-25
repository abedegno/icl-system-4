// Recreate the monitor's routine ranges from the verified compiler itself.
import { readFileSync, writeFileSync } from 'node:fs';
import { rebuild918 } from './docs/imp-self.js';

const source = readFileSync(new URL('./docs/imp918s.txt', import.meta.url));
const { log } = await rebuild918(source, async () => {}, true);
const stack = ['Main'];
const rows = [];
for (const line of log.split('\n')) {
  const match = line.match(/^\s*\d+\s+([\dA-F]{5})\s+(BEGIN|END|RT|FN\/MAP)\s*(\w*)/);
  if (!match) continue;
  const [, at, type, name] = match;
  if (type === 'END') {
    if (stack.length > 1) stack.pop();
  } else stack.push(name || stack.at(-1));
  rows.push('  [0x' + at + ',"' + stack.at(-1) + '"],');
}
if (!rows.includes('  [0x02620,"CSS"],')) throw Error('CSS missing from routine map');
writeFileSync(
  new URL('./src/imp-routines.ts', import.meta.url),
  '// IMP 9/18 short listing with PRINTMAP enabled (COMREG(27) = 0x81807e).\n' +
    '// Offsets relative to the verified 102,080-byte code section.\n' +
    'export const routines: [number,string][] = [\n' +
    rows.join('\n') +
    '\n];\n',
);
