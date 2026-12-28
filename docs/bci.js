import { hashCommand } from './hash-command.js?v=75b4dca2f63e';
export const bciSource = `%begin
! Reconstructed terminal BCI. Absolute byte addresses in the P1 caller.
%constinteger result=1028,arg=1032,dsn=1037,parm=1048,line=1536
! Reconstructed MANAGR.BASELIB. Local dispatch number at entry +24.
! #BCI supplies the resident BASEFILE command bodies on this volume.
%constinteger baselib=237568,userindex=241664
%conststring(10)%array verb(1:18)="HELP","FILES","NEW","EDIT","LIST",%c
 "RENAME","DESTROY","IMP","RUN","LOGOFF","JOBS","","INSTALL","ASSEMBLE",%c
 "USERLIB","INSERTFILE","APPENDLIB","REMOVELIB"
%externalroutinespec library
%externalroutinespec build
%externalroutinespec imp
%externalroutinespec run
%externalroutinespec loadobj
%externalroutinespec save
%externalroutinespec files
%externalroutinespec list
%externalroutinespec new
%externalroutinespec edit
%externalroutinespec rename
%externalroutinespec destroy
%integer p,last,k,bracket,c,vector,n
%string(63) hasharg
${hashCommand}
%string(10) word
%string(8) a,b
%routine spaces
 p=p+1 %while byteinteger(p)=32 %or byteinteger(p)=9
%end
%routine token
 word=""
 %cycle
  c=byteinteger(p)
  c=c-32 %if 97<=c<=122
  %return %unless 65<=c<=90 %or 48<=c<=57
  %exit %if length(word)=10
  word=word.tostring(c)
  p=p+1
 %repeat
 word=""
%end
%integerfn lookup(%integer page)
 %integer t
 t=page+64
 %while t<page+64+32*integer(page+8) %cycle
  %result=t %if string(t)=word
  t=t+32
 %repeat
 %result=0
%end
integer(result)=0
! The resident profile queues process start and console login reports.
%if byteinteger(1024)=10 %and integer(1532)=1 %then %start
 %cycle p=2035712,32,2035744
  integer(parm)=p
  byteinteger(dsn)=217
  *BAL_15,256
  ->done %unless integer(parm)=0
 %repeat
 ->done %unless byteinteger(2035715)=1 %and integer(2035724)=0
 ->done %unless integer(2035728)=2031616 %and integer(2035732)=32
 ->done %unless byteinteger(2035747)=6 %and integer(2035756)>0
%finish
%if byteinteger(1024)=10 %or integer(baselib)#4096 %then %start
 last=baselib+64
 %cycle k=1,1,18
  %unless verb(k)="" %then %start
   string(last)=verb(k)
   string(last+12)="BASEFILE"
   integer(last+24)=k
   last=last+32
  %finish
 %repeat
 ! Local resident runtime exports. Offsets refer to this MINPERM image.
 string(last)="I#PERM"
 string(last+12)="#PERM"
 integer(last+24)=0
 last=last+32
 string(last)="S#IOCP"
 string(last+12)="#PERM"
 integer(last+24)=1512
 last=last+32
 integer(baselib+8)=(last-baselib-64)//32
 integer(baselib+4)=X'4C343735'
 integer(baselib)=4096
%finish
! A compiled call supplies an already resolved verb and a counted string.
%if byteinteger(1024)=17 %then %start
 k=integer(line+64)
 ->syntax %unless 5<=k<=7 %and 0<byteinteger(line)<=63
 ->syntax %if integer(1376)&(1<<k)=0
 %cycle c=1,1,byteinteger(line)
  ->syntax %unless 32<=byteinteger(line+c)<=126
 %repeat
 integer(result)=k
 p=line+1
 byteinteger(p+byteinteger(line))=0
 bracket=0
 spaces
 ->arguments
%finish
%if byteinteger(1024)=16 %start
 string(1292)=string(line)
 library
 ->done
%finish
%if byteinteger(1024)=10 %then %start
 integer(1520)=1
 ->done
%finish
%if byteinteger(1024)>=3 %then %start
 %if byteinteger(1024)>=7 %then %start
  build
  ->done
 %finish
 string(1292)=string(line)
 %if byteinteger(1024)=5 %then loadobj %else save
 ->done
%finish
p=line
integer(1985028)=0
! The local .ECCE deck spelling uses the same E entry and stream as the terminal.
vector=1985024
%if byteinteger(p)=46 %and byteinteger(1024)=2 %then %start
 p=p+1
 token
 ->syntax %unless word="ECCE"
 spaces
 token
 ->badname %unless 1<=length(word)<=8
 a=word
 ->syntax %unless byteinteger(p)=44
 p=p+1
 token
 ->badname %unless 1<=length(word)<=8
 b=word
 ->syntax %unless byteinteger(p)=44
 p=p+1
 token
 ->badname %unless 1<=length(word)<=8
 ->syntax %unless byteinteger(p)=0
 string(1292)=b
 new
 %unless integer(1320)=2 %then %start
  hasharg="Choose a new ECCE output file"
  integer(1324)=addr(hasharg)+1
  integer(1328)=length(hasharg)
  ->done
 %finish
 integer(1320)=0
 string(1292)=word
 list
 ->done %if integer(1320)#0
 n=integer(1328)
 ->syntax %unless 1<=n<=65531
 ->syntax %unless byteinteger(integer(1324)+n-1)=10
 integer(1480)=integer(1324)
 integer(1484)=2949120
 integer(1488)=n
 integer(1492)=0
 *BAL_15,848
 integer(vector+44)=2949120
 integer(vector+504)=2949120+n
 integer(1328)=0
 hasharg=a."/".b
 ->starte
%finish
%if byteinteger(p)=35 %then %start
 integer(result)=20
 integer(arg)=line
 ->done %unless byteinteger(1024)=2
 p=p+1
 token
 spaces
 hasharg=""
 %if byteinteger(p)=40 %then %start
  p=p+1
  spaces
  %while 32<byteinteger(p)<=126 %and byteinteger(p)#41 %cycle
   ->syntax %if length(hasharg)>=63
   c=byteinteger(p)
   c=c-32 %if 97<=c<=122
   hasharg=hasharg.tostring(c)
   p=p+1
  %repeat
  spaces
  ->syntax %unless byteinteger(p)=41
  p=p+1
  spaces
 %finish
 ->syntax %unless byteinteger(p)=0
 hashcommand(word,hasharg)
 ->done
%finish
token
! Search the nominated tree before parsing BASEFILE arguments. Allow
! USERLIB to detach a damaged tree. Longer verbs cannot be object
! entries. REMOVELIB must work even if an appended file is gone.
%if byteinteger(1024)=2 %and byteinteger(1310)#0 %and %c
 length(word)<=8 %and word#"USERLIB" %then %start
 integer(result)=19
 library
 ->done %if integer(1320)#0
 ! Finish the internal index reads before issuing the command request.
 byteinteger(332)=0
 %cycle k=1036,4,1064
  integer(k)=0
 %repeat
 integer(result)=0
 ->external %if lookup(userindex)#0
%finish
! An alias that can be changed in the guest to identify a rebuilt BCI.
word="FILES" %if word="DIR"
integer(vector+4)=1 %if word="CHECK"
integer(vector+4)=2 %if word="SOAP"
integer(vector+4)=3 %if word="LAYOUT"
integer(vector+4)=4 %if word="CONFER"
integer(vector+4)=5 %if word="DSKCLC" %or word="DESKCALC"
integer(vector+4)=6 %if word="AML"
integer(vector+4)=7 %if word="E78"
integer(vector+4)=8 %if word="PEEP"
integer(vector+4)=9 %if word="RECAP"
k=21 %and ->found %if word="E" %or integer(vector+4)#0
k=lookup(baselib)
%if k#0 %then k=integer(k+24) %and ->found
->badname %if length(word)>8
->done %if word="" %or byteinteger(1024)#2
external:
k=12
string(parm)=word
found:
integer(result)=k
%if k=10 %and byteinteger(1024)=2 %start
 integer(884736)=0
 %cycle n=1987624,20,1987764
  integer(n)=0
 %repeat
%finish
c=byteinteger(p)
->syntax %unless c=0 %or c=32 %or c=9 %or c=40
spaces
bracket=0
%if byteinteger(p)=40 %then %start
 bracket=1
 p=p+1
 spaces
%finish
arguments:integer(arg)=p
last=p
last=last+1 %while byteinteger(last)#0
%if bracket=1 %then %start
 ->syntax %if last=p %or byteinteger(last-1)#41
 last=last-1
 byteinteger(last)=0
%finish
%if k=21 %then %start
 ->done %unless byteinteger(1024)=2
 ->syntax %if 4<=integer(vector+4)<=6 %and last#p
 ->syntax %if integer(vector+4)=9 %and last#p
 ->syntax %if integer(vector+4)=8 %and last-p>49
 ->syntax %if last-p>63
 hasharg=""
 %while p<last %cycle
  c=byteinteger(p)
  c=c-32 %if 97<=c<=122
  hasharg=hasharg.tostring(c)
  p=p+1
 %repeat
 integer(vector+44)=0
 integer(vector+504)=0
starte:
 ->syntax %unless integer(vector)=X'45434345'
 integer(result)=21
 ->syntax %unless integer(983040)=X'4C415445'
 integer(vector+8)=0
 integer(vector+12)=0
 integer(1324)=integer(1336)
 ! Install MINPERM resolution and redirect PRINTTEXT while E owns input.
 *STM_4,14,16(11)
 *LA_1,hasharg
 *MVC_64(64,11),0(1)
 *L_1,vector
 *MVC_508(8,1),112(12)
 *MVC_516(256,1),944(12)
 *MVC_772(120,1),1200(12)
 *MVC_112(8,12),48(1)
 *MVC_944(256,12),56(1)
 *MVC_1200(120,12),312(1)
 *MVC_2112(64,1),3000
 *MVC_3000(64,0),2048(1)
 *MVC_480(24,1),3064
 *MVC_3064(24,0),456(1)
 *MVC_444(12,1),3100
 *MVC_3100(12,0),432(1)
 *LM_12,14,32(1)
 *BALR_15,14
 *LM_4,14,16(11)
 *L_1,vector
 *MVC_3100(12,0),444(1)
 *MVC_3064(24,0),480(1)
 *MVC_3000(64,0),2112(1)
 *MVC_112(8,12),508(1)
 *MVC_944(256,12),516(1)
 *MVC_1200(120,12),772(1)
 integer(result)=21
 ->syntax %if integer(vector+2220)#0 %and integer(vector+4)=3
 save %if integer(vector+12)=1
 ->done
%finish
%if k=12 %then %start
 integer(1288)=p
 byteinteger(dsn)=242
 ->done
%finish
%if k<=2 %or k=10 %or k=11 %then %start
 ->syntax %if p#last
 files %if k=2
 ->done
%finish
%if k=15 %and p=last %then a="" %and ->request
token
->badname %if word="" %or length(word)>8
a=word
string(parm)=a
%if k=9 %then %start
 %if p#last %then %start
  c=byteinteger(p)
  ->syntax %unless c=32 %or c=9 %or c=44
  p=p+1
 %finish
 integer(1288)=p
 ->request
%finish
spaces
%if k=5 %and byteinteger(p)=44 %then %start
 p=p+1
 spaces
 ->syntax %unless byteinteger(p)=46
 p=p+1
 token
 ->syntax %unless word="TT"
 spaces
%finish
%if k=6 %or k=8 %then %start
 ->pair %unless byteinteger(p)=44
 p=p+1
 spaces
 token
 ->pair %if length(word)>8
 b=word
 ->pair %if b="" %or b=a
 string(parm+9)=b
 spaces
 integer(1524)=0
 string(1664)=""
 %if k=8 %and byteinteger(p)=44 %then %start
  p=p+1
  spaces
  token
  integer(1524)=1 %if word="MON"
  integer(1524)=2 %if word="LPUT"
  integer(1524)=3 %if word="LPUTOPT"
  integer(1524)=4 %if word="LPUTMON"
  %if integer(1524)=0 %start
   ->syntax %unless 1<=length(word)<=8
   ->syntax %if word=a %or word=b
   string(1664)=word
  %finish
  spaces
 %finish
%finish
%if k=13 %then %start
 b=""
 %if byteinteger(p)=44 %then %start
  p=p+1
  spaces
  token
  ->syntax %unless word="STAGE"
  b=word
  spaces
 %finish
%finish
->badname %if p#last
request:
%if byteinteger(1024)=2 %or byteinteger(1024)=17 %then %start
 string(1292)=a
 string(1301)=b %if k=6 %or k=8
 %if k=13 %then %start
  loadobj
  ->done %unless integer(1320)=3
  byteinteger(1024)=11
  build
  ! Preserve the guest linker output without replacing the running BCI.
  %if b="STAGE" %and integer(1320)=11 %then %start
   integer(1480)=integer(1356)
   integer(1484)=1179648
   integer(1488)=integer(integer(1356)+12)+16
   integer(1492)=0
   *BAL_15,848
   integer(1320)=0
  %finish
  integer(1284)=0
  string(1292)=a
  ->done
 %finish
 library %if k>=15
 new %if k=3
 edit %if k=4
 list %if k=5
 rename %if k=6
 destroy %if k=7
 imp %if k=8 %or k=14
 run %if k=9
%finish
->done
syntax:
integer(1280)=1
->done
badname:
integer(1280)=2
->done
pair:
integer(1280)=3
done:
%if byteinteger(1024)=17 %then %start
 ! The reply always starts at BUFFER. LIST normally points into the window.
 p=integer(1336)
 last=integer(1328)
 %if integer(1332)#0 %then %start
  integer(1120)=integer(1120)+1
  last=0
 %finish
 %if integer(1280)#0 %then %start
  string(p+2048)="Invalid arguments"
  last=byteinteger(p+2048)
  integer(1324)=p+2049
 %finish
 %if last>2048 %then %start
  string(p+2048)="Listing exceeds terminal buffer"
  last=byteinteger(p+2048)
  integer(1324)=p+2049
 %finish
 %if last>0 %and integer(1324)#p %then %start
  integer(1480)=integer(1324)
  integer(1484)=p
  integer(1488)=last
  integer(1492)=0
  *BAL_15,848
 %finish
 integer(1328)=last
 ! Never return unrelated bytes in the final register block.
 %cycle c=last,1,last+31
  byteinteger(p+c)=0
 %repeat
%finish
%endofprogram
`;
