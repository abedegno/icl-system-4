import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {sources,sample} from './sources.mjs';
import {libraryPack} from '../newcli/build-share.mjs';
import {DiscMachine} from '../toal78/disc.mjs';
import {descriptor,indexPage} from '../toal78/index78.mjs';

const dir=process.argv.includes('--regenerate')?'build/toal78/regenerated':'build/toal78/pdp16';
const archive=sources(process.argv.slice(2).find(x=>x!=='--regenerate')??'build/fep78/archweb/ecslib/emas-2900');
const image=JSON.parse(readFileSync('build/toal78/pdp16/image.json'));
const ownerOnly=Array.from({length:6},(_,i)=>'PO'+i);
const accounts=['CSDEPT','GUEST2'];
for(const k of ownerOnly) image.files.push([k,readFileSync(dir+'/'+k,'ascii')]);
image.files.push(['APENDIX2','S'+sample(archive.pdp16pd_appendix)]);
const pack=await libraryPack(image,{accounts,ownerOnly});
const site=new DiscMachine(pack,{libraries:true,accounts});
const owner=await site.login('CSDEPT');
function cmd(line,expected=''){
 const r=owner.enter(line);
 console.log(line,r.message);
 if(expected!==null) assert.equal(r.message,expected);
 return r;
}
cmd('USERLIB(PDP16LIB)','USERLIB PDP16LIB\n');
for(const k of ownerOnly) cmd('INSERTFILE('+k+')');
const index=cmd('LIBANAL',null).message;
for(const symbol of ['ARTHUR','FLO','WOMBLE','PDPDUMP','REDUCE','SAM'])
 assert.ok(index.split(/\s+/).includes(symbol),symbol);
cmd('PERMITLIB(PDP16LIB)');
cmd('QUIT');
site.close('CSDEPT');
const disc=site.image();
for(const file of [...ownerOnly,'PDP16LIB']) {
 assert.ok(descriptor(indexPage(disc,0),file));
 assert.equal(descriptor(indexPage(disc,1),file),0);
}
writeFileSync(dir+'/installed.disc',disc);
