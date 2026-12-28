// Usage after npm run build: node check-edinburgh-sources.mjs path/to/*.txt
import { readFileSync } from 'node:fs';
import { compileArchive } from './docs/imp-self.js';

for (const file of process.argv.slice(2)) {
  const source = readFileSync(file);
  try {
    const obj = compileArchive(source);
    const imports = obj.links.filter(l => l.kind === 12).map(l => l.name);
    console.log(file, obj.count, 'statements, routine references', imports.join(' '));
  } catch (err) {
    const faults = err.log?.split('\n').filter(line => line.startsWith('*'));
    console.error(file, faults?.length ? faults.join('\n') : err.message);
    process.exitCode = 1;
  }
}
