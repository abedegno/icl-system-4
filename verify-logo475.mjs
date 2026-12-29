// Rebuild from the two ECMI05 text files, then boot with the object alone
// and its dictionary. No host compiler or cached program image is needed.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {residentTerminal} from './docs/shared-run.js';
import {SharedProgram} from './docs/shared-program.js';

const {bci}=JSON.parse(readFileSync('docs/shared475.json'));
async function login(files) {
  const t=residentTerminal(new SharedProgram(16),bci,'GUEST1',files);
  await t.line('GUEST1');
  await t.line('DEMO');
  return t;
}
const t=await login([]);
for(const name of ['AI2LOG72','LOGNAM72'])
  t.director.saveSource(name,readFileSync('docs/ecmi05/'+name.toLowerCase()+'.txt','ascii'));
await t.line('PARM(NOLIST)');
const report=await t.line('IMP AI2LOG72,LOGOBJ');
console.log(report);
assert.match(report,/7625 STATEMENTS COMPILED SUCCESSFULLY\nLOGOBJ · 173304 object bytes/);
assert.match(await t.line('FILES'),/LOGOBJ +OBJECT +48 pages/);
const saved=JSON.parse(t.snapshot(false)).filter(([name])=>['LOGOBJ','LOGNAM72'].includes(name));
for(const term of [t,await login(saved)]) {
  const record=term.director.process.record;
  assert.match(await term.line('.AI2LOGO'),/LOGO - VERSION 7\.2/);
  assert.equal((await term.line('PRINT FIRST [EDINBURGH LOGO]')).trim(),'EDINBURGH');
  await term.line("TO DOUBLE 'N");
  await term.line('10 OUTPUT :N + :N');
  assert.match(await term.line('END'),/DOUBLE DEFINED/);
  assert.equal((await term.line('PRINT DOUBLE 21')).trim(),'42');
  await term.line('.END');
  assert.equal(term.phase,'command');
  assert.equal(term.director.process.record,record);
  assert.match(await term.line('FILES'),/LOGOBJ/);
}
console.log('AI2LOGO 7.2 ran before and after a cold boot.');
