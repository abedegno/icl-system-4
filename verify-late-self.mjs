import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {DiscMachine} from './archive/toal78/disc.mjs';
import {command,save} from './archive/newcli/test-disc.mjs';
import {stage} from './archive/newcli/stage.mjs';
import {indexPage,descriptor} from './archive/toal78/index78.mjs';
const dir='build/late-sysgen/';
const again=process.argv.includes('--again');
const raw=readFileSync(dir+(again?'rebuilt':'wide')+'.disc');
const read=p=>readFileSync(p,'latin1');
const src=read('docs/imp918s.txt');
const modules=[];
for(let i=0;i<7;i++)stage(raw,'SRC'+i,t=>{
  modules.push(t);
  return src.slice(i*60000,(i+1)*60000);
});
const routines=[modules[1].slice(modules[1].indexOf('%ROUTINE SERVICE'),modules[1].indexOf('%ROUTINE SEND')),
 modules[1].slice(modules[1].indexOf('%ROUTINE CALL918'),modules[1].indexOf('%EXTERNALROUTINE IMP\n')),
 ...modules.slice(2,5)].join('\n').replaceAll('%ENDOFFILE','').replaceAll('%EXTERNALROUTINE','%ROUTINE').replaceAll('39<<16','200<<16');
stage(raw,'PACK',()=>read('archive/newcli/recompile.imp').replace('! INCLUDE ROUTINES',()=>routines));
const boot=d=>new DiscMachine(d,{libraries:true,wide:true});
const s=boot(raw),u=await s.login('GUEST1');
command(u,'.CPULIMIT(10,0)');
command(u,'PARM(NODIAG)');
command(u,'IMP(PACK,DRIVER)','Compiled DRIVER\n');
console.log('Driver compiled');
const reply=u.enter('R(DRIVER)');
console.log(reply);
assert.match(reply.message,/Saved SYS918/);
const disc=Buffer.from(save(s,u));
writeFileSync(dir+(again?'second-compiler':'compiler')+'.disc',disc);
const p=indexPage(disc,0),slot=descriptor(p,'SYS918');
assert.ok(slot);
const at=p.readUInt16BE(slot+22)*4096,end=p.readUInt16BE(slot+16)*4096;
assert.equal(p.readUInt16BE(slot+18),32);
console.log('SYS918 stored in extents beginning at',at,end);
