import {readFileSync,writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {studentImports} from './toal78.mjs';
import {checkDisc,descriptor,indexPage} from './archive/toal78/index78.mjs';
import assert from 'node:assert/strict';

const pack=readFileSync('build/toal78/pdp16/installed.disc');
checkDisc(pack,['CSDEPT','GUEST2']);
for(const file of ['PDP16LIB','PO0','PO1','PO2','PO3','PO4','PO5']){
  assert.ok(descriptor(indexPage(pack,0),file));
  assert.equal(descriptor(indexPage(pack,1),file),0);
}
assert.ok(descriptor(indexPage(pack,1),'APENDIX2'));
for(const id of ['OBJECT','CHART','WIRE','DUMP']) assert.equal(descriptor(indexPage(pack,1),id),0);
const {imports}=studentImports('disc','archive/toal78/disc.mjs');
imports.entry='data:text/javascript;base64,'+readFileSync('archive/pdp16/worker.mjs').toString('base64');
const html=readFileSync('archive/pdp16/terminal.html','utf8')
  .replace('MODULE_DATA',()=>JSON.stringify(imports))
  .replace('PACK_DATA',()=>gzipSync(pack).toString('base64'))
  .replace('PACK_SIZE',String(pack.length));
writeFileSync('docs/pdp16.html',html);
