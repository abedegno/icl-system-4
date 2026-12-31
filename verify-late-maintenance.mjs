// Provision source once, then drive subsequent generations by terminal only.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {DiscMachine} from './archive/toal78/disc.mjs';
import {command,source,save} from './archive/newcli/test-disc.mjs';
import {residue} from './verify-late-glap.mjs';
import {gaps,switchBytes} from './verify-late-gaps.mjs';
import {stage} from './archive/newcli/stage.mjs';
const dir='build/late-sysgen/';
const load=id=>readFileSync(dir+id+'.disc');
const write=(id,d)=>writeFileSync(dir+id+'.disc',d);
const cold=(d,maintenance=false)=>new DiscMachine(d,{libraries:true,wide:true,maintenance});
async function factory(){
 const m=cold(load('wide2-tools')),u=await m.login('GUEST1');
 const read=f=>readFileSync(f,'latin1');
 const src=read('docs/imp918s.txt'),sy=read('docs/sysgens.txt');
 const files={BASEFS:read('docs/basefs.txt'),MINPERMS:' PRINT OFF\n'+read('docs/minperms.txt'),PERMRTS:' PRINT OFF\n'+read('docs/permrts.txt'),CGEN:'',RGEN:''};
 for(let i=0;i<7;i++)files['IP'+i]=src.slice(i*60000,(i+1)*60000);
 for(const id in files)source(u,id,['! PLACEHOLDER']);
 const raw=Buffer.from(save(m,u));
 const text=id=>stage(raw,id,()=>undefined);
 const pack=text('PACK'),module=text('SRC1');
 const part=(s,a,b)=>{
  const i=s.indexOf(a),j=s.indexOf(b,i+1);
  assert.ok(i>=0 && j>i,a);
  return s.slice(i,j);
 };
 const routines=[part(module,'%ROUTINE SERVICE','%ROUTINE SEND'),
  part(module,'%ROUTINE CALL918','%EXTERNALROUTINE IMP\n'),
  ...['SRC2','SRC3','SRC4'].map(text)].join('\n').replaceAll('%ENDOFFILE','').replaceAll('%EXTERNALROUTINE','%ROUTINE').replaceAll('39<<16','200<<16');
 const driver=read('archive/newcli/recompile.imp');
 files.CGEN=driver.replace(part(driver,'N=INTEGER(INTEGER(1356))','BAD:\n'),()=>read('archive/newcli/install918.imp'))
   .replace('GETPART("SRC"','GETPART("IP"').replace('! INCLUDE ROUTINES',()=>routines);
 files.RGEN=read('archive/newcli/installperm.imp')
  .replace('! INCLUDE SLOT',()=>part(sy,'%integerfn slot','%routine entry')+part(sy,'%integerfn buildbase','! Local two-segment'))
  .replace('! INCLUDE PORT',()=>part(sy,'%cycle i=0,1,3\n k=0','! CALLO is'))
  .replace('! INCLUDE ASSEMBLE',()=>part(pack,'%ROUTINE ASSEMBLE(','! RECONSTRUCTED READER').replace('NAMES=127','NAMES=511').replace('REFS=1024','REFS=2048'))
  .replace('! INCLUDE SERVICE',()=>part(read('archive/toal78/pack.imp'),'%INTEGERFN SERVICE(','%ROUTINE ENTRY('));
 for(const [id,value] of Object.entries(files))stage(raw,id,()=>value);
 write('factory',raw);
}
async function generate(id,next){
 const m=cold(load(id),true);
 await assert.rejects(m.login('GUEST2'),/Maintenance/);
 const u=await m.login('GUEST1');
 command(u,'.CPULIMIT(10,0)');
 command(u,'PARM(NODIAG)');
 for(const spec of ['CGEN,CGO','BASEFS,BASEFO','RGEN,RGO']){
   console.log(spec);
   command(u,'IMP('+spec+')','Compiled '+spec.split(',')[1]+'\n');
 }
 command(u,'R(RGO)',/90D[\s\S]*911[\s\S]*915Installed #PERM\n$/);
 console.log('Running #IMP918');
 command(u,'R(CGO)',/113648\nInstalled #IMP918\n/);
 const d=Buffer.from(save(m,u));
 verify(load(id),d,id==='installed');
 write(next,d);
 const s=cold(d),v=await s.login('GUEST1');
 command(v,'IMP(HELLO,ANSWER)','Compiled ANSWER\n');
 command(v,'R(ANSWER)',' 55\n');
}

function verify(ref,d,repeat){
 const allowed=new Set();
 if(!repeat){
   for(const off of residue)allowed.add(213184+8720+3424+4+320+off);
   for(const off of [...gaps,...switchBytes])allowed.add(294080+off);
   // ASSS skips alignment at +1438. SYSGENS copies fixed-length
   // records that have unused bytes after each counted name.
   for(const start of [16,8720,16912,25104]){
     allowed.add(213184+start+1438);
     allowed.add(213184+start+1439);
   }
   for(const j of [0,1,2,3,6]){
     const p=213184+16+8704+3424+4+464+24*j+12;
     assert.ok(d[p]>0 && d[p]<=8);
     for(let k=d[p]+1;k<12;k++)allowed.add(p+k);
   }
 }
 let count=0;
 for(let i=65536;i<7*65536;i++){
   if(d[i]===ref[i])continue;
   assert.ok(allowed.has(i),'Unexpected change in disc byte '+i);
   count++;
 }
 console.log(repeat?'Second generation':'First generation',count,'changed system bytes');
}
if(process.argv[2]==='check'){
 verify(load('factory'),load('installed'),false);
 verify(load('installed'),load('reinstalled'),true);
}else{
 if(!process.argv[2])await factory();
 if(process.argv[2]!=='again')await generate('factory','installed');
 await generate('installed','reinstalled');
}
