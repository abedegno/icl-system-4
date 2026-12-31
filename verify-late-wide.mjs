// Build an experimental 32-page subsystem with the running 16-page seed.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {boot,command,save} from './archive/newcli/test-disc.mjs';
import {DiscMachine} from './archive/toal78/disc.mjs';
import {indexPage,descriptor,segment} from './archive/toal78/index78.mjs';
import {stage} from './archive/newcli/stage.mjs';
const dir='build/late-sysgen/';
mkdirSync(dir,{recursive:true});
const cold=disc=>new DiscMachine(disc,{libraries:true,wide:true});
const raw=Buffer.from(boot().disc);
const change=(id,f)=>stage(raw,id,f);
function move(text){
  return text.replaceAll("X'00210002'","X'00800002'").replaceAll('33<<16','128<<16').replaceAll('BYTEINTEGER(PARM+17)=33','BYTEINTEGER(PARM+17)=128')
    .replaceAll('REQUEST(169,33,','REQUEST(169,128,').replaceAll('WIN=2162688','WIN=8388608');
}
function pack(t){
  return t.replace('INTEGER(1060)=16 %IF OP=162','INTEGER(1060)=32 %IF OP=162')
    .replaceAll('FILE+65528','FILE+131064')
    .replace('L=REF\n->FAIL','L=REF\nL=FILE+65536 %IF L<FILE+65536\n->FAIL');
}
const recipe=['SRC6,MOD6','BCIS,BCIO','SRC1,MOD1','PACK,PACKO','SRC0,MOD0','SRC2,MOD2','SRC3,MOD3','SRC4,MOD4','SRC5,MOD5','JOIN,JOINO'];
async function build(){
  change('SRC1',move);
  change('SRC6',s=>move(s)
    .replace('%EXTERNALROUTINE OBEYFILE(','%EXTERNALROUTINE PUSH475(')
    .replace('%INTEGERFN RECORD475\n','%INTEGERFN RECORD475(%INTEGER BASEDEPTH)\n')
    .replace('%WHILE DEPTH475>0','%WHILE DEPTH475>BASEDEPTH')
    .replace(' DEPTH475=0\n F=1',' DEPTH475=BASEDEPTH\n F=1')
    .replace('FIN:\n %IF REDIR475#0','FIN:\n %IF BASEDEPTH=0 %AND REDIR475#0')
    .replace('RECORD475#0','RECORD475(0)#0')
    .replace('%EXTERNALROUTINE WAIT475(',()=>readFileSync('archive/newcli/obey-call.imp','ascii')+'%EXTERNALROUTINE WAIT475('));
  change('BCIS',s=>move(s).replace(' %IF ID#"" %THEN RESIDENT',' ID="PUSH475" %IF VERB="OBEYFILE"\n  %IF ID#"" %THEN RESIDENT').replace("L<=X'210000'","L<=X'220000'"));
  change('PACK',s=>pack(s)
    .replace(' WIN=33<<16',' WIN=33<<16\n WIN=128<<16 %IF STRING(1052)="NEXTBASE"')
    .replace('WIN=(33<<16) %AND','WIN#(32<<16) %AND'));
  for(const id of ['LIBSRC','FLSRC','JOIN'])change(id,move);
  const m=boot(raw),u=await m.login('GUEST1');
  command(u,'.CPULIMIT(5,0)');
  command(u,'USERLIB(BUILD)','USERLIB BUILD\n');
  command(u,'PARM(NODIAG)');
  for(const spec of recipe){
    command(u,'IMP('+spec+')','Compiled '+spec.split(',')[1]+'\n');
    console.log(spec);
  }
  command(u,'USERLIB(SS#LIB)','USERLIB \n');

  writeFileSync(dir+'prelink.disc',save(m,u));
  const next=boot(readFileSync(dir+'prelink.disc')),n=await next.login('GUEST1');
  command(n,'LINK(RELINK)','Linked NEXTBASE\n');
  command(n,'#SETBASE(NEXTBASE)','BASEFILE SET TO NEXTBASE\n');
  const d=save(next,n);
  writeFileSync(dir+'wide.disc',d);
  return d;
}
const disc=process.argv.includes('--resume')?readFileSync(dir+'wide.disc'):await build();
const page=Buffer.from(indexPage(disc,0)),slot=descriptor(page,'NEXTBASE');
assert.equal(page.readUInt16BE(slot+18),32);
const start=page.readUInt16BE(slot+22)*4096,extra=page.readUInt16BE(slot+16)*4096;
const body=Buffer.concat([disc.subarray(start,start+segment),disc.subarray(extra,extra+segment-8)]);
console.log(start,extra,body.readUInt32BE(0),body.readUInt32BE(12));
assert.ok(body.readUInt32BE(12)>=segment);
assert.equal(body.readUInt32BE(body.readUInt32BE(12)),6);
const m=cold(disc),u=await m.login('GUEST1');
command(u,'#LISTSFI',/NEXTBASE/);
command(u,'PARM');
command(u,'IMP(HELLO,ANSWER)','Compiled ANSWER\n');
command(u,'R(ANSWER)',' 55\n');
console.log('Wide cold boot and IMP passed');
const second=cold(save(m,u)),v=await second.login('GUEST1');
command(v,'.CPULIMIT(5,0)');
command(v,'USERLIB(BUILD)','USERLIB BUILD\n');
command(v,'PARM(NODIAG)');
for(const spec of recipe){
  command(v,'IMP('+spec+')','Compiled '+spec.split(',')[1]+'\n');
  console.log(spec);
}
command(v,'USERLIB(SS#LIB)','USERLIB \n');
command(v,'LINK(AGAIN)','Linked LASTBASE\n');
command(v,'#SETBASE(LASTBASE)','BASEFILE SET TO LASTBASE\n');
const done=save(second,v);
writeFileSync(dir+'wide2.disc',done);
const last=Buffer.from(indexPage(done,0)),h=descriptor(last,'LASTBASE');
assert.equal(last.readUInt16BE(h+18),32);
const at=last.readUInt16BE(h+22)*4096,tail=last.readUInt16BE(h+16)*4096;
const result=Buffer.concat([done.subarray(at,at+segment),done.subarray(tail,tail+segment-8)]);
assert.equal(body.compare(result,0,body.readUInt32BE(),0,body.readUInt32BE()),0);
const reboot=cold(done),w=await reboot.login('GUEST1');
command(w,'#LISTSFI',/LASTBASE/);
command(w,'R(ANSWER)',' 55\n');
console.log('Second wide BASEFILE identical and executable');
