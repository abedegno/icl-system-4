import { loader, commandStart } from './linkage.js?v=73ab1558e4a8';
import { base, origin } from './imp-object.js?v=28ed70b6e809';
// Job 1 uses segment 37 for the queue. Sections grow
// up from segment 38, links down from 48. After discovery the file window
// and UNPACK buffers (32..36) can be reused for records and symbols.
export const buildSource = `! Discover dependencies, then emit the Usercode loader tables.
%externalroutine build
 %externalroutinespec packobj
 %externalroutinespec unpack
 %externalroutinespec loadobj
 %constinteger status=1320,parm=1048,first=1292
 ! Director control words: free address, transfer list and cache cursors.
 %constinteger freecmd=1416,ranges=1152,nextcmd=1456,cmdindex=1460
 %integer root,last,m,h,r,p,q,i,k,len,slot,a,x,y
 %integer body,data,src,top,nt,ns,tab,sym,stage,pc,gp,stop
 %integer tr,sr,delta,flag,pass,entry,stub,area,code,globals,boot,bci
 %string(8) id
 %routine copy(%integer dest,from,n)
  %while n>0 %cycle
   integer(dest)=integer(from)
   from=from+4
   dest=dest+4
   n=n-4
  %repeat
 %end
 %routine define(%string(8) name,%integer block,g,ep,lazy)
  string(sr)=name
  integer(sr+12)=block
  integer(sr+16)=g
  integer(sr+20)=ep
  integer(sr+24)=lazy
  sr=sr+28
 %end
 %routine emit(%integer kind,dest,from,n)
  integer(tr)=kind
  integer(tr+4)=dest
  integer(tr+8)=from
  integer(tr+12)=n
  tr=tr+24
 %end
 ! Queue records are 64 bytes. +12 is the eager flag, +16 the
 ! section staging offset, +20 the link address and +24 its length.
 bci=0
 boot=0
 boot=1 %if byteinteger(1024)=11
 entry=${origin}
 entry=integer(freecmd) %if byteinteger(1024)=8
 stub=integer(1380)
 root=integer(1372)+16384
 area=integer(1344)
 r=integer(1364)
 last=root
 m=root
 integer(m+12)=1
 src=38<<16
 top=48<<16
 nt=24
 ns=84
 body=0
 data=0
 %if byteinteger(1024)=8 %then %start
  ! #CALL contains the LPUT workspace and the offset of BCICALL's name.
  copy(r,69640,integer(69632))
  string(r+integer(69636))=string(1536)
  packobj
  unpack
  %return %if integer(status)#0
 %finish
 byteinteger(1024)=5
 %while m<=last %cycle
  %if m#root %then %start
   string(first)=string(m)
   loadobj
   %return %unless integer(status)=3
  %finish
  integer(status)=6
  len=integer(r+32)
  top=top-len
  %return %if top<src
  copy(top,r+40,len)
  integer(m+20)=top
  integer(m+24)=len
  integer(m+16)=src-(38<<16)
  %cycle i=0,8,24
   k=integer(r+i+4)
   %return %if src+k>top
   copy(src,integer(r+i),k)
   integer(m+32+i)=k
   src=src+k
   nt=nt+24 %if k#0
   %if i=0 %or i=16 %then body=body+k %else data=data+k
  %repeat
  p=top+len
  %while p>top %cycle
   p=p-24
   k=integer(p)
   %if k=11 %then ns=ns+28 %else nt=nt+24
   %if k=12 %or k=13 %then %start
    id=string(p+12)
    bci=1 %if m=root %and k=12 %and id="BUILD"
    %unless id="I#PERM" %or id="S#IOCP" %then %start
     integer(parm)=0
     integer(parm+4)=0
     integer(parm+8)=0
     string(parm)=id
     byteinteger(1037)=242
     *BAL_15,256
     a=integer(parm)
     %unless a=2 %and k=13 %then %start
      %if a#0 %then %start
       string(1400)=id
       integer(status)=7
       integer(status)=8 %if a=4
       %return
      %finish
      h=root+64
      %while h<=last %cycle
       %exit %if string(h)=string(parm+4)
       h=h+64
      %repeat
      %if h>last %then %start
       %return %if h>root+80*64
       last=h
       string(h)=string(parm+4)
       integer(h+12)=0
      %finish
      integer(h+12)=1 %if k=12
     %finish
    %finish
   %finish
  %repeat
  m=m+64
 %repeat
 m=root
 %while m<=last %cycle
  nt=nt+48 %if integer(m+12)=0
  m=m+64
 %repeat
 %return %if nt+ns>5<<16
 len=src-(38<<16)
layout: %if entry=${origin} %and boot=0 %then %start
  tab=262144
  stage=524288
  code=1048576
  globals=1572864
  %return %if tab+nt+ns>stage %or stage+len>code %or code+body>globals
 %finish %else %start
  tab=entry+${(loader.bytes.length + 7) & ~7}
  stage=(tab+nt+ns+7)&(-8)
  code=stage+len
  globals=code+body
 %finish
 stop=globals+data
 %if boot=1 %then %start
  %if bci=0 %then %start
   integer(status)=12
   %return
  %finish
  ! Leave room for the loaded code and globals before the file window.
  %return %if stop>32<<16 %or code-entry>46080
 %finish
 %if stop>${base} %and boot=0 %then %start
  %return %if entry=${origin} %or entry=${commandStart}
  entry=${commandStart}
  integer(freecmd)=entry
  integer(nextcmd)=integer(cmdindex)
  byteinteger(integer(nextcmd))=0
  ->layout
 %finish
 sym=tab+nt
 integer(stub+${loader.symbols.get('TABLE')})=tab
 integer(stub+${loader.symbols.get('SYMBOLS')})=sym
 integer(stub+${loader.symbols.get('INIT')})=code
 integer(stub+${loader.symbols.get('INIT') + 12})=globals
 integer(stub+${loader.symbols.get('SELF')})=entry
 integer(stub+${loader.symbols.get('LIMIT') + 4})=${commandStart - 32768}
 integer(stub+${loader.symbols.get('LIMIT') + 4})=32768 %if entry#${origin} %or boot=1
 delta=tab-area
 tr=area
 sr=area+nt
 i=area
 %while i<sr+ns %cycle
  integer(i)=0
  i=i+4
 %repeat
 pc=code
 gp=globals
 define("I#PERM",${base},gp,${base},0)
 define("S#IOCP",${base},gp,${base + 1512},0)
 ! Lay out eager modules before deferred runs, preserving discovery order.
 %cycle pass=1,-1,0
  m=root
  %while m<=last %cycle
   %if integer(m+12)=pass %then %start
    flag=0
    %if pass=0 %then %start
     flag=tr+24+delta
     tr=tr+48
    %finish
    x=pc+integer(m+32)
    y=gp+integer(m+40)
    src=stage+integer(m+16)
    %cycle i=0,8,24
     k=integer(m+32+i)
     a=pc
     a=gp %if i=8
     a=x %if i=16
     a=y %if i=24
     emit(1,a,src,k) %if k#0
     src=src+k
    %repeat
    q=integer(m+20)
    p=q+integer(m+24)
    %while p>q %cycle
     p=p-24
     k=integer(p)
     slot=integer(p+8)
     %if k=11 %then %start
      define(string(p+12),pc,gp,pc+slot,flag)
     %finish %else %start
      a=0
      a=x %if k=18
      a=y %if k=19
      a=pc %if k=20
      a=gp %if k=21
      emit(k,gp+slot,a,0)
      string(tr-12)=string(p+12) %if k=12 %or k=13
     %finish
    %repeat
    pc=x+integer(m+48)
    gp=y+integer(m+56)
   %finish
   m=m+64
  %repeat
 %repeat
 %return %unless tr+24=area+nt %and sr+28=area+nt+ns
 %if boot=1 %then %start
  ! The resident loader uses absolute addresses. Only the initialised
  ! prefix through the staged sections has to be stored on the volume.
  a=integer(1356)
  *BAL_15,384
  string(a)="#BCI"
  integer(a+8)=1
  integer(a+12)=code-entry
  copy(a+16,stub,${loader.bytes.length})
  copy(a+16+tab-entry,area,nt+ns)
  copy(a+16+stage-entry,38<<16,len)
  integer(status)=11
  %return
 %finish
 %if entry=${origin} %then %start
  ! P2 reads these source, destination and byte count triples via SDV 292.
  integer(ranges)=stub
  integer(ranges+4)=entry
  integer(ranges+8)=${loader.bytes.length}
  integer(ranges+12)=area
  integer(ranges+16)=tab
  integer(ranges+20)=nt+ns
  integer(ranges+24)=38<<16
  integer(ranges+28)=stage
  integer(ranges+32)=len
  integer(ranges+36)=73728
  integer(ranges+48)=77824
 %finish %else %start
  ! Publish only after the three copies complete.
  copy(entry,stub,${loader.bytes.length})
  copy(tab,area,nt+ns)
  copy(stage,38<<16,len)
  i=integer(nextcmd)
  integer(i)=0
  integer(i+4)=0
  integer(i+8)=0
  string(i)=string(1536)
  integer(i+12)=entry
  byteinteger(i+16)=0
  integer(nextcmd)=i+16
  integer(freecmd)=(stop+7)&(-8)
  integer(1376)=entry
 %finish
 integer(status)=0
%end
%endoffile
`;
