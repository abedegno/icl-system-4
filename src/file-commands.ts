export const fileCommands = `! Trusted BCI file commands. The Director call gate preserves R0-R15.
%constinteger parm=1048,first=1292,second=1301
%constinteger status=1320,data=1324,size=1328,change=1332
%constinteger buffer=1336,directory=1340,window=1344
%routine service(%integer n)
 byteinteger(1037)=n
 *BAL_15,256
%end
%routine send(%string(48) s)
 %integer i,p
 p=integer(buffer)+integer(size)
 %if length(s)>0 %then %start
  %cycle i=1,1,length(s)
   byteinteger(p)=charno(s,i)
   p=p+1
  %repeat
 %finish
 integer(data)=integer(buffer)
 integer(size)=p-integer(buffer)
%end
%routine fail(%string(48) message)
 integer(status)=1
 send(message)
%end
%routine names
 integer(parm)=integer(directory)
 service(173)
 fail("Directory unavailable") %if integer(parm)#0
%end
%externalroutine files
 %integer i,j,k,n,p
 %integerarray order(1:80)
 names
 %return %if integer(status)#0 %or byteinteger(1024)=1
 n=integer(parm+4)
 %if n=0 %then %start
  send("No files")
  %return
 %finish
 p=integer(directory)
 %cycle i=1,1,n
  j=i
  %while j>1 %cycle
   %exit %if string(order(j-1))<=string(p)
   order(j)=order(j-1)
   j=j-1
  %repeat
  order(j)=p
  p=p+20
 %repeat
 %cycle i=1,1,n
  p=order(i)
  send(tostring(10)) %if i>1
  send(string(p))
  %cycle k=byteinteger(p),1,9
   send(" ")
  %repeat
  %if byteinteger(p+15)=79 %then send("OBJECT") %else send("SOURCE")
  k=integer(p+16)
  send("   ")
  %if k>=100 %then send("1") %else send(" ")
  send(tostring(48+k//10-k//100*10))
  send(tostring(48+k-k//10*10))
  send(" pages")
 %repeat
%end
! Director returns its flag and page count over the counted name.
%routine restore
 integer(parm)=0
 integer(parm+4)=0
 integer(parm+8)=0
 integer(parm+12)=0
 integer(parm+16)=0
 string(parm)=string(first)
%end
%externalroutinespec unpack
%routine fetch(%integer kind)
 %integer w,n,exported,marker
 restore
 byteinteger(parm+17)=32
 byteinteger(parm+19)=2
 service(169)
 %if integer(parm)#0 %then %start
  fail("File not found - ".string(first))
  %return
 %finish
 marker=byteinteger(parm+9)
 exported=byteinteger(parm+8)
 w=integer(window)
 n=integer(w)
 restore
 service(170)
 %if integer(parm)#0 %then %start
  fail("Disconnect failed")
  %return
 %finish
 n=0 %if kind=79 %and n>131072
 %if n<1 %or n>458748 %or marker#kind %then %start
  %if kind=83 %then fail("Source file required") %else %c
   fail("An object file is required")
  %return
 %finish
 %if kind=79 %and byteinteger(1024)=2 %and exported#0 %then %start
  fail("Invoke the external routine by name")
  %return
 %finish
 %if kind=79 %then %start
  unpack
  integer(status)=3 %if integer(status)=0
  %return
 %finish
 integer(data)=w+5
 integer(size)=n-1
%end
! Reject a source target before compilation and again before committing.
%routine target(%string(8) key)
 %integer p,n
 names
 %return %if integer(status)#0
 n=integer(parm+4)
 p=integer(directory)
 %while n>0 %cycle
  %if string(p)=key %then %start
   fail("Object would overwrite source") %unless byteinteger(p+15)=79
   %return
  %finish
  n=n-1
  p=p+20
 %repeat
 fail("File index full") %if integer(parm+4)=80
%end
%externalroutine run
 fetch(79)
 %return %unless integer(status)=3
 restore
 service(241)
%end
%externalroutine loadobj
 fetch(79)
%end
%externalroutine save
 %externalroutinespec packobj
 %integer w,p,n,i,kind,limit
 kind=83
 limit=458747
 p=integer(1348)
 %if byteinteger(1024)=4 %or byteinteger(1024)=6 %then %start
  target(string(first))
  %return %if integer(status)#0
  kind=79
  packobj %if byteinteger(1024)=4
  %return %if integer(status)#0
  %if byteinteger(1024)=6 %or integer(integer(1356))#0 %then %start
   unpack
   %return %if integer(status)#0
  %finish
  limit=131072
  p=integer(1356)
 %finish
 n=integer(p)
 %if n<1 %or n>limit %then %start
  fail("File exceeds two segments")
  %return
 %finish
 restore
 i=n
 i=i+5 %if kind=83
 integer(parm+12)=((i+65535)>>16)<<4
 service(162)
 %if integer(parm)#0 %and integer(parm)#3 %then %start
  fail("File index full")
  %return
 %finish
 restore
 byteinteger(parm+17)=32
 byteinteger(parm+19)=3
 service(169)
 %if integer(parm)#0 %then %start
  fail("Connect failed")
  %return
 %finish
 %if kind=83 %then %start
  w=integer(window)
  integer(w)=n+1
  byteinteger(w+4)=kind
  integer(1480)=p+4
  integer(1484)=w+5
  integer(1488)=n
  integer(1492)=0
  *BAL_15,848
 %finish
 restore
 service(170)
 %if integer(parm)#0 %then %start
  fail("Disconnect failed")
  %return
 %finish
 integer(change)=1
 send(string(first)." saved") %if kind=83
%end
%externalroutine imp
 %externalroutinespec prepimp
 %externalroutinespec prepcode
 %integer p,n
 %string(8) old
 %if integer(1028)=14 %then %start
  integer(229372)=0
  n=0
 %finish %else %start
  target(string(second))
  %return %if integer(status)#0
  n=integer(parm+4)
 %finish
 fetch(83)
 %return %if integer(status)#0
 prepimp
 %return %if integer(status)#0
 old=string(first)
 string(first)="#IMP918"
 string(first)="ASSO" %if integer(1028)=14
 p=integer(directory)
 %while n>0 %cycle
  %if string(p)="IMP918" %then %start
   string(first)="IMP918"
   %exit
  %finish
  n=n-1
  p=p+20
 %repeat
 fetch(79)
 string(first)=old
 %return %unless integer(status)=3
 prepcode
 %return %if integer(status)#0
 restore
 string(parm+9)=string(second)
 service(240)
 ! Wait with the IMP frame intact. P2 wakes us through RECEIVE.
 *BAL_15,768
 %return %unless integer(708)=1
 %if integer(1028)=14 %then %start
  ! Preserve the assembler output outside the connection and link workspaces.
  integer(1480)=integer(1364)
  integer(1484)=229376
  integer(1488)=2936
  integer(1492)=0
  *BAL_15,848
  integer(229372)=2936
  %return
 %finish
 byteinteger(1024)=4
 string(first)=string(second)
 save
%end
%externalroutine list
 fetch(83)
%end
%externalroutine edit
 fetch(83)
 integer(status)=2 %if integer(status)=0
%end
%externalroutine new
 %integer p,n
 names
 %return %if integer(status)#0
 n=integer(parm+4)
 p=integer(directory)
 %while n>0 %cycle
  %if string(p)=string(first) %then %start
   fail("File already exists")
   %return
  %finish
  n=n-1
  p=p+20
 %repeat
 integer(status)=2
%end
%externalroutine rename
 service(164)
 %if integer(parm)=4 %then %start
  fail("File already exists")
  %return
 %finish
 %if integer(parm)#0 %then %start
  fail("Cannot rename ".string(first))
 %finish %else %start
  send(string(first)." renamed ".string(second))
  integer(change)=1
 %finish
%end
%externalroutine destroy
 service(163)
 %if integer(parm)#0 %then %start
  fail("Cannot destroy ".string(first))
 %finish %else %start
  send(string(first)." destroyed")
  integer(change)=1
 %finish
%end
%endoffile
`;
