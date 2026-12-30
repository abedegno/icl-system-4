import {compileArchive} from '../../docs/imp-self.js';
import {sources,experimentalSAM} from './sources.mjs';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {residentTerminal} from '../../docs/shared-run.js';
import {StudentMachine} from '../toal78/machine.mjs';
import assert from 'node:assert/strict';

import {regenerate} from '../layout/regenerate.mjs';
const rebuild=process.argv.includes('--regenerate');
const dir=rebuild?'build/toal78/regenerated':'build/toal78/pdp16';
mkdirSync(dir,{recursive:true});
const f=sources(process.argv.slice(2).find(x=>x!=='--regenerate')??'build/fep78/archweb/ecslib/emas-2900');
// Preserve the failure as evidence. Stop and re-evaluate the variant if it changes.
for(const key of ['newsims','pdp16pd_mynewsam']) {
  assert.throws(()=>compileArchive(Buffer.from(f[key]),0x810000),
    e=>/FAULT 29 .*DATABUS/.test(e.log),key);
}
const names=['arthur','graph16s','womble','pdpdumps','reduces','mynewsam'];
const counts=[1515,576,858,180,358,2207];
const {bci}=JSON.parse(readFileSync('docs/shared475.json'));
const t=residentTerminal(new StudentMachine(16,'GUEST1.TOALBASE'),bci,'GUEST1',[]);
await t.line('GUEST1');
await t.line('DEMO');
for(const [i,name] of names.entries()){
  const id='PO'+i;
  const original=f['pdp16pd_'+name];
  const src=rebuild && (i===0||i===5)?regenerate(name,original):original;
  const deck=name==='mynewsam'?experimentalSAM(src):src;
  assert.equal(Buffer.byteLength(deck),deck.length,'Expected ASCII');
  const result=compileArchive(Buffer.from(deck),0x810000);
  assert.equal(result.count,counts[i],name);
  console.log(name,result.count);
  t.director.saveObject(id,result);
  const obj=t.director.read(id,true);
  assert.equal(obj[0],'O');
  if(rebuild)assert.ok(obj===readFileSync('build/toal78/pdp16/'+id,'ascii'),id+' object differs');
  writeFileSync(dir+'/'+id,obj);
}
await t.line('LOGOFF');
