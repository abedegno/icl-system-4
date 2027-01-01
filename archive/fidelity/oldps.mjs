import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const dir='build/fidelity/';
mkdirSync(dir,{recursive:true});
function get(file,hash){
 const path=dir+file+'.txt';
 if(file.startsWith('emas-2900/'))mkdirSync(dir+'emas-2900',{recursive:true});
 const url='https://history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/'+file.replace(/^parent_/,'')+'.txt';
 const fetch=!existsSync(path)&&process.argv.includes('--fetch');
 const b=fetch?execFileSync('curl',['-fsS','--max-time','45',url]):readFileSync(path);
 assert.equal(createHash('sha256').update(b).digest('hex'),hash);
 if(fetch)writeFileSync(path,b,{flag:'wx'});
 return b;
}
export const legacy={
 generator:process.argv.includes('--impalgs')?get('emas-2900/impalgs_oldps','d546673cd94f8c435b3c29ecf4c67b9dca1eebac2dfafaff1a2f4d229727d292'):get('trimp_oldps','a154b8fdbf969148c9e39fcbd84aec734369fa79db2d8ddb699a2ea2076dc68b'),
 input:get('parent_s4algps','2d6c9498fd23c923da0cbfb4dcd4753b84ec29a040cae696779fa37ab8ad18eb').toString('latin1')
};
export function compare(director){
 for(const key of ['EARLY','ERPT','LATER','LRPT']){
  const text=director.read(key).slice(1);
  console.log(key,text.length);
  writeFileSync(dir+(process.argv.includes('--impalgs')?'impalgs-':'')+key,text);
 }
 verify();
}

export function decode(text){
 const fields=text.match(/CLETT\(0:\s*(\d+)\)\s*=([\s\S]*?)%CONSTINTEGERARRAY SYMBOL\(1300:\s*(\d+)\)\s*=([\s\S]*?)%CONSTINTEGER SS=\s*(\d+)/);
 assert.ok(fields);
 const numbers=s=>s.trim().replace(/;$/,'').split(',').map(Number);
 const literals=numbers(fields[2]),symbols=numbers(fields[4]);
 assert.equal(literals.length,Number(fields[1])+1);
 assert.equal(symbols.length,Number(fields[3])-1299);
 assert.ok(literals.every(n=>Number.isInteger(n)&&n>=0&&n<=255)&&symbols.every(Number.isInteger));
 return {literals,symbols,entry:Number(fields[5])};
}
export function verify(){
 const reference=['parent_alg00s','parent_alg01s'].map((f,i)=>decode(get(f,[
  'ff4e5d2ace1f0feff73e2e7d24251e612404d29c3391deb4be7dbfd120235789',
  '3cbf10d6ad7350e4f309dd5618af04b2db8efc96b72b52cca4aa04418a73a28b'
 ][i]).toString('latin1')));
 assert.deepEqual(reference[0],reference[1]);
 const prefix=process.argv.includes('--impalgs')?'impalgs-':'';
 for(const [name,report] of [['EARLY','ERPT'],['LATER','LRPT']]){
  const result=decode(readFileSync(dir+prefix+name,'latin1'));
  assert.deepEqual(result,decode(readFileSync(dir+prefix+report,'latin1')));
  const dimensions=[result.literals.length,result.symbols.length,result.entry];
  assert.deepEqual(dimensions,[name==='EARLY'?257:253,713,1929]);
  console.log(name,...dimensions);
  if(name==='LATER')assert.deepEqual(result,reference[0]);
  else assert.notDeepEqual(result,reference[0]);
 }
}
