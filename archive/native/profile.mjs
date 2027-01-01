import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const deck=name=>readFileSync(new URL(name+'.imp',import.meta.url),'ascii');
export function adapt(d){
 function edit(key,a,b,body){
  const parts=d[key].split(a);
  assert.equal(parts.length,2,a);
  const cut=b?parts[1].indexOf(b):0;
  assert.ok(cut>=0,b);
  d[key]=parts[0]+body+parts[1].slice(cut);
 }
 // Two contiguous virtual pages. RDU page 50 is unused in the day pack.
 edit('p2',' %result=1000000+n %if 48<=n<=51',null,` %result=1000050 %if n=47 %and (id<=6 %or id=11)
 %result=1000000+n %if 48<=n<=51`);
 edit('p2',' %result=n-47 %if 48<=n<=49',null,` %result=37 %if n=47 %and (proc<daemon %or proc=top)
 %result=n-47 %if 48<=n<=49`);
 for(const offset of [136,184])edit('p2','integer(m+'+offset+')=196608',null,'integer(m+'+offset+')=192512');
 edit('base','%if phase=3 %then entry=48 %and base=35 %and r=200704',null,
  '%if phase=3 %then entry=47 %and base=35 %and r=200704 %and limit=2');
 edit('base','  store(work+4096*i,entry+i)',null,`  %if phase=3 %and i=0 %then store(work,50) %else %c
   store(work+4096*i,entry+i)`);
 edit('p2','%routine cold',null,deck('scan')+'%routine cold');
 edit('p2','  *BAL_15,2330(12)',null,`  scan(53248)
  scan(53760)
  %if integer(53248)=0 %and integer(53760)=0 %start
   *BAL_15,2330(12)
  %finish`);
 edit('p2','   b=53248+512*i\n',null,'   b=53248+512*i\n   scan(b)\n');
 edit('p2','      integer(55536)=f','     %finish',deck('notice'));
 edit('files',' ! The editor supplies','  %if cell=0 %start',deck('resize'));
 edit('files','undo:', '%end\n','');
 edit('files','%if op=5 %start',null,`%if op=4 %start
 b=integer(master+512)
 ->bad %if byteinteger(box+64)>15
 string(b+288)=string(box+64)
 ->done
%finish
%if op=5 %start`);
 edit('files','again:\n %cycle b=65536',null,` b=integer(master+512)
 %if integer(b+280)=0 %and integer(b)=0 %and byteinteger(b+288)#0 %start
  n=byteinteger(b+288)
  integer(b+8)=n
  %cycle i=0,1,n-1
   byteinteger(b+144+((integer(b+12)+i)&127))=byteinteger(b+289+i)
  %repeat
  *SVC_10
  integer(b+12)=(integer(b+12)+n)&127
 %finish
again:
 %cycle b=65536`);
 edit('unit','   line=line.tostring(a) %unless a=10',null,`   %if a=10 %or a=25 %or a=3 %then n=k %and %exit
   line=line.tostring(a)`);
 for(const key of ['unit','files'])edit(key,'integer(b)=0\n',null,'integer(b+280)=integer(b+280)-n %if integer(b+280)>=n\n  integer(b)=0\n');
 edit('base','%routine input\n','%end\n',deck('input').slice(0,-5));
 edit('base','  output("COMMAND:")\n  input',null,`  string(box+64)="COMMAND:"
  service(4)
  input
  string(box+64)=""
  service(4)`);
}
