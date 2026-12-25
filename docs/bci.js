export const bciSource = `%begin
! Reconstructed terminal BCI. Absolute byte addresses in the P1 caller.
%constinteger result=1028,arg=1032,dsn=1037,parm=1048,line=1536
%conststring(8)%array verb(1:11)="HELP","FILES","NEW","EDIT","LIST",%c
 "RENAME","DESTROY","IMP","RUN","LOGOFF","JOBS"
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
%integer p,last,k,bracket,c
%string(8) word,a,b
%routine spaces
 p=p+1 %while byteinteger(p)=32 %or byteinteger(p)=9
%end
%routine token
 word=""
 %cycle
  c=byteinteger(p)
  c=c-32 %if 97<=c<=122
  %return %unless 65<=c<=90 %or 48<=c<=57
  %exit %if length(word)=8
  word=word.tostring(c)
  p=p+1
 %repeat
 word=""
%end
integer(result)=0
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
token
! An alias that can be changed in the guest to identify a rebuilt BCI.
word="FILES" %if word="DIR"
%if word="ASSEMBLE" %then %start
 k=14
 ->found
%finish
%if word="INSTALL" %then %start
 k=13
 ->found
%finish
%cycle k=1,1,11
 ->found %if word=verb(k)
%repeat
! Look up an external command only on execution, after built-ins.
->done %if word="" %or byteinteger(1024)#2
k=12
string(parm)=word
found:
integer(result)=k
c=byteinteger(p)
->syntax %unless c=0 %or c=32 %or c=9 %or c=40
spaces
bracket=0
%if byteinteger(p)=40 %then %start
 bracket=1
 p=p+1
 spaces
%finish
integer(arg)=p
last=p
last=last+1 %while byteinteger(last)#0
%if bracket=1 %then %start
 ->syntax %if last=p %or byteinteger(last-1)#41
 last=last-1
 byteinteger(last)=0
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
token
->badname %if word=""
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
%if k=6 %or k=8 %then %start
 ->pair %unless byteinteger(p)=44
 p=p+1
 spaces
 token
 b=word
 ->pair %if b="" %or b=a
 string(parm+9)=b
 spaces
%finish
->badname %if p#last
request:
%if byteinteger(1024)=2 %then %start
 string(1292)=a
 string(1301)=b %if k=6 %or k=8
 %if k=13 %then %start
  loadobj
  ->done %unless integer(1320)=3
  byteinteger(1024)=11
  build
  integer(1284)=0
  string(1292)=a
  ->done
 %finish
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
%endofprogram
`;
