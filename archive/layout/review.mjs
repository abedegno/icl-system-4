// Compile only. Keep the two unrelated MODEL entry points in separate runs.
import {compileArchive} from '../../docs/imp-self.js';
import {readFileSync,existsSync,mkdirSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {dir} from './decks.mjs';
const student='sm/EMAS/ecsc03/emas-a/';
const users='os/emas/users/';
const cache='build/fep78/archweb/';
mkdirSync(dir,{recursive:true});
for(const [id,path,hash,expected] of [
  ['models',student,'db53ee2bc2e7f72c857bcadfa54cb083ca007f7ed43d74fb9003b0a9b667b816',395],
  ['queues',student,'1ca337ec936ac9ab261ccadabaddda2fb494c45e9a0dad301f62d87931735ae2',570],
  ['imcasss',users+'ecsc04/','6c56744cb80da440f3ced939c375b505b702e440d6411f95931d29c9630f6afc',435],
  ['dcapas',users+'ecsc04/','3fc5c1b1048c5bf38ab633e1e4d9a4f67b6b4bc179f0b347207ae40175d66d7f',2077],
  ['gamefpd_fullgame',users+'ecslib/emas-2900/','d42d567d463e04de2a4d95b604cd1cec0a5cfe6909355e85625f119df66d4085',833]
]){
  const file=(path===student?dir+'/review-':cache+path.slice(users.length))+id+'.txt';
  const url='https://gtoal.com/history.dcs.ed.ac.uk/archive/'+path+id+'.txt';
  const fetch=!existsSync(file)&&process.argv.includes('--fetch');
  const bytes=fetch?execFileSync('curl',['-fsS','--max-time','45',url]):readFileSync(file);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),hash,id);
  if(fetch){
    mkdirSync(file.slice(0,file.lastIndexOf('/')),{recursive:true});
    writeFileSync(file,bytes,{flag:'wx'});
  }
  const result=compileArchive(bytes,0x810000);
  assert.equal(result.count,expected,id);
  console.log(id,result.count);
}
