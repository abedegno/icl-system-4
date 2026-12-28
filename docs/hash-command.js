// ERCC07 NPROC19S, 5 December 1977. The three switch bodies are kept
// here before the IMP 9/18 spelling and terminal output adaptations.
const cases = `CSW(12):

   DIRCALL(161,'MANAGR.BASEFILE',1,0,I)
   PRINTSTRING('BASE FILE RESET TO MANAGR.BASEFILE
')
   SETLIB(0,'SS#LIB',0,I);              ! LOADLIB
   SETLIB(1,'SS#LIB',0,I)
   DIRCALL(161,'MANAGR.BASELIB',5,0,I); ! BASELIB
   -> 1
CSW(23):

   DIRCALL(161,'MANAGR.NEWBASE',1,0,I)
   PRINTSTRING('BASEFILE SET TO MANAGR.NEWBASE
')
   DIRCALL(161,'MANAGR.NEWLIB',5,0,I)
   -> 1
CSW(24):                                ! SETBASE(FILENAME)
   %IF LENGTH(T) > 15 %THEN -> ERR
   CONNECT(T,0,0,0,R,J)
! CONNECT READ MODE
   %IF J # 0 %THEN %START
      PSYSMES(8,J);                     ! CONNECT FAILS
      %RETURN
   %FINISH
   %UNLESS R_FILETYPE = 1 %THEN %START
      PRINTSTRING(T.' IS NOT AN OBJECT FILE
')
      %RETURN
   %FINISH
   DIRCALL(161,T,1,0,I);                ! CHANGE BASEFILE IDENT
   %IF I = 0 %THEN PRINTSTRING('BASEFILE SET TO '.T.'
')
   %RETURN
ERR:

   PRINTSTRING('INVALID PARAM
')
   -> 1
`;
export const hashCommand = `! Local calling convention for HASHCOMMAND.
%routine hashcommand(%string(63) s,t)
%integer i,j,r
%conststring(9)%array label(0:7)="USER NAME","BASE FILE",%c
 "BASE GLA ","MODLIB   ","LOADLIB  ","BASELIB  ","SFI 6","SFI 7"
%switch csw(0:27)
%routine announce(%string(100) text)
 %integer u,w
 w=integer(1336)+integer(1328)
 %cycle u=1,1,length(text)
  byteinteger(w)=charno(text,u)
  w=w+1
 %repeat
 integer(1324)=integer(1336)
 integer(1328)=w-integer(1336)
%end
%routine service(%integer n)
 byteinteger(dsn)=n
 *BAL_15,256
%end
%routine dircall(%integer ep,%string(17) file,%integer slot,z,%c
 %integername flag)
 integer(parm)=slot
 string(parm+4)=file
 service(ep)
 flag=integer(parm)
%end
%routine setlib(%integer ep,%string(15) file,%integer z,%c
 %integername flag)
 dircall(161,file,4-ep,z,flag)
%end
%routine connect(%string(15) file,%integer access,mx,protection,%c
 %integername kind,flag)
 %integer a
 flag=3
 kind=0
 ! Manager files are already mapped by the trial subsystem.
 %if file="MANAGR.BASEFILE" %or %c
  (file="MANAGR.NEWBASE" %and integer(1528)=1) %then %start
  kind=1
  flag=0
  %return
 %finish
 %return %unless 1<=length(file)<=8
 %cycle a=parm,4,parm+16
  integer(a)=0
 %repeat
 string(parm)=file
 integer(parm+16)=x'00200002'
 service(169)
 flag=integer(parm)
 %return %unless flag=0
 kind=1 %if byteinteger(parm+9)=79
 integer(parm)=0
 integer(parm+4)=0
 integer(parm+8)=0
 string(parm)=file
 service(170)
 flag=integer(parm)
%end
%routine psysmes(%integer root,flag)
 announce("CONNECT FAILED ".t.tostring(10))
%end
%routine phex(%integer v)
 %integer h,d
 %cycle h=28,-4,0
  d=(v>>h)&15
  d=d+7 %if d>9
  announce(tostring(48+d))
 %repeat
%end
length(s)=8 %if length(s)>8
%if s="BASE" %then ->csw(12)
%if s="NEWBASE" %then ->csw(23)
%if s="SETBASE" %then ->csw(24)
%if s="LISTSFI" %then ->csw(17)
announce("#".s." INVALID".tostring(10))
1: %return
CSW(17):
 %cycle i=0,1,7
  integer(parm)=i
  service(160)
  %if i=7 %then %start
   announce(label(i).": ")
   phex(integer(parm+4))
   phex(integer(parm+8))
   announce(tostring(10))
   %return
  %finish
   %if i<5 %or byteinteger(parm+4)#0 %then %c
    announce(label(i).": ".string(parm+4).tostring(10))
 %repeat
 ->1
${cases.replaceAll("'", '"').replaceAll('PRINTSTRING', 'ANNOUNCE').replaceAll('R_FILETYPE', 'R')}
%end
`;
