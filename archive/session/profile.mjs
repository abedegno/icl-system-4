import {readFileSync} from 'node:fs';
import {part} from './part.mjs';
import {files} from './files.mjs';
import assert from 'node:assert/strict';
export function adapt(d){
 function replace(a,b,n=1,key='p2'){
  assert.equal(d[key].split(a).length,n+1,a);
  d[key]=d[key].replaceAll(a,()=>b);
 }
 // Sites are one-based. Leave the first terminal word at 53248 alone.
 replace("sites=45056","sites=45052");
 // End of the populated prefix of the 128 slots. The spare part of frame
 // 252 follows eleven 256 byte maps. Keep a spare slot in the page search.
 replace('%routine release(%integer proc,slot)',`%integerfn high(%integer proc)
 %result=1035008+4*integer(proc+124)
%end
%integerfn lastslot(%integer proc)
 %integer v
 v=integer(high(proc))
 %result=proc+144 %if v<proc+144
 %result=v
%end
%routine release(%integer proc,slot)`);
 replace('\n integer(slot+4)=0',`\n integer(slot+4)=0
 %if integer(high(proc))=slot %start
  slot=slot-16 %while slot>proc+144 %and integer(slot+4)=0
  integer(high(proc))=slot
 %finish`);
 replace('  integer(slot+4)=q',`  integer(slot+4)=q
  integer(high(proc))=slot %if slot>integer(high(proc))`);
 replace('slot=proc+128,16,proc+2160','slot=proc+128,16,lastslot(proc)',5);
 replace('slot=proc+144,16,proc+2160','slot=proc+144,16,lastslot(proc)',4);
 replace(' slot=empty\n fail(4)',` %if empty=0 %and lastslot(proc)<proc+2160 %then empty=lastslot(proc)+16
 slot=empty
 fail(4)`);

 // Keep the resident frame until the selector has consumed the page.
 replace('move(4,proc,slot,0)','move(4,proc,slot,f)',2);
 // Use the last 1280 bytes of page 7 for globals.
 for(const [a,b] of [['target=30720','target=31488'],['3088)>2048','3088)>1280'],['26624-integer','27392-integer'],['work+26620','work+27388'],['area+2048,area,2048','area+2816,area,1280'],['area,work+24576,2048','area,work+24576,2816']])replace(a,b,1,'base');
 files(replace);part(replace);

 replace('%routine runall',readFileSync(new URL('sample.imp',import.meta.url),'ascii')+'%routine runall');
 replace('  proc=choose','  observe %if integer(2016)>=integer(1035332)\n  proc=choose');
 replace(' initialise\n queue(daemon,1)',' initialise\n integer(1035332)=10\n queue(daemon,1)');
 // A page known to be leaving the active set needs no additional drum copy.
 replace('   move(3,proc,slot,f) %if f#0 %and integer(slot+12)&1#0', `   n=integer(slot)
   %unless (drop=2400 %and (n>=2560 %or 2400<=n<=2431)) %or %c
    (drop=64 %and 64<=n<=72) %or n=drop %start
    move(3,proc,slot,f) %if f#0 %and integer(slot+12)&1#0
   %finish`);
}
