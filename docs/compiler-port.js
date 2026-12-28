import { systemCode } from './system-code.js?v=02ad89ff9d87';
import { base, file, gla, origin } from './imp-object.js?v=13a143d520dd';
// Terminal IMP prepares source in segments 39–46 and sets COMREG in the compiler copy.
// The five descriptors use the same P2 image channel as RUN.
export const prepareSource = `%externalroutine prepimp
 %integer a,p,i,n,c,q,start,finish,found,j
 %string(16) token
 a=39<<16
 p=integer(1324)
 n=integer(1328)
 integer(1328)=0
 integer(1324)=0
 %if n>458747 %then %start
  integer(1320)=10
  %return
 %finish
 ! Preserve archived member bytes, including embedded NULs.
 %if integer(1028)=8 %and integer(1524)>=2 %then %start
  integer(1480)=p
  integer(1484)=a+24
  integer(1488)=n
  integer(1492)=0
  *BAL_15,848
  n=n-1
  ->header
 %finish
 %while n>0 %cycle
  %exit %if byteinteger(p+n-1)>32
  n=n-1
 %repeat
 ! An upper case listing ending in a complete directive can be moved
 ! in blocks. TRT requests the normal quote-aware loop on lower case.
 %if n>16000 %then %start
  start=n
  start=start-1 %while start>0 %and byteinteger(p+start-1)#10
  start=start+1 %while start<n %and byteinteger(p+start)<=32
  %if 10<=n-start<=13 %then %start
   token=""
   %cycle j=start,1,n-1
    token=token.tostring(byteinteger(p+j))
   %repeat
   %if token="%ENDOFPROGRAM" %or token="%ENDOFFILE" %then %start
    integer(1480)=p
    integer(1484)=a+24
    integer(1488)=n
    integer(1492)=1
    *BAL_15,848
    %if integer(1492)=0 %then %start
     byteinteger(a+24+n)=10
     ->header
    %finish
   %finish
  %finish
 %finish
 %if integer(1028)=14 %then %start
  integer(1480)=p
  integer(1484)=a+24
  integer(1488)=n
  integer(1492)=0
  *BAL_15,848
  byteinteger(a+24+n)=10
  ->header
 %finish
 q=0
 found=0
 start=0
 %cycle i=0,1,n
  c=10
  c=byteinteger(p+i) %if i<n
  %if c=10 %then %start
   q=0
   finish=i
   start=start+1 %while start<finish %and byteinteger(a+24+start)<=32
   %while finish>start %cycle
    %exit %if byteinteger(a+23+finish)>32
    finish=finish-1
   %repeat
   %if 10<=finish-start<=13 %then %start
    token=""
    %cycle j=start,1,finish-1
     token=token.tostring(byteinteger(a+24+j))
    %repeat
    found=1 %if token="%ENDOFPROGRAM" %or token="%ENDOFFILE"
   %finish
   start=i+1
  %finish
  %if q=0 %then %start
   c=c-32 %if 97<=c<=122
   q=c %if c=39 %or c=34
  %finish %else %start
   q=0 %if c=q
  %finish
  byteinteger(a+24+i)=c
 %repeat
 %if found=0 %then %start
  integer(1320)=9
  %return
 %finish
! The result word aliases source bytes in the fourth segment.
header: integer(integer(1364)-16)=0
 integer(a)=n+25
 integer(a+4)=24
 integer(a+8)=0
 integer(a+12)=0
 integer(a+16)=0
 integer(a+20)=0
 integer(1152)=a
 integer(1156)=${file}
 integer(1160)=n+25
 ! Compiler low page and MINPERM follow the three input ranges.
 integer(1188)=81920
 integer(1188)=90112 %if n>16000
 integer(1200)=integer(1188)+4096
%end
! Relocate a compiler in the connection window. UNPACK has already
! copied the linkage into the workspace, so COMREG can reuse its bytes.
%externalroutine prepcode
 %integer r,p,endp,k,a,g,c,d,s,x,b,found
 %string(8) id
 integer(1320)=4
 r=integer(1364)
 c=integer(r+4)
 g=integer(r+8)
 d=integer(r+12)
 s=d+integer(r+28)
 %return %if s>3072 %or g+3264>34<<16
 p=r+40
 endp=p+integer(r+32)
 found=0
 %while p<endp %cycle
  k=integer(p)
  a=g+integer(p+8)
  %if k=12 %then %start
   id=string(p+12)
   x=-1
   x=0 %if id="I#PERM"
   x=1320 %if id="S#COMREG"
   x=1400 %if id="S#LPUT"
   x=1512 %if id="S#IOCP"
   x=1500 %if id="S#RECODE"
   %return %if x<0
   found=1 %if x=1400
   integer(a)=${base}
   integer(a+4)=${gla}
   x=1432 %if x=1400 %and integer(1028)=14
   integer(a+8)=${base}+x
   %if x=1500 %and integer(1028)=8 %start
    integer(a)=28104
    integer(a+4)=27848
    integer(a+8)=28104
   %finish
  %finish %else %start
   %if k=16 %then %start
    integer(a)=1
    integer(a+4)=950000
   %finish %else %start
    %return %unless 18<=k<=21
    b=${origin}
    b=${gla} %if k=19 %or k=21
    b=b+c %if k=18
    b=b+d %if k=19
    integer(a)=integer(a)+b
   %finish
  %finish
  p=p+24
 %repeat
 %return %if found=0
 %cycle p=g+s,4,g+3260
  integer(p)=0
 %repeat
 integer(g+3072+108)=x'81007C'
 integer(g+3072+108)=x'81007E' %if integer(1160)>16025
 ! Local MON option keeps SETLINE and scalar tables for IMPI.
 integer(g+3072+108)=x'800038' %if integer(1028)=8 %and integer(1524)=1
 %if integer(1028)=8 %then %start
  integer(g+3072+108)=x'81007C' %if integer(1524)=2
  integer(g+3072+108)=x'810040' %if integer(1524)=3
  integer(g+3072+108)=x'800038' %if integer(1524)=4
 %finish
 integer(g+3072+184)=${file}
 integer(1164)=integer(r)
 integer(1168)=${origin}
 integer(1172)=c+integer(r+20)
 integer(1176)=g
 integer(1180)=${gla}
 integer(1184)=3264
 %if integer(1028)=8 %start
  %return %if g+5824>34<<16
  integer(1480)=1982464
  integer(1484)=g+3264
  integer(1488)=2560
  integer(1492)=0
  *BAL_15,848
  integer(g+3264)=byteinteger(1664)
   ! An explicit third file requests a listing even for a large source.
  %if byteinteger(1664)#0 %then %c
   integer(g+3180)=integer(g+3180)&(-3)
  integer(1184)=5824
 %finish
 integer(1320)=0
%end
%endoffile
`;
// The child returns to address 40 via MINPERM. Its P1 exit routine copies
// LPUT's padded sections and raw 24-byte records to a contiguous buffer.
// R0 holds the outcome and R1 the return length on SVC 2.
export const reportAt = 7000000;
export const reportTo = 35 * 65536 - 16;
const maxSections = 16 + 32 + 131072;
const maxLinks = 24 * 4096;
export const reportLimit = reportAt + maxSections + maxLinks;
const exitSource = ` ORG 40
 BC 15,3500
 ORG 3500
 L 12,PERM
 L 13,COMREG
 L 9,OUTPUT
 L 3,96(13)
 LTR 3,3
 BC 7,ERROR
 CLI 3000(12),2
 BC 7,ERROR
 L 4,180(13)
 LTR 4,4
 BC 7,ASMDONE
 L 3,3080(12)
 LTR 3,3
 BC 7,INVALID
 MVC 4(4,9),188(13)
 MVC 8(4,9),3092(12)
 MVC 16(20,9),3072(12)
 XC 40(8,9),40(9)
 CLC 3096(5,12),MAIN
 BC 7,BODY
 MVI 43(9),1
BODY LA 5,48(9)
 SR 8,8
SECT L 4,3020(8,12)
 L 6,3072(8,12)
 BAL 14,COPY
 LA 8,4(8)
 LA 2,16
 CR 8,2
 BC 4,SECT
 L 4,3116(12)
 L 6,3088(12)
 BAL 14,COPY
 LR 3,5
 SR 3,9
 C 3,MAXBODY
 BC 2,BIG
 L 4,3116(12)
 A 4,3044(12)
 L 6,3104(12)
 SR 6,4
 LTR 6,6
 BC 12,INVALID
 C 6,MAXLINK
 BC 2,INVALID
 SR 2,2
 LR 3,6
 D 2,LINKSIZE
 LTR 2,2
 BC 7,INVALID
 ST 3,36(9)
 BAL 14,COPY
 LR 1,5
 SR 1,9
 LA 0,1
 SVC 2
COPY LTR 6,6
 BCR 8,14
 BC 4,INVALID
 LR 3,5
 AR 3,6
 C 3,LIMIT
 BC 2,BIG
 SRL 6,3
 LTR 6,6
 BC 8,INVALID
MOVE MVC 0(8,5),0(4)
 LA 4,8(4)
 LA 5,8(5)
 BCT 6,MOVE
 BCR 15,14
BIG LA 2,1
 B FAIL
INVALID LA 2,2
FAIL ST 2,0(9)
 LA 1,16
 B QUIT
ERROR L 4,3400
 LR 2,4
 S 2,LIST
 LTR 2,2
 BC 12,INVALID
 LA 3,180
 CR 2,3
 BC 12,TAIL
 LR 2,3
TAIL SR 4,2
 ST 2,0(9)
 LA 1,16(2)
 LA 5,16(9)
CHAR MVC 0(1,5),0(4)
 LA 4,1(4)
 LA 5,1(5)
 BCT 2,CHAR
QUIT LA 0,2
 SVC 2
PERM DC F'${base}'
COMREG DC F'${gla + 3072}'
OUTPUT DC F'${reportAt}'
LIST DC F'6000000'
MAXBODY DC F'${maxSections}'
MAXLINK DC F'${maxLinks}'
LIMIT DC F'${reportLimit}'
LINKSIZE DC F'24'
MAIN DC X'045323474F'
 ORG 3884
ASMDONE LA 3,16
 SR 4,3
 C 4,LOWASM
 BC 4,INVALID
 C 4,HIGHASM
 BC 2,INVALID
 LA 7,ASMTAB
 LA 8,4
ASMSCAN CLC 0(16,4),0(7)
 BC 8,ASMHIT
 LA 7,20(7)
 BCT 8,ASMSCAN
 B INVALID
ASMHIT L 6,16(7)
ASMOK LA 5,16(9)
 ST 6,8(9)
 BAL 14,COPY
 LR 1,5
 SR 1,9
 LA 0,1
 SVC 2
LOWASM DC F'32768'
HIGHASM DC F'941792'
ASMTAB DC F'1824'
 DC F'16'
 DC F'1448'
 DC F'1768'
 DC F'2936'
 DC F'2936'
 DC F'16'
 DC F'2936'
 DC F'2936'
 DC F'2936'
 DC F'8208'
 DC F'16'
 DC F'8208'
 DC F'8208'
 DC F'8208'
 DC F'1696'
 DC F'16'
 DC F'1544'
 DC F'1632'
 DC F'1696'`;
export const compilerExit = systemCode('compilerExit', exitSource);
// Only the later terminal uses this extension. Leave the 729 port unchanged.
export const listingExit = systemCode('listingExit', exitSource
    .replace(' ORG 3500', ` ORG 2500
RETOK LA 0,1
 B RETURN
RETERR LA 0,2
RETURN L 8,COMREG
 L 7,192(8)
 LTR 7,7
 BC 8,LEAVE
 L 4,LIST
 L 6,3400
 SR 6,4
 ST 6,12(9)
 LTR 6,6
 BC 12,LEAVE
 C 6,MAXLIST
 BC 2,LEAVE
 LR 5,9
 AR 5,1
 LR 7,5
 AR 7,6
 C 7,LIMIT
 BC 2,TOOLONG
 AR 1,6
MORE MVC 0(1,5),0(4)
 LA 4,1(4)
 LA 5,1(5)
 BCT 6,MORE
LEAVE SVC 2
TOOLONG XC 12(4,9),12(9)
 B LEAVE
MAXLIST DC F'65531'
 ORG 3500`)
    .replace(' LA 0,1\n SVC 2', ' B RETOK')
    .replace('QUIT LA 0,2\n SVC 2', 'QUIT B RETERR'));
