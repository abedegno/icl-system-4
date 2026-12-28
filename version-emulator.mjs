// Give each static import a URL that changes when its dependency tree changes.
// This keeps Pages from mixing a cached machine with a newer compiler.
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
const versions=new Map();
function version(file){
  if(versions.has(file))return versions.get(file);
  const path=new URL('docs/'+file,import.meta.url);
  const original=readFileSync(path,'utf8');
  const content=file.endsWith('.js')
    ? original.replace(/(from ['"]\.\/)([\w-]+\.js)(?:\?v=\w+)?(?=['"])/g,
        (_,lead,name)=>lead+version(name))
    : original.replace(/((?:src|href)=["'])([\w-]+\.(?:js|css))(?:\?v=\w+)?(?=["'])/g,
        (_,lead,name)=>lead+version(name));
  if(content!==original)writeFileSync(path,content);
  const url=file+'?v='+createHash('sha256').update(content).digest('hex').slice(0,12);
  versions.set(file,url);
  return url;
}
version('index.html');
version('emulator.html');
version('ipl.html');
version('paged.html');
version('console.html');
version('terminal.html');
version('shared475.html');
version('recovery.html');
version('multi.html');
version('control.html');
version('729.html');
version('tape.html');
version('edinburgh.html');
version('skimp.html');
version('skimp-mk2.html');
version('basefiles.html');
version('imp11.html');
for (const file of ['sum.imp','sum.bin','sum.lst']) {
  const from = new URL('examples/imp11/' + file, import.meta.url);
  writeFileSync(new URL('docs/imp11/' + file, import.meta.url), readFileSync(from));
}
