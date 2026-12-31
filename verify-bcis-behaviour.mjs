// Exercise the actual disc embedded in the two-terminal page.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {Terminal} from './docs/terminal.js';
import {DiscMachine} from './archive/toal78/disc.mjs';
import {indexPage,descriptor} from './archive/toal78/index78.mjs';
import {timePage} from './docs/core.js';

const html=readFileSync('docs/libraries.html','utf8');
const disc=gunzipSync(Buffer.from(html.split("atob('").at(-1).split("'")[0],'base64'));
const boot=(raw=disc)=>new DiscMachine(raw.slice(),{libraries:true});
function command(u,line,expected='') {
  const r=u.enter(line);
  assert.equal(r.waiting,line!=='QUIT',line);
  if(expected instanceof RegExp)assert.match(r.message,expected,line);
  else assert.equal(r.message,expected,line);
  return r.message;
}
function save(s,u) {
  command(u,'QUIT');
  s.close('GUEST1');
  return s.image();
}
function source(u,file,lines) {
  command(u,'NEW('+file+')');
  for(const line of lines)command(u,line);
  command(u,'.END',file+' saved\n');
}

async function options() {
  let s=boot();
  const t=new Terminal(JSON.stringify([['#SYS','V'+s.systemImage]]),false,s,'GUEST1','8.5');
  await t.line('guest1');
  assert.equal(await t.line('demo'),'INVALID PASSWORD');
  await t.line('gUeSt1');
  assert.match(await t.line('DEMO'),/PROCESS STARTED/);
  s=boot();
  let u=await s.login('GUEST1');
  command(u,'echo(Mix)',' echo NOT VALID\n');
  command(u,'LIST(hello)','File not found - hello\n');
  const hello=command(u,'LIST(HELLO)',/^%BEGIN/);
  command(u,'$SHIFT');
  command(u,'echo(Mix)','[MIX]\n');
  command(u,'list(hello)',hello);
  command(u,'$NOSHIFT');
  command(u,'OPTION(?)','BRACKETS\n');
  command(u,'OPTION(NOBRACKETS)');
  command(u,'OPTION(UNKNOWN)','Invalid option\n');
  command(u,'OPTION(?)','NOBRACKETS\n');
  command(u,'ECHO(Mix)','[Mix]\n');
  s=boot(save(s,u));
  u=await s.login('GUEST1');
  const b=await s.login('GUEST2');
  command(b,'OPTION(?)','BRACKETS\n');
  command(b,'ECHO(Mix)','[Mix]\n');
  command(b,'QUIT');
  s.close('GUEST2');
  command(u,'ECHO Mix','[Mix]\n');
  command(u,'OPTION ?','NOBRACKETS\n');
  command(u,'OPTION BRACKETS');
  command(u,'ECHO Mix','[Mix]\n');
  s=boot(save(s,u));
  u=await s.login('GUEST1');
  command(u,'ECHO(Mix)','[Mix]\n');
  command(u,'OPTION(?)','BRACKETS\n');
  save(s,u);
  console.log('Case, next-login delimiters, two accounts and two remounts passed');
}

async function maintenance() {
  const s=boot(),u=await s.login('GUEST1');
  source(u,'MiXeD',['%BEGIN','%ENDOFPROGRAM']);
  command(u,'LIST(MiXeD)','%BEGIN\n%ENDOFPROGRAM\n');
  command(u,'LIST(MIXED)','File not found - MIXED\n');
  command(u,'USERLIB(WORK)','USERLIB WORK\n');
  command(u,'IMP(DEMOX,TESTER)','Compiled TESTER\n');
  command(u,'LIBANAL','TESTER MYTEST\n');
  command(u,'IMP(HELLO,TESTER)','Compiled TESTER\n');
  command(u,'LIBANAL');
  command(u,'IMP(DEMOX,TESTER)','Compiled TESTER\n');
  source(u,'ERR',['%BEGIN','BOGUS = 3','%ENDOFPROGRAM']);
  command(u,'IMP(ERR,TESTER)',/FAULT 16/);
  command(u,'LIBANAL');
  for(const [id,type,i,result] of [
    ['DYN0','DYNAMIC',0,'DONE\n'],
    ['EXT0','EXTERNAL',0,'Unsatisfied reference NOWHERE\nDONE\n'],
    ['DYN1','DYNAMIC',1,'Illegal call on routine NOWHERE']
  ]) {
    source(u,id,['%BEGIN','%'+type+'ROUTINESPEC NOWHERE','%INTEGER I',
      'I='+i,'NOWHERE %IF I=1','PRINTSTRING("DONE")','NEWLINE','%ENDOFPROGRAM']);
    command(u,'IMP('+id+',DYNO)','Compiled DYNO\n');
    const r=u.enter('R(DYNO)');
    assert.equal(r.message,result);
    assert.equal(r.waiting,i===0);
  }
  console.log('Automatic replacement, failed compile and unresolved calls passed');
}

await options();
await maintenance();

async function retention() {
  const publisher=boot(),owner=await publisher.login('GUEST1');
  command(owner,'USERLIB(MATH)','USERLIB MATH\n');
  source(owner,'FLS',readFileSync('archive/newcli/flist.imp','ascii').trim().split('\n'));
  command(owner,'IMP(FLS,FLO)','Compiled FLO\n');
  command(owner,'LIBANAL','TESTO MYTEST\nFLO FLIST\n');
  const raw=save(publisher,owner);
  const page=indexPage(raw,0),p=descriptor(page,'FLO');
  assert.ok(p);
  const block=new DataView(page.buffer,page.byteOffset).getUint16(p+22)*4096;
  const s=boot(raw),a=await s.login('GUEST1'),b=await s.login('GUEST2');
  const view=new DataView(s.cpu.memory.buffer);
  const readers=()=>s.cpu.memory[s.indexFrames+p+12];
  for(const u of [a,b]){
    command(u,'USERLIB(LOCAL)','USERLIB LOCAL\n');
    command(u,'APPENDLIB(GUEST1.MATH)');
  }
  let retained;
  for(const u of [a,b,a,b]){
    const before=s.store.frame(block),reads=s.store.reads;
    let code;
    u.director.process.trace=pc=>{
      if(code || (pc>>>16)<222 || (pc>>>16)>228 || readers()!==1)return;
      const frame=(view.getUint32(timePage(pc>>>12))&4095)<<12;
      if(frame===s.store.frame(block))code=frame;
    };
    const names=command(u,'FLIST',/HELLO\n/).trimEnd().split('\n');
    u.director.process.trace=undefined;
    assert.deepEqual(names,[...names].sort());
    assert.equal(names.includes('FLO'),u===a);
    assert.ok(code);
    assert.equal(readers(),0);
    assert.equal(before,retained);
    assert.equal(s.store.reads-reads,retained===undefined?1:0);
    retained??=code;
    assert.equal(code,retained);
    assert.equal(s.store.frame(block),retained);
    console.log({user:u===a?1:2,before,code,after:s.store.frame(block),reads:s.store.reads-reads});
  }
}
await retention();
