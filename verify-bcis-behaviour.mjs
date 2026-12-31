import assert from 'node:assert/strict';
import {Terminal} from './docs/terminal.js';
import {boot,command,save,source} from './archive/newcli/test-disc.mjs';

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
  // Graham's student DOTCO and the later recollection of .PROG differ.
  // Keep an explicit alias distinct from an implicit RUN.
  command(u,'IMP(HELLO,PROG)','Compiled PROG\n');
  command(u,'R(PROG)',' 55\n');
  command(u,'.PROG','.PROG NOT VALID\n');
  command(u,'.DEF(PROG,R)');
  command(u,'.PROG(PROG)',' 55\n');
  command(u,'.CLEAR');
  command(u,'$FULL');
  command(u,'.PROG','.PROG NOT VALID\n');
  command(u,'RUN(PROG)',' 55\n');
  command(u,'$QUICK');
  command(u,'IMP(MYLIST,MINE)','Compiled MINE\n');
  command(u,'LIST(HELLO)',hello);
  command(u,'OPTION(?)','BRACKETS\nQUICKSEARCH\n');
  command(u,'OPTION(NOBRACKETS,FULLSEARCH)');
  command(u,'OPTION(UNKNOWN)','Invalid option\n');
  command(u,'OPTION(BRACKETS,UNKNOWN)','Invalid option\n');
  command(u,'OPTION(?)','BRACKETS\nQUICKSEARCH\n');
  command(u,'ECHO(Mix)','[Mix]\n');
  s=boot(save(s,u));
  u=await s.login('GUEST1');
  const b=await s.login('GUEST2');
  command(b,'OPTION(?)','BRACKETS\nQUICKSEARCH\n');
  command(b,'ECHO(Mix)','[Mix]\n');
  command(b,'QUIT');
  s.close('GUEST2');
  command(u,'ECHO Mix','[Mix]\n');
  command(u,'OPTION ?','NOBRACKETS\nFULLSEARCH\n');
  command(u,'LIST HELLO','USER LIST HELLO\n');
  command(u,'OPTION BRACKETS');
  command(u,'OPTION QUICKSEARCH');
  command(u,'OPTION ?','NOBRACKETS\nFULLSEARCH\n');
  command(u,'ECHO Mix','[Mix]\n');
  s=boot(save(s,u));
  u=await s.login('GUEST1');
  command(u,'ECHO(Mix)','[Mix]\n');
  command(u,'OPTION(?)','BRACKETS\nQUICKSEARCH\n');
  command(u,'LIST(HELLO)',hello);
  const listing=command(u,'FLIST',/FLOBJ\n/);
  const names=listing.trimEnd().split('\n');
  assert.deepEqual(names,[...names].sort());
  assert.ok(!names.some(n=>n.startsWith('SS#')));
  assert.deepEqual(command(u,'FLIST(,V)',/HELLO/).trim().split(/\s+/),names);
  command(u,'FLIST(FLFILE)');
  command(u,'FLIST(FLFILE)','File already exists\n');
  s=boot(save(s,u));
  u=await s.login('GUEST1');
  command(u,'LIST(FLFILE)',listing);
  save(s,u);
  console.log('Case, next-login delimiters, two accounts, FLIST output and three remounts passed');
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
  const illegal='ILLEGAL CALL ON ROUTINE NOWHERE\n\nMONITOR ENTERED FROM IMPS \n\n'+
    'ENTERED FROM LINE 5 OF BLOCK STARTING AT LINE 1\nI = 1\n\n\n';
  for(const [id,type,i,result] of [
    ['DYN0','DYNAMIC',0,'DONE\n'],
    ['EXT0','EXTERNAL',0,'Unsatisfied reference NOWHERE\nDONE\n'],
    ['EXT1','EXTERNAL',1,'Unsatisfied reference NOWHERE\n'+illegal],
    ['DYN1','DYNAMIC',1,illegal]
  ]) {
    source(u,id,['%BEGIN','%'+type+'ROUTINESPEC NOWHERE','%INTEGER I',
      'I='+i,'NOWHERE %IF I=1','PRINTSTRING("DONE")','NEWLINE','%ENDOFPROGRAM']);
    command(u,'IMP('+id+',DYNO)','Compiled DYNO\n');
    command(u,'R(DYNO)',result);
    if(i===1) {
      command(u,'RUN(DYNO)',result);
      command(u,'IMP(HELLO,AFTER)','Compiled AFTER\n');
      command(u,'R(AFTER)',' 55\n');
    }
  }
  // Satisfy the failed dynamic call without rebuilding the caller or logging out.
  source(u,'PROVIDE',['%EXTERNALROUTINE NOWHERE','PRINTSTRING("HERE")','NEWLINE','%END','%ENDOFFILE']);
  command(u,'IMP(PROVIDE,SUPPLY)','Compiled SUPPLY\n');
  command(u,'R(DYNO)','HERE\nDONE\n');
  command(u,'REMOVEFILE(SUPPLY)');
  command(u,'R(DYNO)',illegal);
  command(u,'QUIT');
  s.close('GUEST1');
  console.log('Automatic replacement, failed compile and unresolved calls passed');
}

await options();
await maintenance();

await import('./verify-command-pressure.mjs');
