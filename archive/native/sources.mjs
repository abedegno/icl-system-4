import {readFileSync,existsSync,mkdirSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

const root='https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/';
const dir='build/continuity/native/';
const witnesses={
 irout27s:['ercs07/emas-2900','4eb5fcd80c2f0cf7f99b6671ea10e6a530b67833406e4031524b2e8e3188d4eb'],
 fortsys:['ercs07/emas-2900','b784c9aae8749b5e5a665eb15421f16f9cc5698b5256b58f3fd50ce2de09dd27'],
 impalgs_makeal50:['ercc07/emas-2900','ad8d184f60b497b2737fdd1f6240aad9c58ab4b0719f3338c2ee8eeac87aa5cd'],
 impalgs_makeal51:['ercc07/emas-2900','ae4cb0c1643442710f9f56fbcb3c4d2e415528fe8948910c55cc6a7b06750d32'],
 impalgs_makeal60:['ercc07/emas-2900','088f8fbd6290bd7f1345c3fb857a61597e6ed60943884f89a8358fe2466dada1']
};
function read(name){
 const [account,hash]=witnesses[name];
 const url=root+account+'/'+name+'.txt',path=dir+name+'.txt';
 const fetch=!existsSync(path)&&process.argv.includes('--fetch');
 const bytes=fetch?execFileSync('curl',['-fsSL','--max-time','45',url]):readFileSync(path);
 assert.equal(createHash('sha256').update(bytes).digest('hex'),hash,url);
 if(fetch){
  mkdirSync(dir,{recursive:true});
  writeFileSync(path,bytes,{flag:'wx'});
 }
 return bytes.toString('latin1');
}
for(const release of [50,51,60]){
 const deck=read('impalgs_makeal'+release);
 assert.ok(deck.startsWith('EDIT NRALG0'+(release===60?8:6)+'S,ALGOL'+release+'S'));
 assert.ok(deck.includes('IMP ALGOL'+release+'S,ALGOL'+release+'X,.LP,.OUT'));
 assert.equal(deck.includes('!QIN'),release!==60);
 assert.equal(deck.includes('!QOUT'),release!==60);
}
assert.match(read('fortsys'),/ICL9HE/);
export const ir=read('irout27s');
