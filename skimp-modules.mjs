// Check the original five ECSC04 modules as separate compilation units.
// No symbol addresses are invented. This is a reference inventory only.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { compileArchive } from './docs/imp-self.js';
const folder = process.argv[2];
if (!folder) throw Error('Supply the folder containing skimpas.txt through skimpes.txt');
const modules = Array.from('abcde', k => {
  const file = 'skimp' + k + 's.txt';
  const obj = compileArchive(readFileSync(join(folder,file)));
  console.log(file, obj.count, 'statements');
  return obj;
});
const links = modules.flatMap(o => o.links);
for (const [type,def,ref] of [['routine',11,12],['data',14,15]]) {
  const names = links.filter(l => l.kind === def).map(l => l.name);
  const uses = links.filter(l => l.kind === ref).map(l => l.name);
  const missing = [...new Set(uses.filter(n => !names.includes(n)))].sort();
  console.log(type, names.length, 'definitions,', uses.length, 'references');
  console.log('Outside the five modules', missing.join(' ') || '(none)');
}
