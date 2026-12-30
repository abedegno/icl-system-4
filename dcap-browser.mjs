import {readFileSync,writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {studentImports} from './toal78.mjs';
import {checkDisc,descriptor,indexPage} from './archive/toal78/index78.mjs';
import assert from 'node:assert/strict';
const root='build/toal78/dcap/';
const pack=readFileSync(root+'installed.disc');
checkDisc(pack,['ECSC04','GUEST2']);
for(const id of ['PPSPOOL','DCAPA','DESIGN','GEOM','MATH']){
 assert.ok(descriptor(indexPage(pack,0),id));
 assert.equal(descriptor(indexPage(pack,1),id),0);
}
assert.ok(descriptor(indexPage(pack,1),'DEMULT'));
for(const id of ['LISTING','DATA','TAPE','DCAPLIST','DCAPFILE','DCAPTAPE','DCAPWORK','CIRCUIT','PPJOB','PPROWS'])
 assert.equal(descriptor(indexPage(pack,1),id),0);
const read=name=>readFileSync('archive/dcap/'+name,'utf8');
const {imports}=studentImports('disc','archive/toal78/disc.mjs');
imports.entry='data:text/javascript;base64,'+Buffer.from(read('worker.mjs')).toString('base64');
const html=read('terminal.html')
 .replace('DECODER',()=>read('decode.mjs'))
 .replace('PANEL',()=>read('panel.mjs'))
 .replace('SOURCE_DATA',()=>JSON.stringify(readFileSync(root+'DEMULT','ascii')).replaceAll('<','\\u003c'))
 .replace('MODULE_DATA',()=>JSON.stringify(imports))
 .replace('PACK_SIZE',String(pack.length))
 .replace('PACK_DATA',()=>gzipSync(pack).toString('base64'));
writeFileSync('docs/dcap-terminal.html',html);
