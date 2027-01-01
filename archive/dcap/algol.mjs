import {single} from './sources.mjs';
import {mkdirSync} from 'node:fs';
import {distribution,libraryPack} from '../newcli/build-share.mjs';
import {adapt} from '../layout/adapt.mjs';
import {compileArchive} from '../../docs/imp-self.js';
import {residentTerminal} from '../../docs/shared-run.js';
import {StudentMachine} from '../toal78/machine.mjs';
import {DiscMachine} from '../toal78/disc.mjs';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const dir='build/toal78/dcap/';
mkdirSync(dir,{recursive:true});
const stem='https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/';
const src=dir+'psprog2s.txt';
if(!existsSync(src)&&process.argv.includes('--fetch'))writeFileSync(src,execFileSync('curl',['-fsS',stem+'impalgs_psprog2s.txt']));
const b=readFileSync(src);
assert.equal(createHash('sha256').update(b).digest('hex'),'608e880cb8eed803651f38705e827acca1987c364bdc1657c9a152d904b496ec');
const old=process.argv.includes('--oldps');
const {legacy,compare}=old?await import('../fidelity/oldps.mjs'):{};
const result=compileArchive(old?legacy.generator:b,0x810000);
console.log(result.count);
const {bci}=JSON.parse(readFileSync('docs/shared475.json'));
const t=residentTerminal(new StudentMachine(16,'GUEST1.TOALBASE'),bci,'GUEST1',[]);
await t.line('GUEST1');await t.line('DEMO');
t.director.saveObject('GENOBJ',result);
const obj=t.director.read('GENOBJ',true);
await t.line('LOGOFF');
const image=process.argv.includes('--cached')?JSON.parse(readFileSync(dir+'alg.json')):await distribution(image=>{
 adapt(image);
 const loader=image.files.find(([k])=>k==='SRC6');
 loader[1]=loader[1].replace(' %RESULT=N-34 %IF 40<=N<=41',' %RESULT=N-43 %IF 49<=N<=51\n %RESULT=0 %IF N=99');
});
writeFileSync(dir+'alg.json',JSON.stringify(image));
image.files.push(['GENOBJ',obj]);
for(const k of ['S4ALGPS','ALGOLPS5'])image.files.push([k,'S'+single('ERCC07.'+k)]);
const revisions=[4,5,6,7,8,9];
const hashes=['f2facc73887b0f7ed1dc3737e74b5a4301632cf1dfe03d67a141904ff14d1d17',
 '50f1f982998eda4f6507e334e9d84c68636fa19f444797e5587477a6ccb48adb',
 'ee559a84d6250599622564865ec7ca812f35a28ea1231004639498b6119a0a07',
 'c45480198b8a273eb851fd2ab58444039ac6227467eb3532498c6e7fdd94eab4'];
for(const i of revisions.slice(2)){
 const file='algolps'+i+'.txt';
 if(!existsSync(dir+file)&&process.argv.includes('--fetch'))writeFileSync(dir+file,execFileSync('curl',['-fsS',stem+'impalgs_'+file]));
 const bytes=readFileSync(dir+file);
 assert.equal(createHash('sha256').update(bytes).digest('hex'),hashes[i-6]);
 image.files.push(['ALGOLPS'+i,'S'+bytes.toString('latin1')]);
}
if(old)image.files.push(['S4LATER','S'+legacy.input]);
const accounts=['ERCC07','GUEST2'];
const site=new DiscMachine(await libraryPack(image,{accounts}),{accounts,libraries:true});
const u=await site.login('ERCC07');
const commands=old?['OLDPS(S4ALGPS,EARLY,ERPT)','OLDPS(S4LATER,LATER,LRPT)']:revisions.map(i=>'PSPROG2('+(i===4?'S4ALGPS':'ALGOLPS'+i)+',TAB'+i+',REP'+i+')');
for(const line of ['INSERTFILE(GENOBJ)',...commands,'QUIT']){
 const r=u.enter(line); console.log(line,r.message.slice(-250));
 if(commands.includes(line))assert.equal(r.message.trim(),old?'NO ERRORS\n\nWARNING PHRASE NOT USED :NAMELIST':'NO ERRORS');
 else assert.equal(r.message,'');
}
if(old)compare(u.director);
else for(const k of revisions.flatMap(i=>['TAB'+i,'REP'+i])){
 const out=u.director.read(k);console.log(k,out?.length,out?.slice(-72));if(out)writeFileSync(dir+k,out.slice(1));
}
