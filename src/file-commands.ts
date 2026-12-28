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
  %if byteinteger(p+15)=76 %then send("LIB   ") %else %start
   %if byteinteger(p+15)=79 %then send("OBJECT") %else send("SOURCE")
  %finish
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
 %integer i,p,n,bytes,stage,a,b,x,count,body
 %string(8) old
 %if integer(1028)=14 %then %start
  stage=229376
  stage=1100000 %if string(first)="DIRS"
  stage=1110000 %if string(first)="SUPERS"
  stage=1120000 %if string(first)="BOOTS"
  stage=233472 %if string(first)="POPRTS"
  stage=254000 %if string(first)="INTPERMS"
  stage=245776 %if string(first)="PERMRTS"
  integer(stage-4)=0
  n=0
 %finish %else %start
  %if byteinteger(1664)#0 %start
   names
   %return %if integer(status)#0
   p=integer(directory)
   %cycle i=1,1,integer(parm+4)
    %if string(p)=string(1664) %start
     fail("Listing file already exists")
     %return
    %finish
    p=p+20
   %repeat
  %finish
  %if integer(1524)>=2 %then %start
   names
   %return %if integer(status)#0
   n=integer(parm+4)
   p=integer(directory)
   %while n>0 %cycle
    %if string(p)=string(second) %then %start
     %if byteinteger(p+15)#83 %then %start
      fail("LPUT target must be text")
      %return
     %finish
     old=string(first)
     string(first)=string(second)
     fetch(83)
     string(first)=old
     %return %if integer(status)#0
     x=integer(window)
     %if integer(x+4)#x'534C5055' %or byteinteger(x+8)#84 %then %c
      fail("LPUT would replace source")
     names
     %exit
    %finish
    p=p+20
    n=n-1
   %repeat
  %finish %else target(string(second))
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
 %if integer(1028)=8 %and byteinteger(1664)#0 %start
  ! The P1 compiler exit appends the listing to the object or fault report.
  p=integer(1364)-16
  a=integer(1348)
  n=integer(p+12)
  %unless 0<n<=65531 %start
   fail("Listing exceeds one segment or empty")
   %return
  %finish
  integer(a)=n
  integer(1480)=p+integer(p)+16
  integer(1480)=p+48+integer(p+8)+24*integer(p+36) %if integer(708)=1
  integer(1484)=a+4
  integer(1488)=n
  integer(1492)=0
  *BAL_15,848
  byteinteger(1024)=3
  string(first)=string(1664)
  save
  %return %if integer(status)#0
 %finish
 %return %unless integer(708)=1
 %if integer(1028)=14 %then %start
  ! Preserve the assembler output outside the connection and link workspaces.
  integer(1480)=integer(1364)
  bytes=2936
  bytes=1696 %if stage=254000
  bytes=8208 %if stage=245776 %or stage>=1100000
  %return %unless integer(integer(1364)-8)=bytes
  integer(1484)=stage
  integer(1488)=bytes
  integer(1492)=0
  *BAL_15,848
  integer(stage-4)=bytes
  %return
 %finish
 ! LPUT captures sections and raw link records before PACKOBJ.
 ! Printable nibble pairs keep binary records in ordinary source files.
 %if integer(1524)>=2 %then %start
  p=integer(1364)
  count=integer(p-12)
  body=integer(p-8)
  bytes=body+24*integer(p+20)+24
  %unless 24<bytes<=229352 %then %start
   fail("Bad LPUT length")
   %return
  %finish
  a=integer(1348)
  integer(a)=2*bytes+4
  integer(a+4)=x'4C505554'
  a=a+8
  %cycle b=0,1,bytes-1
   p=p+8 %if b=24
   x=byteinteger(p+b)
   byteinteger(a)=65+(x>>4)
   byteinteger(a+1)=65+(x&15)
   a=a+2
  %repeat
  byteinteger(1024)=3
  string(first)=string(second)
  save
  ! A three-segment output connection covers the compiler report.
  p=integer(1364)
  integer(p-16)=0
  integer(p-12)=count
  integer(p-8)=body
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
! Local library index, 4096 bytes per file. The first 8 bytes are a
! catalogue header. Read pages into scratch before visiting child files.
%externalroutine library
 %constinteger active=1310,page=2490368,out=2555904,seen=2564096
 %integer op,w,p,q,j,n,b,used
 %string(8) id,head
 %integerfn locate(%string(8) name)
  %integer a
  a=integer(1068)
  %cycle
   %result=a %if string(a)=name
   a=a+24
   %result=0 %if a>=integer(1068)+1920
  %repeat
 %end
 %routine move(%integer to,from)
  %integer i
  %cycle i=1,1,16
   *L_1,TO
   *L_2,FROM
   *MVC_0(256,1),0(2)
   to=to+256
   from=from+256
  %repeat
 %end
 %routine access(%string(8) key,%integer dest,rw)
  %integer bad
  string(first)=key
  restore
  byteinteger(parm+17)=32
  byteinteger(parm+19)=rw
  service(169)
  %if integer(parm)#0 %start
   fail("Cannot connect ".key)
   %return
  %finish
  bad=0
  %if rw=2 %start
   bad=1 %unless byteinteger(parm+9)=76 %and integer(w)=4096
   bad=1 %unless integer(w+4)=X'4C343735'
   bad=1 %unless 0<=integer(w+8)<=126 %and 0<=integer(w+12)<=5
   move(dest,w) %if bad=0
  %finish %else move(w,dest)
  restore
  service(170)
  fail("Invalid library ".key) %if bad#0 %or integer(parm)#0
 %end
 %routine associate(%integer dest,%string(8) entry,file,%integer strict)
  %integer t,l
  l=integer(dest+8)
  t=dest+64
  %while t<dest+64+32*l %cycle
   %if string(t)=entry %then %start
    fail("Duplicate entry ".entry) %if strict#0 %and string(t+12)#file
    %return
   %finish
   t=t+32
  %repeat
  %if l=126 %then fail("Library index full") %and %return
  string(t)=entry
  string(t+12)=file
  integer(t+28)=0
  integer(dest+8)=l+1
 %end
 %routine insert(%integer dest,a,strict)
  %integer x,end
  x=integer(1080)+((a-integer(1068))//24)*1024
  end=x+1017
  %while x<end %and byteinteger(x)#0 %cycle
   associate(dest,string(x),string(a),strict)
   %return %if integer(status)#0
   x=x+9
  %repeat
 %end
 %routine walk(%string(8) name,%integer depth)
  %integer x,y,t
  %return %if integer(status)#0
  %if depth>=16 %then fail("Library nesting too deep") %and %return
  x=0
  %while x<used %cycle
   %return %if string(seen+12*x)=name
   x=x+1
  %repeat
  %if used>=80 %then fail("Too many libraries") %and %return
  string(seen+12*used)=name
  used=used+1
  y=page+4096*depth
  access(name,y,2)
  %return %if integer(status)#0
  t=y+64
  %while t<y+64+32*integer(y+8) %cycle
   associate(out,string(t),string(t+12),0)
   %return %if integer(status)#0
   t=t+32
  %repeat
  x=0
  %while x<integer(y+12) %cycle
   walk(string(y+16+x*9),depth+1)
   x=x+1
  %repeat
 %end
 w=integer(window)
 op=integer(1028)
 head=string(active)
 id=string(first)
 %if byteinteger(1024)=2 %and op=19 %then %start
  ! Keep the flattened index clear of the file window and BUILD staging.
  used=0
  %cycle j=out,4,out+4092
   integer(j)=0
  %repeat
  walk(head,0)
  move(241664,out) %if integer(status)=0
  %return
 %finish
 %if byteinteger(1024)=16 %then %start
  %cycle j=out,4,out+4092
   integer(j)=0
  %repeat
  used=0
  p=0
  %if id#"" %start
   p=locate(id)
   %if p=0 %then fail("File not found - ".id) %and %return
   %if byteinteger(p+15)#79 %then %c
    fail("An object file is required") %and %return
   insert(out,p,0)
   %if integer(out+8)=0 %then %c
    fail("Expected an external routine") %and %return
  %finish
  %if head#"" %then walk(head,0) %else %start
   ! Compatibility with older sessions using an implicit catalogue.
   q=integer(1068)
   %while q<integer(1068)+1920 %cycle
    %if q#p %and byteinteger(q+15)=79 %then insert(out,q,0)
    %return %if integer(status)#0
    q=q+24
   %repeat
  %finish
  %if integer(status)=0 %then %start
   integer(out)=integer(out+8)
   move(241664,out)
   byteinteger(1124)=3
  %finish
  %return
 %finish
 %if op=15 %then %start
  ! A cached command may have different dependencies in another tree.
  service(243)
  %if id="" %then string(active)="" %and %return
  %if locate(id)=0 %then %start
   restore
   integer(parm+12)=16
   service(162)
   %if integer(parm)#0 %then fail("Cannot create library") %and %return
   %cycle j=page,4,page+4092
    integer(j)=0
   %repeat
   integer(page)=4096
   integer(page+4)=X'4C343735'
   access(id,page,3)
   integer(change)=1
  %finish %else access(id,page,2)
  %return %if integer(status)#0
  string(active)=id
  send("USERLIB ".id)
  %return
 %finish
 %if head="" %then fail("Select a library with USERLIB") %and %return
 access(head,page,2)
 %return %if integer(status)#0
 %if op=16 %then %start
  p=locate(id)
  %if p=0 %then fail("File not found - ".id) %and %return
  %if byteinteger(p+15)#79 %then %c
    fail("An object file is required") %and %return
  %if byteinteger(integer(1080)+((p-integer(1068))//24)*1024)=0 %then %c
   fail("Expected an external routine") %and %return
  ! Replace this file's old associations on reinsertion.
  q=page+64
  b=q
  %while q<page+64+32*integer(page+8) %cycle
   %if string(q+12)#id %then %start
    string(b)=string(q)
    string(b+12)=string(q+12)
    b=b+32
   %finish
   q=q+32
  %repeat
  integer(page+8)=(b-page-64)//32
  insert(page,p,1)
 %finish %else %start
  n=integer(page+12)
  j=0
  j=j+1 %while j<n %and string(page+16+9*j)#id
  %if op=17 %start
   %if id=head %or j<n %then fail("Already in library") %and %return
   %if n=5 %then fail("Library append list full") %and %return
   access(id,out,2)
   %return %if integer(status)#0
   string(page+16+9*n)=id
   integer(page+12)=n+1
  %finish %else %start
   %if j=n %then fail("Library not appended") %and %return
   %while j<n-1 %cycle
    string(page+16+9*j)=string(page+25+9*j)
    j=j+1
   %repeat
   integer(page+12)=n-1
  %finish
 %finish
 %return %if integer(status)#0
 access(head,page,3)
 integer(change)=1 %if integer(status)=0
%end
%endoffile
`;
