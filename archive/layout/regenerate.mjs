// Replace the whole declaration block. SAM's enclosing code uses an S prefix.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
export function regenerate(name,source){
  const sam=name==='mynewsam';
  const id=sam?'STBL':'ALTBL';
  const tables=readFileSync('build/toal78/layout/'+id+'.txt','ascii');
  const block=/%CONSTSHORTINTEGERARRAY S?MAIN\([\s\S]*?(?=%LIST)/;
  const original=source.match(block)[0];
  const generated=tables.match(block)[0].replace(/ARRAY (MAIN|SUB|LITERAL)\(/g,
    (_,s)=>'ARRAY '+(sam?'S':'')+s+'(');
  assert.equal(generated.replace(/\s/g,''),original.replace(/\s/g,''),id);
  return source.replace(block,()=>generated);
}
