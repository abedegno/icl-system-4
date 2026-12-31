import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {DiscMachine} from './archive/toal78/disc.mjs';
import {command,source,save} from './archive/newcli/test-disc.mjs';
import {stage} from './archive/newcli/stage.mjs';
const dir='build/late-sysgen/';
const read=id=>readFileSync(id,'latin1');
const cold=(d,offline=false)=>new DiscMachine(d,{wide:true,libraries:true,maintenance:offline,outputRdu:offline});
async function provision(){
 const m=cold(readFileSync(dir+'installed.disc')),u=await m.login('GUEST1');
 const ids=['DIRS','SUPERS','BOOTS'];
 for(const id of [...ids,'RDUJOB'])source(u,id,['! SOURCE']);
 const d=Buffer.from(save(m,u));
 for(const id of ids)stage(d,id,()=> ' PRINT OFF\n'+read('docs/'+id.toLowerCase()+'.txt'));
 const sy=read('docs/sysgens.txt'),r=stage(d,'RGEN',()=>undefined);
 const scatter=sy.slice(sy.indexOf('%cycle p=1100000'),sy.indexOf('integer(dir-4)=4')).replace('integer(p-4)','integer(p+12)').replace('q=dir-147532-16384','q=238<<16');
 assert.ok(scatter.includes('copy(q+7416'));
 const job=r.slice(0,r.indexOf('WIN=128<<16')).replace('%INTEGER I,J,K,','%INTEGER P,Q,I,J,K,')
  .replace('->FAIL %UNLESS ERROR=0 %AND SIZE=LEN','WRITE(ERROR,1)\n WRITE(SIZE,1)\n NEWLINE\n ->FAIL %UNLESS ERROR=0 %AND 16<=SIZE<=8208')+
  read('archive/newcli/makerdu.imp').replace('! INCLUDE SCATTER',()=>scatter);
 stage(d,'RDUJOB',()=>job);
 writeFileSync(dir+'rdu-kit.disc',d);
}
async function generate(input,output,rebuild=false){
 const m=cold(input,true),u=await m.login('GUEST1');
 command(u,'.CPULIMIT(10,0)');
 command(u,'PARM(NODIAG)');
 if(rebuild){
  for(const spec of ['CGEN,CGO','BASEFS,BASEFO','RGEN,RGO']){
   command(u,'IMP('+spec+')','Compiled '+spec.split(',')[1]+'\n');
  }
  command(u,'R(RGO)',/915Installed #PERM\n$/);
  console.log('Rebuilt runtime');
  command(u,'R(CGO)',/113648\nInstalled #IMP918\n/);
  console.log('Rebuilt compiler');
 }
 command(u,'IMP(RDUJOB,RDUO)','Compiled RDUO\n');
 console.log('Built installer');
 const r=u.enter('R(RDUO)');
 console.log(r.message.slice(-750));

 assert.equal(r.message,' 0 6332\n 0 4844\n 0 8208\nOutput RDU ready\n');
 save(m,u);
 const pack=Buffer.from(m.mountOutput());
 const diffs=[];
 for(let i=0;i<7*65536;i++)if((i<16384||i>=65536)&&pack[i]!==input[i])diffs.push(i);
 console.log('Changed',diffs.length,diffs.slice(0,25).map(i=>[i,input[i],pack[i]]));
 assert.equal(diffs.length,0);
 const n=cold(pack),a=await n.login('GUEST1');
 assert.equal(n.systemReads.length,9);
 command(a,'#LISTSFI',/LASTBASE/);
 command(a,'IMP(HELLO,ANSWER)','Compiled ANSWER\n');
 command(a,'R(ANSWER)',' 55\n');
 writeFileSync(dir+output+'.disc',pack);
 console.log('Cold start and HELLO passed');
 return pack;
}
if(!process.argv.includes('--resume'))await provision();
const result=await generate(readFileSync(dir+'rdu-kit.disc'),'rdu1',process.argv.includes('--full'));
await generate(result,'rdu2');
