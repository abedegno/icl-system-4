import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {dir,decks,objects,inputs,inferredGrammar} from './decks.mjs';
import {libraryPack} from '../newcli/build-share.mjs';
import {DiscMachine} from '../toal78/disc.mjs';
import {descriptor,indexPage} from '../toal78/index78.mjs';

const f=decks();
const image=JSON.parse(readFileSync(dir+'/image.json'));
const ownerOnly=Object.keys(objects);
const accounts=['CSDEPT','GUEST2'];
for(const k of ownerOnly)image.files.push([k,readFileSync(dir+'/'+k,'ascii')]);
for(const [k,name] of Object.entries(inputs))image.files.push([k,'S'+f[name]]);
// Documented page controls only. Keep ARTHMANS byte-for-byte as well.
for(const [id,parameter] of [['FIRST','FINISH=40'],['REST','START=41']])
  image.files.push([id,'S$A '+parameter+'\n'+f.pdp16pd_arthmans]);
image.files.push(['ARTHALT','S'+inferredGrammar(f.pdp16pd_arthps)]);
image.files.push(['TINY','S%BEGIN\n%INTEGER I\nI=3\n%ENDOFPROGRAM\n']);
const site=new DiscMachine(await libraryPack(image,{accounts,ownerOnly}),{libraries:true,accounts});
const owner=await site.login('CSDEPT');
function cmd(line,expected=''){
  const r=owner.enter(line);
  console.log(line,r.message);
  if(expected!==null)assert.equal(r.message,expected);
  return r;
}
// DEPTFILE names LAYOLIB and ISKMPLIB. Keep duplicate LAYOUT exports
// in private comparison libraries, since HLAYOUTS exports LAYOUT too.
const libraries={HLIB:['HOBJ'],PLIB:['POBJ'],LAYOLIB:['QOBJ'],ISKMPLIB:['ISKOBJ'],REDLIB:['REDOBJ']};
for(const [lib,files] of Object.entries(libraries)){
  cmd('USERLIB('+lib+')','USERLIB '+lib+'\n');
  for(const file of files)cmd('INSERTFILE('+file+')');
  const symbol=lib==='ISKMPLIB'?'ISKIMP':lib==='REDLIB'?'REDUCE':'LAYOUT';
  assert.ok(cmd('LIBANAL',null).message.split(/\s+/).includes(symbol));
  cmd('PERMITLIB('+lib+')');
}
cmd('QUIT');
site.close('CSDEPT');
const disc=site.image();
for(const file of [...ownerOnly,...Object.keys(libraries)]){
  assert.ok(descriptor(indexPage(disc,0),file));
  assert.equal(descriptor(indexPage(disc,1),file),0);
}
writeFileSync(dir+'/installed.disc',disc);
