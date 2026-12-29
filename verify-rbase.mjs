// Recover only the interface printed in Tate's RBDOC. A library body
// cannot be inferred from the presence of its names in LPUT records.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {compileArchive} from './docs/imp-self.js';

const specs=readFileSync('archive/erci20/rbspecs.imp','ascii');
if(process.argv[2]) {
  const manual=readFileSync(process.argv[2]);
  assert.equal(createHash('sha256').update(manual).digest('hex'),
    '89ae01da56e61fa527790d818b33df59755da1c5a08ef7fa3591bee1fb3e9109');
  const text=manual.toString('latin1');
  const section=text.slice(text.indexOf('Rbase routine specs (in file ERCI20.RBSPECS)'),
    text.indexOf('Calling Rbase from FORTRAN',text.indexOf('Rbase routine specs (in file ERCI20.RBSPECS)')));
  const decls=section.split('\n').filter(s=>s.startsWith('%EXTERNALROUTINESPEC '));
  assert.equal(decls.length,29);
  assert.equal(decls.map(s=>s.replace(/ +RB[A-Z]+ *$/,'')).join('\n')+'\n',specs);
}
const source=specs+'%BEGIN\n OPEN DB("DB")\n CLOSE DB\n%ENDOFPROGRAM\n';
const object=compileArchive(Buffer.from(source),0x810000);
const symbols=object.links.filter(l=>l.kind===12&&l.name!=='I#PERM').map(l=>l.name);
const expected=specs.trimEnd().split('\n').map(s=>
  s.slice('%EXTERNALROUTINESPEC '.length).split('(')[0].replaceAll(' ','').slice(0,8));
assert.equal(new Set(symbols).size,29);
assert.deepEqual(symbols,expected);
console.log('IMP 9/18 accepted all 29 RBASE declarations. The external references remain unresolved.');
