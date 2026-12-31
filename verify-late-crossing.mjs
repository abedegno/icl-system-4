// Force the complete BCIS module into segment 33 on an isolated pack.
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {stage} from './archive/newcli/stage.mjs';
import {DiscMachine} from './archive/toal78/disc.mjs';
import {command,save} from './archive/newcli/test-disc.mjs';
import {indexPage,descriptor} from './archive/toal78/index78.mjs';
const dir='build/late-sysgen/';
const raw=readFileSync(dir+'installed-kit-base.disc');
const cold=d=>new DiscMachine(d,{libraries:true,wide:true});
stage(raw,'BCIS',s=>s.replace(" ->DONE %UNLESS INTEGER(INTEGER(G+28)+INTEGER(G+12))=X'C2C2C2C2'",()=>readFileSync('archive/newcli/find-block.imp','ascii')));
stage(raw,'PACK',s=>s.replace('CODE=10485760','CODE=14024704')
 .replace(" ->FAIL %IF PC+Q+INTEGER(W+20)>X'210000'",` %IF MODNO=7 %START
  ->FAIL %IF PC>X'210000'
  %WHILE PC<X'210000' %CYCLE
   INTEGER(CODE+PC-X'200010')=0
   PC=PC+4
  %REPEAT
 %FINISH
 ->FAIL %IF PC+Q+INTEGER(W+20)>X'21FFF8'`));
const m=cold(raw),a=await m.login('GUEST1');
command(a,'#SETBASE(NEXTBASE)','BASEFILE SET TO NEXTBASE\n');
const s=cold(save(m,a)),b=await s.login('GUEST1');
command(b,'.CPULIMIT(10,0)');
command(b,'PARM(NODIAG)');
command(b,'USERLIB(BUILD)','USERLIB BUILD\n');
command(b,'IMP(BCIS,BCIO)','Compiled BCIO\n');
command(b,'IMP(PACK,PACKO)','Compiled PACKO\n');
command(b,'USERLIB(SS#LIB)','USERLIB \n');
command(b,'R(RETO)',' 0\n');
command(b,'LINK(AGAIN)','Linked LASTBASE\n');
command(b,'#SETBASE(LASTBASE)','BASEFILE SET TO LASTBASE\n');
const d=Buffer.from(save(s,b)),p=indexPage(d,0),at=p.readUInt16BE(descriptor(p,'LASTBASE')+22)*4096;
console.log('Size, GLA, linkage',d.readUInt32BE(at),d.readUInt32BE(at+8),d.readUInt32BE(at+12));
assert.ok(d.readUInt32BE(at+8)>65536);
writeFileSync(dir+'cross.disc',d);
const t=cold(d),u=await t.login('GUEST1');
let hits=0;
u.director.process.trace=pc=>{if(pc>=0x210000 && pc<0x200000+d.readUInt32BE(at+8))hits++};
command(u,'#LISTSFI',/LASTBASE/);
command(u,'IMP(HELLO,ANSWER)','Compiled ANSWER\n');
command(u,'R(ANSWER)',' 55\n');
assert.ok(hits>0);
console.log('Instructions executed in segment 33',hits);
