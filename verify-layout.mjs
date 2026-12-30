import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {dir,decks} from './archive/layout/decks.mjs';
const f=decks();
if(!process.argv.includes('--outputs')){
  execFileSync(process.execPath,['archive/layout/single.mjs'],{stdio:'inherit'});
  for(const job of ['h','j','first','rest','reduce','iskimp'])
    execFileSync(process.execPath,['archive/layout/run.mjs',job],{stdio:'inherit'});
}
const bytes=id=>readFileSync(dir+'/'+id);
const read=id=>bytes(id+'.txt').toString('latin1');
const digest=b=>createHash('sha256').update(b).digest('hex');
// These pin local output only. Compare separately with the historical copies.
for(const [name,hash] of Object.entries({
  HDOC:'8ef903c96fa03571164f5f12985799e6991dff2fa7b3cedb2069ed440bb6f6ab',
  JDOC:'9ffa0c995d353ae98cbe785c77f7eab3dc7e2fe68e003a7cfc054aadb3673059',
  PART1:'87814651973366f71c208ecce21279b26443be64f9e36b48caa656a71ccc9954',
  PART2:'ba0d1df2c1df90f1044827218a75febf6e4cb17a84fedf18a076879d9adcd5b9'
})) assert.equal(digest(bytes(name+'.txt')),hash,name);
const sheets=id=>read(id).split('\f').filter(s=>s.trim());
const words=s=>s.replaceAll('_','').trim().split(/\s+/);
for(const [id,key,count] of [['HDOC','lpd_hlaydoc',7],['JDOC','lpd_jlaydoc',13]]){
  assert.equal(sheets(id).length,count);
  assert.deepEqual(words(read(id)),words(f[key]));
  console.log(id,count,'pages, all text tokens agree after removing underscores and splitting on whitespace');
}
assert.ok(f.lpd_jlaydoc==='\n'+read('JDOC').replace(
  '__________                        _\r\rparameters.',
  '__________                        __________\r\rparameters.'));
const pages=[...sheets('PART1'),...sheets('PART2')];
assert.equal(sheets('PART1').length,40);
assert.equal(pages.length,84);
assert.match(pages[0],/USERS GUIDE TO A PDP.16 DESIGN AID/);
assert.match(pages.at(-1),/FLO/);
for(let i=3;i<84;i++) assert.equal(pages[i].trimEnd().split('\n').at(-1).trim(),String(i-2));
console.log('PDP-16 guide, three front pages and continuous printed pages 1 through 81');
const july=bytes('ARTHMANS.jul');
assert.equal(digest(july),'9d5ceb6ffaa25045b0ee0d164ca6a2d64a7fdc1fc5134df4b71138389303ec0b');
const split=read('PART1').slice(0,read('PART1').lastIndexOf('\f'))+read('PART2');
const lines=july.toString('ascii').split('\n');
const other=split.split('\n');
assert.equal(lines.length,other.length);
assert.equal(lines.filter((line,i)=>line!==other[i]).length,8);
assert.deepEqual(lines.map(l=>l.replace(/ +/g,' ')),other.map(l=>l.replace(/ +/g,' ')));
console.log('July single run and QLS two-part run agree except for spacing on eight lines');
function tables(text){
  return ['MAIN','SUB','LITERAL'].map(name=>{
    const [,first,last,values]=text.match(new RegExp('ARRAY S?'+name+'\\((\\d+): *(\\d+)\\) = %C([\\s\\d,-]+)'));
    const a=values.match(/-?\d+/g).map(Number);
    assert.equal(a.length,+last-first+1);
    return a;
  });
}
for(const report of ['SRPT','ARPT','ALRPT'])assert.match(read(report),/REDUCTION SUCCESSFUL/);
assert.deepEqual(tables(read('ATBL')).map(a=>a.length),[171,475,357]);
assert.deepEqual(tables(read('ALTBL')),tables(f.pdp16pd_arthur));
assert.deepEqual(tables(read('STBL')),tables(f.pdp16pd_mynewsam));
console.log('REDUCE matches 1023 ARTHUR values with the inferred production and 853 SAM values without changes');
const instructions=Array.from(read('ILIST').matchAll(/^ *[0-9A-F]+ +([0-9A-F]{4,8}) +[A-Z]/gm),m=>m[1]).join('');
const code=bytes('ICODE.bin');
assert.equal(code.length,56);
assert.equal(code.subarray(20).toString('hex'),instructions.toLowerCase());
console.log('ISKIMP generated 36 bytes matching the Interdata listing');
