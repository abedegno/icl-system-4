import {bounded} from '../fidelity/bounds.mjs';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
export function adapt(d){
 const deck=name=>readFileSync(new URL(name+'.imp',import.meta.url),'ascii');
 function splice(key,from,to){
  assert.equal(d[key].split(from).length,2,from);
  d[key]=d[key].replace(from,()=>to);
 }
 d.p2=bounded(d.p2,true);
 const move='%routine move(%integer action,proc,slot,address)';
 splice('p2',move,deck('fast')+move);
 splice('p2',' *BAL_15,2300(12)',` *BAL_15,2300(12)
 fast %if integer(61000)>1
 integer(61000)=0`);
 splice('p2',' %if cmd="DUMP"',` ! Manual experiment. No automatic thresholds are known.
 %if cmd="UNION" %or cmd="STRICT" %or cmd="EMPTY" %start
  mode=1
  mode=2 %if cmd="STRICT"
  mode=3 %if cmd="EMPTY"
  integer(s+80)=mode
  string(55100)=cmd
  %return
 %finish
 %if cmd="DUMP"`);
 splice('p2','mode=1\ncold','mode=1\ninteger(s+80)=mode\ncold');
 const scan=d.p2.slice(d.p2.indexOf('! Rees, Report 2.'),d.p2.indexOf('%routine cold'));
 assert.ok(scan.includes('%routine scan'));
 splice('p2',scan,'');
 splice('p2','%routine runall',deck('part')+scan+deck('events')+'%routine runall');
 splice('p2','  operator %if byteinteger(55000)#0\n  proc=choose',`  events %if integer(62900)#0
  integer(62900)=0
  proc=choose`);
 splice('p2','limit=181','limit=179');
 splice('p2',' queue(daemon,1)\n %cycle\n  runall',' initialise\n queue(daemon,1)\n %cycle\n  runall');
 splice('p2','  scan(53248)\n  scan(53760)','  events');
 splice('p2','  operator %if byteinteger(55000)#0','  events');
 const begin=d.p2.indexOf('  %cycle i=0,1,1\n   b=53248+512*i');
 assert.ok(begin>0);
 const end=d.p2.indexOf(' %repeat\n%end\n\nnow=0',begin);
 assert.ok(end>begin);
 d.p2=d.p2.slice(0,begin)+d.p2.slice(end);
 function block(key,a,b,value){
  const first=d[key].indexOf(a),end=d[key].indexOf(b,first);
  assert.ok(first>=0&&end>first,a);
  d[key]=d[key].slice(0,first)+value+d[key].slice(end);
 }
 for(const key of ['files','tapes']){
  block(key,'%integerfn resize',key==='files'?'attached=0':'%integerarray sizes',deck('index'));
 }
 block('unit','   first=integer(p+20)','   byteinteger(p+11)=0',deck('validate'));
 splice('unit','  integer(idx+z)=integer(idx+z)&65535','  byteinteger(map+z+2600)=0');
 splice('unit','  %if integer(idx+z)>>16=0','  %if byteinteger(map+z+2600)=0');
 splice('unit','  %finish %else integer(idx+z)=integer(idx+z)&65535','  %finish');
 splice('files','   byteinteger(p+9)=3','   byteinteger(p+9)=15');
 block('files','  ->bad %unless byteinteger(p+9)&f=f','  ->bad %unless byteinteger(p+12)=0',`  i=byteinteger(p+9)
  i=accessbits(p,who) %if owner#who
  i=i!byteinteger(p+10)
  ->bad %if (f=1 %and i&2=0) %or (f=3 %and i&1=0)
`);
 splice('files','integer(master+700)=n+(integer(p+20)&65535)','integer(master+700)=n+section(p,0)');
 block('files','  cell=integer(p+20)>>16','  attached=p',`  integer(master+712)=n+section(p,1) %if integer(master+708)>16
  integer(box+8)=integer(master+708)*4096
`);
 block('files','  byteinteger(p+9)=integer(box+8)&3','  ->done',`  i=integer(box+8)>>8
  %if i=0 %start
   discard(integer(p+20)>>16)
   integer(p+20)=integer(p+20)&65535
   byteinteger(p+9)=10
   byteinteger(p+9)=15 %if integer(box+8)=3
  %finish %else %start
   ->bad %unless 1<=i<=6
   ->bad %if allow(p,i,10)=0
  %finish
`);
 splice('files','->bad %unless byteinteger(p+9)=3','->bad %unless byteinteger(p+9)&1#0');
 splice('tapes','\n cell=integer(p+20)>>16','\n cell=integer(p+20)&65535');
 d.tapes=d.tapes.replaceAll('ownerbase+(integer(p+20)&65535)','ownerbase+section(p,0)');
 splice('tapes','ownerbase+integer(idx+cell) %if n>16','ownerbase+section(p,1) %if n>16');
 block('tapes','    cell=integer(p+20)>>16','   %finish',`    integer(m+712)=ownerbase+section(p,1) %if count>16
`);
 splice('tapes',' byteinteger(buf+58)=byteinteger(p+10)',` byteinteger(buf+58)=0
 %cycle k=1,1,6
  %if accessbits(p,k)#0 %then %c
   byteinteger(buf+58)=byteinteger(buf+58)!(1<<(k-1))
 %repeat`);
 splice('tapes','(access=1 %or access=3) %and grant<=6','(access=10 %or access=15) %and grant<=63');
 splice('tapes','   byteinteger(p+10)=grant',`   byteinteger(p+10)=0
   %if target=0 %start
    %cycle k=1,1,6
     %if grant&(1<<(k-1))#0 %start
      ->bad %if allow(p,k,10)=0
     %finish
    %repeat
   %finish`);
 splice('tapes','    byteinteger(p+9)=3','    byteinteger(p+9)=15');
 // BCI readers request shared read (8), writers unshared update (1).
 // Release the index only after installation. SVC 16 invalidates its pages.
 splice('files','(f=1 %and i&2=0)','(f=1 %and i&8=0)');
 splice('files','  ->bad %unless byteinteger(p+12)=0',`  %if byteinteger(p+12)#0 %start
   ->bad %unless f=1 %and byteinteger(p+11)=8
   ->bad %if byteinteger(p+12)=255
  %finish`);
 splice('files','  byteinteger(p+11)=f\n  byteinteger(p+12)=1',`  byteinteger(p+11)=1
  byteinteger(p+11)=8 %if f=1
  byteinteger(p+12)=byteinteger(p+12)+1`);
 splice('files','  attached=p',`  attached=p
  %if f=1 %start
   *SVC_16
   held=0
  %finish`);
 block('files','  byteinteger(attached+11)=0','  integer(master+700)=0',`  %if held=0 %start
   *SVC_15
   held=1
  %finish
  ->fault %if byteinteger(attached+12)=0
  byteinteger(attached+12)=byteinteger(attached+12)-1
  byteinteger(attached+11)=0 %if byteinteger(attached+12)=0
`);
 splice('files','  ->bad %unless byteinteger(p+9)&1#0',`  ->bad %if byteinteger(p+12)#0
  ->bad %unless byteinteger(p+9)&1#0`);
 d.tapes=d.tapes.replaceAll('byteinteger(p+11)&2=0','byteinteger(p+12)=0');
 splice('tapes','(job#0 %or mode&2#0) %and byteinteger(p+12)=0','(job#0 %or mode&2#0) %and byteinteger(p+11)#1');
}
