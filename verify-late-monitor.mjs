import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DiscMachine} from './archive/toal78/disc.mjs';
import {indexPage,descriptor} from './archive/toal78/index78.mjs';
import {command,source,save} from './archive/newcli/test-disc.mjs';
const raw=readFileSync('build/late-sysgen/pair.disc');
for(const kind of ['plain','array','record','both']){
 const s=new DiscMachine(raw,{libraries:true,wide:true}),u=await s.login('GUEST1');
 const rec=['record','both'].includes(kind),arr=['array','both'].includes(kind);
 source(u,'LOCALX',[
  '%BEGIN',
  ...rec?['%RECORDFORMAT F(%INTEGER ITEM)','%RECORD RECVAL(F)']:[],
  ...arr?['%INTEGERARRAY ARRVAL(1:2)']:[],
  '%INTEGER SCALAR',
  ...arr?['ARRVAL(1)=7']:[],
  ...rec?['RECVAL_ITEM=8']:[],
  'SCALAR='+(arr?'ARRVAL(1)':'7')+'+'+(rec?'RECVAL_ITEM':'8'),
  '%MONITOR','%ENDOFPROGRAM'
 ]);
 command(u,'USERLIB(LOCAL)','USERLIB LOCAL\n');
 command(u,'IMP(LOCALX,XO)','Compiled XO\n');
 command(u,'R(XO)',/MONITOR ENTERED[\s\S]*SCALAR = 15\n/);
 const pack=Buffer.from(save(s,u)),page=indexPage(pack,0),p=page.readUInt16BE(descriptor(page,'XO')+22)*4096;
 const at=p-8+pack.readUInt32BE(p);
 const start=p+8+pack.readUInt32BE(at+12);
 const marker=pack.subarray(start,at).indexOf(Buffer.from('c2c2c2c2','hex'));
 assert.equal(marker,arr?16:0);
 console.log(kind,'block offset',marker,'SCALAR = 15');
}
