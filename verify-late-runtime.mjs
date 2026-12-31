import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {stage} from './archive/newcli/stage.mjs';
import {boot,command,save} from './archive/newcli/test-disc.mjs';
import {indexPage,descriptor} from './archive/toal78/index78.mjs';
const read=f=>readFileSync(f,'latin1');
const raw=readFileSync('build/late-sysgen/permtrial.disc');
const sy=read('docs/sysgens.txt'),pack=read('archive/toal78/pack.imp');
const svc=pack.slice(pack.indexOf('%INTEGERFN SERVICE('),pack.indexOf('%ROUTINE ENTRY('));
const slots=sy.slice(sy.indexOf('%integerfn slot'),sy.indexOf('%routine entry'))+
 sy.slice(sy.indexOf('%integerfn buildbase'),sy.indexOf('! Local two-segment'));
const port=sy.slice(sy.indexOf('%cycle i=0,1,3\n k=0'),sy.indexOf('! CALLO is'));
assert.ok(port.startsWith('%cycle'));
stage(raw,'JOIN',()=>read('docs/basefs.txt'));
stage(raw,'SRC0',()=>read('archive/newcli/perm-build.imp')
 .replace('! INCLUDE SLOT',()=>slots).replace('! INCLUDE SERVICE',()=>svc).replace('! INCLUDE PORT',()=>port));
const s=boot(raw),u=await s.login('GUEST1');
command(u,'PARM(NODIAG)');
command(u,'IMP(JOIN,BASEFO)','Compiled BASEFO\n');
command(u,'IMP(SRC0,RTBUILD)','Compiled RTBUILD\n');
command(u,'R(RTBUILD)','PERM rebuilt\n');
const d=Buffer.from(save(s,u)),page=indexPage(d,0);
const start=page.readUInt16BE(descriptor(page,'REBUILT')+22)*4096;
const dest=65536+24+16384+48+131072+120;
const body=d.subarray(start,start+33296);
// Check the complete image except ASSS literal alignment and bytes after
// counted strings in the eight records of SYSGENS BUILDBASE.
const pad=new Set();
for(const base of [16,8720,16912,25104])for(const i of [1438,1439])pad.add(base+i);
const records=16+8704+3424+4+464;
for(const j of [0,1,2,3,6]){
  const at=records+24*j+12;
  assert.ok(body[at]>0 && body[at]<=8);
  for(let i=body[at]+1;i<12;i++)pad.add(at+i);
}
const diff=[];
for(let i=0;i<body.length;i++)if(body[i]!==d[dest+i])diff.push([i,body[i],d[dest+i]]);
assert.deepEqual(diff.filter(([i])=>!pad.has(i)),[]);
console.log('Runtime differences in alignment and record padding',diff.map(([i])=>i));
d.set(body,dest);
const cold=boot(d),v=await cold.login('GUEST1');
command(v,'IMP(HELLO,PROOF)','Compiled PROOF\n');
command(v,'R(PROOF)',' 55\n');
writeFileSync('build/late-sysgen/runtime.disc',d);
console.log('Cold boot and IMP with guest-built #PERM passed');
