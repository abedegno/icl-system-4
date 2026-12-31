// The two guest processes share the disc shipped on the Libraries page.
import assert from 'node:assert/strict';
import {boot,command,source} from './archive/newcli/test-disc.mjs';

import {indexPage,descriptor,name} from './archive/toal78/index78.mjs';

const site=boot();
const page=indexPage(site.disc,0);
const slot=descriptor(page,'TOALBASE');
assert.ok(slot);
const offset=Buffer.from(page).readUInt16BE(slot+22)*4096;
const base=Buffer.from(site.disc.subarray(offset,offset+65536));
const end=base.readUInt32BE(0),table=base.readUInt32BE(12);
assert.ok(16<table && table<end && end<=65536);
const exports=new Map();
for(let h=base.readUInt32BE(table+4);h;h=base.readUInt32BE(table+h)){
  assert.ok(h>=32 && table+h+32<=end && !exports.has(h));
  exports.set(h,name(base,table+h+20));
}
const entries=new Set(exports.values());
for(const id of ['OBEYFILE','WAIT475','COMB475','LINK475','USERLIB'])assert.ok(entries.has(id),id);
for(const id of ['MOD475','MODIFY','RR','WATCH','S#PDIAG'])assert.ok(!entries.has(id),id);
console.log('Resident entries checked, BASEFILE bytes',end,'free',65536-end);

const a=await site.login('GUEST1'),b=await site.login('GUEST2');
for (const u of [a,b]) {
  source(u,'SUSPEND',['%BEGIN','%INTEGER X','X=17','%MONITOR','X=X+1',
    'WRITE(X,1)','NEWLINE','%ENDOFPROGRAM']);
  command(u,'IMP(SUSPEND,TESTO)','Compiled TESTO\n');
}
command(a,'WATCH(ON)');
assert.equal(a.enter('R(TESTO)').prompt,'MON:');
command(b,'R(TESTO)',/X = 17\s+18\n$/);
command(b,'WATCH(ON)');
assert.equal(b.enter('R(TESTO)').prompt,'MON:');
command(a,'WRITE(MON_X,3)','  17\n');
command(a,'MON_UNKNOWN=9','Unavailable\n');
command(a,'MON_X=2147483648','Unavailable\n');
command(a,'MON_X=42');
command(b,'WRITE(MON_X,3)','  17\n');
command(b,'MON_X=-8');
command(b,'$RESUME',/X =-8\s+-7\n$/);
command(a,'$RESUME',/X = 42\s+43\n$/);
command(a,'WATCH(OFF)');
command(a,'R(TESTO)',/X = 17\s+18\n$/);
console.log('Two suspended IMP stacks edited and resumed independently');

source(a,'VALUES',['%BEGIN','%INTEGER EMPTY','%REAL R,Z','%LONGREAL D',
  'R=-2','D=123.5','Z=0','%MONITOR','%ENDOFPROGRAM']);
command(a,'IMP(VALUES,TESTO)','Compiled TESTO\n');
command(a,'BRIEF(Y)');
command(a,'R(TESTO)',/D = 1\.23500000000000@  2\nZ = 0\.0000000@-99\nR =-2\.0000000@  0\nEMPTY = \?\n/);
command(a,'BRIEF');
command(a,'R(TESTO)',/EMPTY = NOT ASSIGNED/);
source(a,'DEPTH',['%BEGIN','%ROUTINE NEST(%INTEGER V)',
  '%IF V<6 %THEN NEST(V+1) %ELSE %MONITOR','%END','NEST(1)','%ENDOFPROGRAM']);
command(a,'IMP(DEPTH,TESTO)','Compiled TESTO\n');
const trace=command(a,'R(TESTO)',/ENTERED FROM/);
assert.deepEqual([...trace.matchAll(/V = (\d+)/g)].map(m=>m[0]),
  ['V = 6','V = 5','V = 4','V = 3','V = 2','V = 1']);
console.log('Real and long real output, BRIEF and six recursive calls passed');

source(a,'INNER',['ECHO(FOUR)','OBEYFILE(INNER)']);
source(a,'MIDDLE',['OBEYFILE(INNER,.LP14)','ECHO(THREE)']);
source(a,'MORE',['OBEYFILE(MIDDLE)','ECHO(TWO)']);
source(a,'BATCH',['$DEF(LONGWORD,A)','.DEF(SHOW,ECHO)','.SHOW(LONGWORD)',
  'OBEYFILE(MORE)','$CLEAR','.CLEAR','ECHO(ONE)']);
command(a,'OBEYFILE(BATCH)','[A]\n[FOUR]\nOBEYFILE nesting limit\n[THREE]\n[TWO]\n[ONE]\n');
command(a,'OBEYFILE(MISSING)','OBEYFILE failed\n');
command(a,'OBEYFILE(BATCH,.LP14)','OBEYFILE(file[,output])\n');
command(a,'ECHO(LONGWORD)','[LONGWORD]\n');
source(a,'DIALOG',['MODIFY(PROBEO,OTHER)','CLOSE']);
command(a,'OBEYFILE(DIALOG)','Linked OTHER\n');
for(const [line,prompt] of [['MODIFY(PROBEO,CHANGED)','Operation:'],
  ['RENAME','Proc ent pair:'],['ECHO,REPLY','Proc ent pair:'],['.END','Operation:']])
  assert.equal(a.enter(line).prompt,prompt);
command(a,'CLOSE','Linked CHANGED\n');
command(a,'ECHO(OK)','[OK]\n');
console.log('Four command files, aliases, macros, error recovery and loaded MODIFY passed');

source(a,'NEST',['ECHO(NEST)']);
source(a,'REPORT',['ECHO(START)','OBEYFILE(NEST,.LP14)','NOWHERE','ECHO(END)']);
command(a,'OBEYFILE(REPORT,RESULT)');
const result='[START]\n[NEST]\nCannot load\n[END]\n';
command(a,'LIST(RESULT)',result);
command(a,'OBEYFILE(REPORT,RESULT)','OBEYFILE failed\n');
command(a,'LIST(RESULT)',result);
command(a,'OBEYFILE(MISSING,ABSENT)','OBEYFILE failed\n');
command(a,'LIST(ABSENT)','File not found - ABSENT\n');
source(a,'CALLJOB',['%BEGIN','%EXTERNALROUTINESPEC OBEYFILE(%STRING(63) S)',
  'OBEYFILE("NEST")','PRINTSTRING("RETURN")','NEWLINE','%ENDOFPROGRAM']);
command(a,'IMP(CALLJOB,JO)','Compiled JO\n');
command(a,'R(JO)','RETURN\n[NEST]\n');
console.log('OBEYFILE redirected output, preserved existing files and accepted an IMP request');
source(a,'BUILD',['ECHO(START)','IMP(HELLO,HIO)','R(HIO)','ECHO(END)']);
const batch='[START]\nCompiled HIO\n 55\n[END]\n';
command(a,'OBEYFILE(BUILD)',batch);
command(a,'OBEYFILE(BUILD,LOG)');
command(a,'LIST(LOG)',batch);
console.log('Terminal and saved command output agree across compilation');
