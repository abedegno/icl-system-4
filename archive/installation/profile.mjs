import {connections} from './connections.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=name=>readFileSync(new URL(name+'.imp',import.meta.url),'ascii');
export function adapt(d){
 function edit(key,a,b,count=1){
  assert.equal(d[key].split(a).length-1,count,a);
  d[key]=d[key].replaceAll(a,()=>b);
 }
 // 160..223. Frame 253 is the page table. Frame 252 retains section
 // addresses across the eviction of a master page during checkpoint.
 edit('p2','limit=179','limit=176');
 edit('p2','  integer(60000+4*r)=204800+64*r',`  integer(60000+4*r)=204800+64*r
 %repeat
 %cycle r=160,1,223
  integer(60000+4*r)=1036288+64*(r-160)`);
 edit('p2','   fail(12) %unless 36<=n<2560','   fail(12) %unless 36<=n<3584');
 edit('p2','integer(204800+4*n)','integer(integer(60000+4*(n>>4))+4*(n&15))',2);
 edit('p2','   %if n>=512 %or integer(proc+124)=0 %or integer(proc+120)=1 %then %c','   %if n>=512 %or integer(proc+124)=0 %or integer(proc+120)=1 %start');
 edit('p2',"=X'80000000'!((n&15)<<12)!(f>>12)",`=%c
     X'80000000'!((n&15)<<12)!(f>>12)
   %finish`);
 edit('p2',' q=baseof(id)',` q=baseof(id)
 %if 2560<=n<=3583 %start
  k=integer(1032192+256*(id-1)+4*((n-2560)>>4))
  k=k&X'0001FFFF'
  fail(68) %unless 720<=k<81920
  %result=k+(n&15)
 %finish`);
 edit('p2','  page(proc,n,0)',`  %if 2560<=n<=3583 %start
   fail(69) %unless integer(m+704)#0 %and n-2560<integer(m+708)
   kport=4*((n-2560)>>4)
   integer(1032192+256*(integer(proc+124)-1)+kport)=%c
    integer(m+1024+kport)!(integer(m+716)<<28)
  %finish
  page(proc,n,0)`);
 edit('p2','   wanted=0 %if drop=2400 %and 2400<=n<=2431','   wanted=0 %if drop=2400 %and (2400<=n<=2431 %or n>=2560)');
 edit('p2','   %if 2400<=n<=2431 %and integer(m+704)=1 %then integer(2028)=48',`   %if (2400<=n<=2431 %or n>=2560) %and %c
    integer(m+704)=1 %then integer(2028)=48`);
 edit('p2','  reduce(proc,-1)\n  %if proc=start',`  reduce(proc,-1)
  %if integer(proc+24)>=integer(c+16) %and n>=2560 %then %c
   reduce(proc,2400)
  %if proc=start`);
 edit('base','window=7733248','window=8388608');
 edit('files','1<=pages<=32','1<=pages<=1024');
 edit('unit','1<=count<=32','1<=count<=1024');
 edit('files','  integer(master+700)=n+section(p,0)',`  %cycle j=0,1,(integer(p+16)-1)>>4
   integer(master+1024+4*j)=n+section(p,j)
  %repeat
  integer(master+700)=n+section(p,0)`);
 edit("base",'length(a)>8 %and cmd#"LIST"','length(a)>8 %and cmd#"LIST" %and cmd#"PAGECHECK"');
 edit('base',' %if cmd="LIST" %start',read('probe')+' %if cmd="LIST" %start');
 edit('base',' %if 1<=n<=integer(box+8)-(p-window) %start',' %if 1<=n<=integer(box+8)-(p-window) %and n<=131072 %start');
 // Direct service heads are local. Keep queued paged requests off MAIN-Q.
 edit('p2','heads+16*90+12','heads+16*107+12');
 edit('p2','  t=mainq\n  t=integer(t) %while integer(t)#0\n  integer(t)=h',`  %if ds<=90 %start
   t=mainq
   t=integer(t) %while integer(t)#0
   integer(t)=h
  %finish`);
 edit('p2','%routine events',read('mail')+'%routine events');
 edit('p2','    r=daemon\n    r=start+(integer(b+272)-1)*stride %if integer(b+272)#0',`    r=daemon
    r=start+(integer(b+272)-1)*stride %if integer(b+272)#0
    integer(p+4)=((90+integer(r+124))<<16)!1
    reply(p,b)
    b=receive(90+integer(r+124))`);
 edit('p2','%integerfn common(%integer proc,n)\n','%integerfn common(%integer proc,n)\n'+read('shared'));
 edit('p2','   integer(s+44)=integer(s+44)+1',`   integer(62904)=integer(62904)+1 %if k>=246016
   integer(s+44)=integer(s+44)+1`);
 // Share the last Supervisor code page with the GLA in the generated RDU.
 edit('base','  target=28672','  target=30720');
 edit('base',' ->badgen %unless 0<body<=limit*4096-l-integer(perm+3084)',` %if phase=2 %start
  ->badgen %if width+integer(perm+3088)>2048
  ->badgen %unless 0<body<=26624-integer(perm+3084)
 %finish %else %start
  ->badgen %unless 0<body<=limit*4096-l-integer(perm+3084)
 %finish`);
 edit('base',' %cycle i=area,4,area+4092\n  integer(i)=0\n %repeat\n %if phase=5',` %if phase=2 %start
  %cycle i=work+24576,4,work+26620
   integer(i)=0
  %repeat
 %finish
 %cycle i=area,4,area+4092
  integer(i)=0
 %repeat
 %if phase=5`);
 edit('base',' store(area,base)\n ->badgen',` %if phase=2 %start
  copy(area+2048,area,2048)
  copy(area,work+24576,2048)
 %finish
 store(area,base)
 ->badgen`);

 edit('files','attached=0\nheld=0',read('modes')+'attached=0\nheld=0');
 const rights=d.files.slice(d.files.indexOf('  i=byteinteger(p+9)'),d.files.indexOf('  %if op=12 %start\n   pages='));
 assert.ok(rights.includes('byteinteger(p+12)=255'));
 edit('files',rights,`  i=8
  i=1 %if f=3
  i=2 %if pages=27
  i=4 %if pages=28
  integer(master+716)=i
  f=3 %if i=4
  ->bad %if allowed(p,who,owner,i)=0
`);
 edit('p2','%integerfn keep(%integer m,n)',read('pressure')+'%integerfn keep(%integer m,n)');
 edit('p2',' %result=0 %if mode=3',` %if integer(62908)#0 %start
  mode=pressure(integer(s+36),real,end)
  integer(s+80)=mode
 %finish
 %result=0 %if mode=3`);
 edit('p2',' %if cmd="UNION"',` %if cmd="AUTO" %start
  integer(62908)=1
  string(55100)=cmd
  %return
 %finish
 %if cmd="UNION"`);
 edit('p2','  mode=1\n  mode=2','  integer(62908)=0\n  mode=1\n  mode=2');

 edit('base',' copy(gla,7405568,4096)\n copy(perm,7409664,4096)\n integer(file)=24+count',` copy(gla,7405568,4096)
 copy(perm,7409664,4096)
 %cycle k=32768,4,36860
  integer(k)=0
 %repeat
 integer(file)=24+count`);

 const part=d.p2.slice(d.p2.indexOf('%constinteger pool='),d.p2.indexOf('%routine events'));
 edit('p2',part,'');
 edit('p2','%routine execute(%integer proc)',part+read('dispatch')+'%routine execute(%integer proc)');
 edit('p2',' %if integer(proc+96)=1 %start',' collect(m,integer(proc+124)) %if proc<daemon\n %if integer(proc+96)=1 %start');
 edit('p2','   r=integer(proc+96)',`   r=integer(proc+96)
   %if r=254 %and proc<daemon %start
    submit(m,integer(proc+124))
    integer(proc+96)=0
    charge(proc,used)
    %return
   %finish`);
 edit('p2','  %finish %else operator\n  give(p)',`  %finish %else %start
   %if integer(p)>>16=3 %then echo(p) %else operator
  %finish
  give(p)`);
 edit('base',' %if cmd="FLIST" %start',read('echo')+' %if cmd="FLIST" %start');
 connections(edit);
 edit('p2','integer(m+128)=integer(m+128)!16','integer(m+128)=integer(m+128)!56');
 edit('p2','reason=72 %and integer(m+140)', '(reason=72 %or reason=12 %or reason=16 %or reason=20) %and %c\n  integer(m+140)');
 edit('p2',' fail(15) %unless reason=72 %or reason=16',` integer(62912)=integer(62912)+1 %if reason=12
  integer(62916)=integer(62916)+1 %if reason=20
  fail(15) %unless reason=72 %or reason=16 %or reason=12 %or reason=20`);
}
