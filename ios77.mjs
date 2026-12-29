// Recompile the 26 January 1977 ECSC03 listings with the surviving IMP 9/18.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {compileArchive} from './docs/imp-self.js';
import {sourceLines} from './ecsc03-listing.mjs';

const listings={
  ios:['34568c7643c6d7877b795fda661d4b7b11ee11e5724c3939bd7c22657b81596b',
    'e456e4bdf3840fd42e9f2fe16cab9e3c023939446e9530cd85e2fbc845dd60d3',992,24008,1640,1760,3576],
  servs:['7725a47ca23a49d1f6dceb9315d0a7f3d38b91172a5d0192332097ba44931164',
    'e36275d1242c5c75edb03db3dd6df3b40f80f83dae6d002d2e8e2689ce1f0239',949,26624,1280,1480,144],
  convs:['e725ea87220d057835556279c7b147e6302c9e985a7523117202bed679d62d05',
    'c9e51e06e8a357b92f7d46bfab230a3213f572b36b77085923039e280f4806e4',425,10712,328,792,2000],
};
const hash=b=>createHash('sha256').update(b).digest('hex');

export function build77(root,output) {
  const result=[];
  if(output) mkdirSync(output,{recursive:true});
  for(const [id,[original,digest,count,code,data,tables,local]] of Object.entries(listings)) {
    const bytes=readFileSync('archive/ecsc03-1977/'+id+'.imp');
    assert.equal(hash(bytes),digest,id);
    if(root) {
      const raw=readFileSync(join(root,'savssl_'+id.slice(0,-1)+'.txt'));
      assert.equal(hash(raw),original,id);
      const listing=raw.toString('latin1');
      assert.match(listing,/PARM\(OPT\)/);
      const rows=sourceLines(listing).map(line=>{
        const indent=line.match(/^ */)[0].length;
        return line.slice(Math.min(indent,Math.max(0,line.length-72))).trimEnd();
      });
      assert.equal(bytes.toString('latin1'),rows.join('\n')+'\n',id);
    }
    const object=compileArchive(bytes,0x810000);
    assert.deepEqual(object.sections.map(s=>s.length),[code,data,0,tables,local],id);
    assert.equal(object.count,count,id);
    assert.deepEqual(sourceLines(object.log).map(s=>s.trim()),
      bytes.toString('latin1').trimEnd().split('\n').map(s=>s.trim()),id);
    if(output) {
      writeFileSync(join(output,id+'.lis'),object.log,'latin1');
      // Same local connected-file layout as verify-load475.mjs. Keep
      // the compiler's external data definitions and references (14/15).
      const header=Buffer.alloc(24);
      object.sections.forEach((s,i)=>header.writeUInt32BE(s.length,4*i));
      header.writeUInt32BE(object.links.length,20);
      writeFileSync(join(output,id+'.o'),Buffer.concat([header,...object.sections,object.linkRecords]));
    }
    console.log(id.toUpperCase(),count,'statements,',code,'code bytes');
    result.push({...object,id});
  }
  return result;
}
if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url)
  build77(process.argv[2],'build/ios77');
