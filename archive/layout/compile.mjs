import {compileArchive} from '../../docs/imp-self.js';
import {dir,decks,objects} from './decks.mjs';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {residentTerminal} from '../../docs/shared-run.js';
import {StudentMachine} from '../toal78/machine.mjs';
import assert from 'node:assert/strict';

mkdirSync(dir,{recursive:true});
const f=decks();
const counts={HOBJ:706,POBJ:757,QOBJ:800,REDOBJ:358,ISKOBJ:1523};
const {bci}=JSON.parse(readFileSync('docs/shared475.json'));
const t=residentTerminal(new StudentMachine(16,'GUEST1.TOALBASE'),bci,'GUEST1',[]);
await t.line('GUEST1');
await t.line('DEMO');
for(const [id,name] of Object.entries(objects)){
  const deck=f[name];
  assert.equal(Buffer.byteLength(deck),deck.length,'Expected ASCII');
  const result=compileArchive(Buffer.from(deck),0x810000);
  assert.equal(result.count,counts[id],name);
  console.log(name,result.count);
  t.director.saveObject(id,result);
  const obj=t.director.read(id,true);
  assert.equal(obj[0],'O');
  writeFileSync(dir+'/'+id,obj);
}
await t.line('LOGOFF');
