import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs';
import {dirname} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

const rows=readFileSync('arch475.tsv','utf8').split('\n');
export function group(name){
 const row=rows.find(l=>l.startsWith(name+'\t')).split('\t');
 const urls=row.at(-2).split(';');
 assert.equal(urls.length,Number(row[8]));
 return urls.map((url,i)=>{
   const path='build/fep78/archweb/'+url.split('/users/')[1];
   const missing=!existsSync(path)&&process.argv.includes('--fetch');
   const bytes=missing?execFileSync('curl',['-fsS','--max-time','45',url]):readFileSync(path);
   assert.equal(createHash('sha256').update(bytes).digest('hex'),row.at(-1).split(';')[i],url);
   if(missing){
     mkdirSync(dirname(path),{recursive:true});
     writeFileSync(path,bytes,{flag:'wx'});
   }
   return [url.split('/').pop(),bytes];
 });
}
export const single=name=>group(name)[0][1].toString('latin1');
