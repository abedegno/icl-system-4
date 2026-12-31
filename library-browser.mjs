import {readFileSync,writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {studentImports} from './toal78.mjs';
import {checkDisc} from './archive/toal78/index78.mjs';

const file='build/toal78/libraries.disc';
const pack=readFileSync(file);
checkDisc(pack);
const {imports}=studentImports('disc','archive/toal78/disc.mjs');
imports.tcp='data:text/javascript;base64,'+readFileSync('archive/toal78/tcp78.mjs').toString('base64');
imports.entry='data:text/javascript;base64,'+
  readFileSync('archive/newcli/library-worker.mjs').toString('base64');
const html=readFileSync('archive/newcli/libraries.html','utf8')
  .replace('PACK_SIZE',String(pack.length))
  .replace('PACK_DATA',()=>gzipSync(pack).toString('base64'))
  .replace('MODULE_DATA',()=>JSON.stringify(imports));
writeFileSync('docs/libraries.html',html);
