import { analyserOffset } from './terminal-layout.js?v=8a3e03a8fddb';
// Reconstructed P1 loader. The installed file retains IMP 9/18's raw
// records. Only addresses of resident services are fixed at build time.
import { loader } from './linkage.js?v=fcccf39ae4cb';
import { impiRuntime, impiSelector, impiStackEnd } from './impi-runtime.js?v=e73a58bb5de2';
// A private staging area above the resident loader and below II#CODE.
export const impiExternal = 0x380000;
export const impiFile = 3145728, impiEntry = impiFile + analyserOffset + 16;
const service = (name) => 393216 + impiRuntime.symbols.get(name);
export const impiLoad = (eightE, moduleCount, march = false) => {
    const size = march ? 1528 : 1696, globals = march ? 1376 : 1544, links = march ? 1464 : 1632;
    const lastModule = moduleCount - 1;
    const library = !eightE && lastModule === 7;
    return `%begin
%constinteger file=${impiFile},perm=1572864,tab=917504,rt=393216
%constinteger com=401408
%integer stacklink,node,commonhead,sz,errors
%integer p,last,n,i,k,a,b,c,g,d,l,pc,gp,off,h,r,t,m,x,top,dyn,ref
%integerarray first,num,limit(0:${library ? 31 : lastModule})
${library ? `%constinteger shelf=${impiExternal},env=913408
%integerarray queued(7:31)
%integer high,low,nextpc,request,slot,endlib,dest,userbase
%integerfn global(%integer unit)
 %result=327680+unit*8192 %if unit<=7
 %result=327680-(unit-7)*8192
%end
! Validate each staged module before examining its entry records.
%integerfn following(%integer f)
 %integer j,z,y
 %result=0 %if f+24>endlib
 z=f+24
 %cycle j=0,4,16
  y=integer(f+j)
  %result=0 %unless 0<=y<=131072
  z=z+y
 %repeat
 y=integer(f+20)
 %result=0 %unless 0<y<=4096
 z=z+24*y
 %result=0 %if z>endlib
 %result=z
%end` : ''}
%integerarray area(18:21)
${sectionCopy}%integerfn find(%string(8) name,%integer kind)
 %integer f
 f=tab
 %while f<top %cycle
  %result=f+12 %if integer(f+24)=kind %and string(f)=name
  f=f+28
 %repeat
 %result=0
%end
${library ? `%integerfn user(%string(8) id)
 %integer f
 f=userbase
 %while f<top %cycle
  %result=f+12 %if string(f)=id
  f=f+28
 %repeat
 %result=0
%end
! FDP 28 E looks in the user index before the resident fallback.
! A file can export several names. Queue its offset only once.
${catalogueReader}%routine need(%string(8) id)
 %integer f,j,q,z
 %return %if user(id)#0
 j=shelf+68
 %while j<shelf+68+32*integer(shelf+4) %cycle
  %if string(j)=id %then %start
   f=integer(j+28)
   %if f=0 %then %start
    ! Ask the waiting catalogue owner to connect and unpack this file.
    z=receive(string(j+12),endlib)
    %return %if z=0
    f=endlib
    endlib=z
    ->bad %if following(f)#z
    q=shelf+68
    %while q<shelf+68+32*integer(shelf+4) %cycle
     integer(q+28)=f %if string(q+12)=string(j+12)
     q=q+32
    %repeat
   %finish
   ->bad %unless shelf+4100<=f<=endlib-24
   q=7
   %while q<=high %cycle
    %return %if queued(q)=f
    q=q+1
   %repeat
   ->bad %if high=31
   high=high+1
   queued(high)=f
   %return
  %finish
  j=j+32
 %repeat
 %return
bad: *SVC_255
%end` : ''}
! PSRM 9.5.2. Private 32-byte slots hold a link, four words and name.
%routine list(%integer index,address,length,%string(8) name)
 %integer cell
 cell=com+index*4
 *L_1,NODE
 *XC_0(32,1),0(1)
 integer(node)=integer(cell)
 integer(node+4)=address
 integer(node+8)=length
 string(node+20)=name
 integer(cell)=node
 node=node+32
%end
%integerfn common(%string(8) name)
 %integer q
 q=integer(com+20)
 %while q#0 %cycle
  %result=q %if string(q+20)=name
  q=integer(q)
 %repeat
 %result=0
%end
%routine enter(%string(8) name,%integer kind,code,global,entry)
 ->bad %if top>=tab+16000 %or name=""
${library ? ` %if request#0 %then %start
  ->bad %if user(name)#0
 %finish %else %start
  ->bad %if find(name,kind)#0
 %finish` : ' ->bad %if find(name,kind)#0'}
 string(top)=name
 integer(top+12)=code
 integer(top+16)=global
 integer(top+20)=entry
 integer(top+24)=kind
 top=top+28
 %return
bad: *SVC_255
%end
%routine service(%string(8) name,%integer entry)
 enter(name,11,rt,0,entry)
%end
! Parse the fixed runtime prefix and the original PERM file header.
${library ? 'request=0' : ''}
top=tab
last=file+integer(file+12)
->fail %unless file+5864<last<=file+${analyserOffset - 36}
->fail %unless string(file+4)="IMPI"
p=file+4368
n=integer(p)
->fail %unless 4<=n<=4096 %and n&3=0 %and integer(p+4)=n-4
p=p+8
->fail %if p+n+${size}>last
copy(409600,p,n)
p=p+n
->fail %unless integer(p)=${size} %and integer(p+4)=16
->fail %unless integer(p+8)=${globals} %and integer(p+12)=${links}
copy(perm,p,${size})
p=p+${size}
h=perm+integer(perm+12)
g=perm+integer(perm+8)
->fail %unless integer(h)=6 %and integer(h+4)=32
->fail %unless string(h+52)="S#I8PERM"
enter(string(h+52),11,perm+16,g,perm+16)
enter("I#PERM",11,1750000,413696,1750000)
enter("S#INT",11,1750000,327680,409600)
service("RUN",${service(march ? 'RUN85' : 'RUN')})
service("S#AGENCY",${service('AGENCY')})
service("S#COMREG",${service('COMREG')})
service("S#RIM",${service('RIM')})
service("S#IOCP",${service('IOCP')})
service("DEFINE",${service('DEFINE')})
service("SETMARGI",${service('MARGINS')})
service("S#PRINT",${service('PRINT')})
service("CLEAR",${service('CLEAR')})
service("CLOSESTR",${service('CLOSE')})
service("TESTINT",${service('TESTINT')})
${eightE ? '' : `service("S#FINDEP",${service('FINDEP')})`}
! PSRM 3-9-0, list 6. Link stack-limit pairs in reverse load order.
node=933888
errors=0
stacklink=0
! Pass one places the sections and collects entries and external data.
${library ? `high=7
low=0
nextpc=3407872
endlib=shelf+4+integer(shelf)
->fail %unless shelf+4<=endlib<=shelf+327680
%if integer(shelf)#0 %then %start
 copy(shelf+4,5242880,4096)
 ->fail %unless 0<=integer(shelf+4)<=126 %and integer(shelf)=4096
 high=6
%finish
->loadmore
! Re-enter on the loader stack. LIBCALL saves R1 (FDP block),
! R6 (flag) and R8 (destination) in the caller register dump.
oncall: request=integer(env+68)
dest=integer(env+96)
low=high+1
need(string(request+4))
->bindcall %if low>high
loadmore: m=low
%while m<=high %cycle
 %if m>=7 %and integer(shelf)#0 %then %start
  p=queued(m)
  last=following(p)
  ->fail %if last=0
 %finish
 pc=2097152+m*131072
 pc=nextpc %if m>7
 gp=global(m)` : `%cycle m=0,1,${lastModule}
 pc=2097152+m*131072
 gp=327680+m*8192`}
 ->fail %if p+24>last
 c=integer(p)
 d=integer(p+4)
 b=integer(p+12)
 l=integer(p+16)
 n=integer(p+20)
 ->fail %unless 0<c<=131072 %and 0<=b<=131072-c
 ->fail %unless 0<d<=8192 %and 0<=l<=8192-d
 ->fail %unless integer(p+8)=0 %and 0<n<=4096
 ->fail %if (c!d!b!l)&7#0
 p=p+24
 ->fail %if p+c+d+b+l+n*24>last
${library ? ` %if m>7 %then %start
  nextpc=pc+c+b
  ->fail %if nextpc>shelf
 %finish` : ''}
 copy(pc,p,c)
 copy(gp,p+c,d)
 copy(pc+c,p+c+d,b)
 copy(gp+d,p+c+d+b,l)
 p=p+c+d+b+l
 first(m)=p
 num(m)=n
 limit(m)=d
 area(18)=pc+c
 area(19)=gp+d
 area(20)=pc
 area(21)=gp
 %cycle i=1,1,n
  k=integer(p)
  off=integer(p+8)
  ->fail %if off<0 %or byteinteger(p+12)>8
  a=gp+off
  sz=integer(p+4)
${library ? '  need(string(p+12)) %if m>=7 %and k=12 %and integer(shelf)#0' : ''}
  ->fail %if node>=950272
  %if k=11 %then %start
   ->fail %if off>=c %or off&1#0
   enter(string(p+12),11,pc,gp,pc+off)
  %finish %else %start
   %if k=14 %then %start
    ->fail %unless 0<sz<=d+l-off
    %if common(string(p+12))=0 %start
     list(5,a,sz,string(p+12))
     enter(string(p+12),14,a,0,0)
    %finish %else %start
     list(6,a,sz,string(p+12))
     errors=1
    %finish
   %finish %else %start
    ->fail %if off>d-4 %or off&3#0
    %if k=16 %then %start
     ->fail %if off>d-8
     integer(a)=stacklink
     stacklink=a
     integer(a+4)=${impiStackEnd}
    %finish %else %start
     %if 18<=k<=21 %then %start
      integer(a)=integer(a)+area(k)
     %finish %else %start
      ->fail %unless k=12 %or k=13 %or k=15
     %finish
    %finish
   %finish
  %finish
  p=p+24
 %repeat
${library ? ' m=m+1' : ''}
%repeat
${library ? '->fail %unless p=last %or (request=0 %and high=6)' : '->fail %unless p=last'}
${library ? '->linkmore %if request#0' : ''}
${eightE || march ? 'byteinteger(top)=0' : ''}
! Follow INTPERMS' own chain of external references.
r=integer(h+8)
%cycle i=1,1,2
 ->fail %unless 0<r<=56 %and r&3=0
 ->fail %if byteinteger(g+r+20)>8
 t=find(string(g+r+20),11)
 ->fail %if t=0
 copy(g+r+4,t,12)
 r=integer(g+r)
%repeat
->fail %unless r=0
! The existing Usercode DYNAMIC entry expects 28-byte routine entries.
! Its last word is zero for modules already in store.
dyn=950272
t=tab
%while t<top %cycle
 %if integer(t+24)=11 %then %start
  copy(dyn,t,24)
  integer(dyn+24)=0
  dyn=dyn+28
 %finish
 t=t+28
%repeat
byteinteger(dyn)=0
ref=983040
! Pass two resolves static imports and prepares first-call binding.
${library ? `linkmore: %cycle m=low,1,high
 gp=global(m)` : `%cycle m=0,1,${lastModule}
 gp=327680+m*8192`}
 p=first(m)
 %cycle i=1,1,num(m)
  k=integer(p)
  off=integer(p+8)
  a=gp+off
  %if k=15 %then %start
   commonhead=common(string(p+12))
   sz=integer(p+4)
   ->fail %if node>=950272
   %if commonhead=0 %start
    list(9,0,0,string(p+12))
    errors=1
   %finish %else %start
    %if sz>integer(commonhead+8) %start
     list(10,a,sz,string(p+12))
     errors=1
    %finish %else integer(a)=integer(a)+integer(commonhead+4)
   %finish
  %finish
  %if k=13 %then %start
   ->fail %if off>limit(m)-12 %or ref>=1048544
   ->fail %if node>=950272
   list(8,a,0,string(p+12))
   integer(ref+4)=a
   string(ref+12)=string(p+12)
   integer(a)=ref
   integer(a+4)=950272
   integer(a+8)=${impiEntry + loader.symbols.get('DYNAMIC')}
${library ? `   %if m>=7 %and integer(shelf)#0 %then %start
    ->fail %if off>limit(m)-16
    ! IMP918S CXREF reserves four words. SINTS DYNAMIC LOAD
    ! reads the name through word four, then replaces words 1..3.
    integer(a)=a
    copy(a+4,dest+4,8)
    integer(a+12)=ref+12
   %finish` : ''}
   ref=ref+24
  %finish
  %if k=12 %then %start
   ->fail %if off>limit(m)-12
   t=find(string(p+12),11)
${library ? `   %if request#0 %and user(string(p+12))#0 %then t=user(string(p+12))` : ''}
${eightE ? `! Only SINTS requests bytes. IGBYTE itself imports INTSYSS IIGEN.
   t=find("S#IGBYTE",11) %if m=0 %and string(p+12)="S#IIGEN"` : ''}
   %if t=0 %then %start
${library ? '    ->fail %if m>=7 %and integer(shelf)#0 %and off>limit(m)-16' : ''}
    ->fail %if node>=950272
    list(7,${eightE || march ? '0' : 'a'},0,string(p+12))
    integer(a)=rt
    integer(a+4)=0
    integer(a+8)=${service('FAIL')}
${library ? '    integer(a+12)=p+12 %if request#0' : ''}
   %finish %else copy(a,t,12)
  %finish
  p=p+24
 %repeat
%repeat
->fail %if errors#0
${library ? `%if request#0 %then %start
bindcall:
 t=user(string(request+4))
 t=find(string(request+4),11) %if t=0
 integer(integer(env+88))=1
 %if t#0 %then %start
  copy(dest,t,12)
  integer(integer(env+88))=0
 %finish
 integer(${service('STKHEAD')})=stacklink
 slot=env
 x=${service('LIBBACK')}
 *L_2,SLOT
 *L_14,X
 *BCR_15,14
%finish` : ''}
t=find("${march ? 'S#MDIAG' : 'S#I8DIAG'}",11)
->fail %if t=0
copy(${service('DDESC')},t,12)
copy(${service('PDESC')},find("S#I8PERM",11),12)
x=file+4
i=byteinteger(${impiSelector})
%if i#0 %then x=file+${analyserOffset}-(i-1)*12
t=find(string(x),11)
->fail %if t=0
copy(${service('INITIAL') + 4},t,12)
integer(${service('STKHEAD')})=stacklink
integer(401508)=405504
integer(401608)=405520
integer(3400)=6000000
integer(3404)=7000000
${library ? `userbase=top
integer(${service('LIBENV')})=env %if integer(shelf)#0
slot=env
x=rt
*L_1,SLOT
! The next four instructions occupy 4+4+4+2 bytes.
*BALR_15,0
*LA_15,14(15)
*STM_4,15,16(1)` : 'x=rt'}
*L_12,X
*BCR_15,12
${library ? "reenter: ->oncall" : ""}
fail: *SVC_255
%endofprogram`;
};
// Also used by the standalone P1 command loader for POP2OBJ.
export const sectionCopy = `%routine copy(%integer dest,source,len)
 %while len>=256 %cycle
  *L_1,DEST
  *L_2,SOURCE
  *MVC_0(256,1),0(2)
  source=source+256
  dest=dest+256
  len=len-256
 %repeat
 %while len>0 %cycle
  integer(dest)=integer(source)
  dest=dest+4
  source=source+4
  len=len-4
 %repeat
%end
`;
export const catalogueReader = `! Read the program file's linkage heads. The local PACKOBJ writer
! emits lists 1,2,3,6,7. The linker below still consumes LPUT records.
%integerfn object(%integer at)
 %constinteger b=5308416
 %integer g,l,c,d,j,p,t,r,base,width,first,used,lo,hi,n
 n=integer(b)
 %result=0 %unless 64<=n<=131072 %and n&7=0
 g=integer(b+8)
 l=integer(b+12)
 %result=0 %unless 16<g<=n-48 %and g+16<=l<=n-32
 c=integer(b+g+12)
 d=integer(b+g+8)
 %result=0 %unless 0<c<=g-16 %and 16<=d<=l-g
 %result=0 %if (g!l!c!d)&7#0 %or integer(b+l)#7
 first=l
 used=0
 r=at+24+l-16
 %result=0 %if r>4194304
 ! First find the start of the GLA reference lists.
 %cycle j=2,1,3
  p=integer(b+l+4*j)
  %while p#0 %cycle
   %result=0 %unless d<=p<=l-g-40 %and used<l
   first=p+g %if p+g<first
   used=used+40
   p=integer(b+g+p)
  %repeat
 %repeat
 %result=0 %if first+used#l
 integer(at)=c
 integer(at+4)=d
 integer(at+8)=0
 integer(at+12)=g-16-c
 integer(at+16)=first-g-d
 copy(at+24,b+16,c)
 copy(at+24+c,b+g,d)
 copy(at+24+c+d,b+16+c,g-16-c)
 copy(at+8+g+d,b+g+d,first-g-d)
 r=at+8+first
 t=r
 %cycle j=1,1,7
  base=l
  lo=32
  hi=n-l
  width=32
  %if j=2 %or j=3 %then %start
   base=g
   lo=d
   hi=l-g
   width=40
  %finish
  width=16 %if j=7
  p=integer(b+l+4*j)
  %if j=6 %then %start
   %result=0 %if t>4194280
   integer(t)=16
   integer(t+4)=0
   integer(t+8)=p
   integer(t+12)=0
   t=t+24
   p=0
  %finish
  %while p#0 %cycle
   %result=0 %unless lo<=p<=hi-width %and p&7=0 %and t<=4194280
   %result=0 %if t-r>=98304
   p=b+base+p
   %if j=7 %then %start
    copy(t,p+4,12)
    integer(t+12)=0
   %finish %else %start
    %result=0 %unless j<=3 %and 1<=byteinteger(p+20)<=8
    integer(t)=j+10
    copy(t+12,p+20,12)
    %if j=1 %then %start
     integer(t+4)=0
     integer(t+8)=integer(p+12)
    %finish %else %start
     integer(t+4)=integer(p+36)
     integer(t+8)=integer(p+32)
    %finish
   %finish
   t=t+24
   p=integer(p)
  %repeat
 %repeat
 integer(at+20)=(t-r)//24
 %result=t
%end
%integerfn receive(%string(8) name,%integer at)
 %integer buf,z
 buf=env+128
 *L_3,BUF
 *STD_0,32(3)
 *STD_2,40(3)
 *STD_4,48(3)
 *STD_6,56(3)
 *XC_0(32,3),0(3)
 integer(buf)=169<<16
 string(buf+12)=name
 byteinteger(buf+29)=81
 byteinteger(buf+31)=6
 *L_3,BUF
 *LD_0,0(3)
 *LD_2,8(3)
 *LD_4,16(3)
 *LD_6,24(3)
 *SVC_254
 *L_3,BUF
 *STD_2,8(3)
 z=0
 %if integer(buf+12)=0 %then %start
  z=object(at)
  integer(buf)=170<<16
  string(buf+12)=name
  *L_3,BUF
  *LD_0,0(3)
  *LD_2,8(3)
  *LD_4,16(3)
  *SVC_254
 %finish
 *L_3,BUF
 *LD_0,32(3)
 *LD_2,40(3)
 *LD_4,48(3)
 *LD_6,56(3)
 %result=z
%end
`;
