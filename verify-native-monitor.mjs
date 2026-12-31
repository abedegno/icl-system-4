// Recover the procedure addresses from an independent compilation of the
// hash-checked IMPIS member. The actual object is built by the disc guest.
import assert from 'node:assert/strict';
import {imp8Sources} from './imp8.mjs';
import {compileArchive} from './docs/imp-self.js';
import {boot,command,source} from './archive/newcli/test-disc.mjs';

const pdiags=compileArchive(imp8Sources().get('pdiags'),0x81007c);
const text=Buffer.from(pdiags.sections[0]);
const entry=name=>pdiags.links.find(l=>l.kind===11 && l.name===name).offset;
const master=entry('S#PDIAG'),frames=entry('S#INDIAG');
const s=boot(),u=await s.login('GUEST1');
const trace=/MONITOR ENTERED FROM IMPS[ \n]+ENTERED FROM LINE 13 OF RT\/FN\/MAP INNER STARTING AT LINE 4\nTEXT = 'EDIN'\nEMPTY = NOT ASSIGNED\nANSWER = 42\nSMALL =-3\nB = 9\nARG = 35\n\nENTERED FROM LINE 18 OF BLOCK STARTING AT LINE 1\nTOTAL = 35\n/;
function run(expected,observe=false) {
  const hits=new Set();
  const d=u.director;
  if(observe)d.process.trace=pc=>{
    if(pc>=(180<<16) && pc<(220<<16))hits.add(pc);
  };
  const message=command(u,'R(TESTO)',expected);
  if(observe){
    d.process.trace=undefined;
    const match=[...hits].find(pc=>hits.has(pc-master+frames) &&
      Buffer.from(d.get(pc,24)).equals(text.subarray(master,master+24)));
    assert.ok(match,'Expected execution of both PDIAG and INDIAGS');
    assert.deepEqual(Buffer.from(d.get(match-master,text.length)),text);
    console.log('Executed PDIAG and INDIAGS from the archived',text.length,'byte text section');
  }
  return message;
}
function program(file,statement) {
  source(u,file,['%BEGIN','%DYNAMICROUTINESPEC NOWHERE','%INTEGER TOTAL',
    '%ROUTINE INNER(%INTEGER ARG)','%BYTEINTEGER B','%SHORTINTEGER SMALL',
    '%INTEGER ANSWER,EMPTY','%STRING(8) TEXT','ANSWER=ARG+7','TEXT="EDIN"',
    'B=9','SMALL=-3',statement,'PRINTSTRING("AFTER")','NEWLINE','%END',
    'TOTAL=35','INNER(TOTAL)','%ENDOFPROGRAM']);
  command(u,'IMP('+file+',TESTO)','Compiled TESTO\n');
}
program('BROKEN','NOWHERE');
const failure=run(trace,true);
assert.ok(failure.startsWith('ILLEGAL CALL ON ROUTINE NOWHERE\n'));
assert.doesNotMatch(failure,/AFTER/);
run(failure);
console.log(failure);
program('STOPTEST','%MONITORSTOP');
const stop=run(trace,true);
assert.doesNotMatch(stop,/AFTER|ILLEGAL CALL/);
program('RESUME','%MONITOR');
assert.match(run(trace),/AFTER\n$/);
command(u,'PARM(NODIAG)');
command(u,'IMP(BROKEN,TESTO)','Compiled TESTO\n');
run('ILLEGAL CALL ON ROUTINE NOWHERE\n');
command(u,'PARM');
command(u,'IMP(BROKEN,TESTO)','Compiled TESTO\n');
run(failure);
command(u,'IMP(HELLO,GOOD)','Compiled GOOD\n');
command(u,'R(GOOD)',' 55\n');
command(u,'QUIT');
s.close('GUEST1');
console.log('Nested variables, repeated failure, MONITORSTOP, MONITOR, NODIAG and recovery passed');
