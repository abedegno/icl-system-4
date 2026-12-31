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
function run(expected,observe=false,division='zero') {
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
    if(message.includes('DIVIDE ERROR')){
      const frame=Buffer.from(d.get(2458112,16));
      const dump=Buffer.from(d.get(frame.readUInt32BE(8),104));
      assert.equal(dump.readUInt32BE(0),104);
      assert.equal(dump.readUInt32BE(52),frame.readUInt32BE(4));
      const counter=dump.readUInt32BE(4);
      const at=(counter&0xffffff)-(counter>>>30)*2;
      assert.ok(hits.has(at),'Saved counter must identify an executed instruction');
      const [op,rr]=d.get(at,2);
      if(division==='real')assert.ok([0x2d,0x3d,0x6d,0x7d].includes(op));
      else {
        assert.ok(op===0x1d || op===0x5d,'Expected DR or D');
        if(op===0x1d)assert.equal(dump.readInt32BE(8+4*(rr&15)),division==='overflow'?-1:0);
      }
    }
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
// Force a real integer divide inside INNER. Check the 218 dump against
// the instructions actually executed by this process.
program('DIVTEST','ANSWER=ANSWER//(ARG-35)');
const divided=run(/MONITOR ENTERED FROM IMPS\s+DIVIDE ERROR\nENTERED/,true);
assert.match(divided,/LINE 13 OF RT\/FN\/MAP INNER[\s\S]*ANSWER = 42[\s\S]*ARG = 35[\s\S]*LINE 18 OF BLOCK[\s\S]*TOTAL = 35/);
assert.doesNotMatch(divided,/AFTER|ILLEGAL CALL/);
run(divided,true);
console.log(divided);
// Weight 104 also covers quotient overflow and floating division.
source(u,'OVER',['%BEGIN','%INTEGER I,J',"I=X'80000000'",'J=-1','I=I//J','%ENDOFPROGRAM']);
command(u,'IMP(OVER,TESTO)','Compiled TESTO\n');
run(/DIVIDE ERROR\nENTERED FROM LINE 5[\s\S]*J =-1\nI =-2147483648/,true,'overflow');
source(u,'FLOAT',['%BEGIN','%REAL R','R=0','R=42/R','%ENDOFPROGRAM']);
command(u,'IMP(FLOAT,TESTO)','Compiled TESTO\n');
run(/DIVIDE ERROR\nENTERED FROM LINE 4[\s\S]*R = \[real output unavailable\]/,true,'real');
command(u,'PARM(NODIAG)');
command(u,'IMP(DIVTEST,TESTO)','Compiled TESTO\n');
run('\nSIGNAL WEIGHT 104\n');
command(u,'IMP(BROKEN,TESTO)','Compiled TESTO\n');
run('ILLEGAL CALL ON ROUTINE NOWHERE\n');
command(u,'PARM');
command(u,'IMP(BROKEN,TESTO)','Compiled TESTO\n');
run(failure);
command(u,'IMP(HELLO,GOOD)','Compiled GOOD\n');
command(u,'R(GOOD)',' 55\n');
command(u,'QUIT');
s.close('GUEST1');
console.log('Nested variables, hardware divides, repeated failure, MONITORSTOP, MONITOR, NODIAG and recovery passed');
