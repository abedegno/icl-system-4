import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {libraryPack} from '../newcli/build-share.mjs';
import {DiscMachine} from '../toal78/disc.mjs';
const dir='build/toal78/dcap';
const image=JSON.parse(readFileSync(dir+'/image.json'));
const accounts=['ECSC04','GUEST2'];
const ownerOnly=['DCAPA','GEOM','MATH','IMCAS','IMCF','LAYCOM','PPSPOOL'];
const station=process.argv.includes('--station');
if(station)ownerOnly.push('SDVSLINK');
for(const k of ownerOnly){
 let obj=readFileSync(dir+'/'+k,'ascii');
 image.files.push([k,obj]);
}
for(const k of ['DEMULT','IMCS','DOCTEST'])image.files.push([k,'S'+readFileSync(dir+'/'+k,'latin1')]);
image.files.push(['MYLAYY',readFileSync(dir+'/MYLAYY','ascii')]);
const site=new DiscMachine(await libraryPack(image,{accounts,ownerOnly}),{libraries:true,accounts});
const owner=await site.login(accounts[0]);
for(const line of ['USERLIB(DESIGN)',...ownerOnly.map(k=>'INSERTFILE('+k+')'),'LIBANAL','PERMITLIB(DESIGN)','QUIT']){
 const r=owner.enter(line);console.log(line,r.message);
 if(line.startsWith('INSERT')||line.startsWith('PERMIT'))assert.equal(r.message,'');
}
site.close(accounts[0]);
writeFileSync(dir+(station?'/station.disc':'/installed.disc'),site.image());
