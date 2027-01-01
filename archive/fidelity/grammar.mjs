// Run after npm run verify:algol. Compare the entire table and SS, including
// grammars whose dimensions alone cannot distinguish revisions 5 and 6.
import {parse} from '../dcap/tables.mjs';
import {readFileSync,existsSync,mkdirSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {isDeepStrictEqual} from 'node:util';
import assert from 'node:assert/strict';
const dir='build/fidelity/';
mkdirSync(dir,{recursive:true});
const stem='https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/';
const tables=[4,5,6,7,8,9].map(n=>parse(readFileSync('build/toal78/dcap/TAB'+n,'latin1')));
for(const [file,version,hash] of [
 ['nralg06s.txt',6,'93748c467c0b6fefae3599a31d3e9dfd6956d05a108bb9cebdf9e24c3270d748'],
 ['nralg07s.txt',7,'ed863e38b3690c3f15f4e05c83bafa8572eb94e9134d095a86a0f2cf815c18cf'],
 ['algol60s.txt',8,'60ae69e13b6500ce2e1886ca4cf5cbe9fec0caa2ba402cb67c14eb0b2f1c2a06'],
 ['nralg08s.txt',9,'ddf1d91b215913e7dc0b577878646a56a518a797f31b0ecdf99bb4cf522e140e'],
 ['nralg09s.txt',9,'df514ef779d17b0939416e3994f3fe69b976094634e7bdd2adc25ac34fc18b01'],
]){
 const path=dir+file;
 const missing=!existsSync(path)&&process.argv.includes('--fetch');
 const b=missing?execFileSync('curl',['-fsS','--max-time','45',stem+file]):readFileSync(path);
 assert.equal(createHash('sha256').update(b).digest('hex'),hash);
 if(missing)writeFileSync(path,b,{flag:'wx'});
 const text=b.toString('latin1'), table=parse(text);
 const matches=tables.flatMap((t,i)=>isDeepStrictEqual(table,t)?[i+4]:[]);
 assert.deepEqual(matches,[version]);
 const label=text.match(/PRODUCED FROM ALGOLPS\d BY PSPROG2S ON [0-9/]+/)[0];
 assert.ok(label.includes('ALGOLPS'+version));
 console.log(file,label,table.numbers.length,'entries, SS',table.entry);
}
