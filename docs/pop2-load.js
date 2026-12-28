// Local, single-object P1 loader. Keep the IMPI PACKOBJ reader and the
// Director's read-only 169/170 connection. No precomputed POP2 offsets.
import { catalogueReader, sectionCopy } from './impi-load.js';
import { base } from './imp-object.js';
import { popEnvironment } from './terminal-layout.js';
export function popLoader(symbols) {
    const rt = 393216;
    const service = (name) => {
        const offset = symbols.get(name);
        if (offset === undefined)
            throw Error('Unknown POP2 service ' + name);
        return rt + offset;
    };
    const external = {
        'S#OUTFIL': 'POPOUT', DEFINE: 'POPDEF', PROMPT: 'PROMPT', TESTINT: 'NOINT',
        'S#IOCP': 'POPIO', 'S#INT': 'POPINT', 'S#INTPT': 'INTPT', 'S#FRACPT': 'FRACPT',
    };
    return `%begin
%constinteger env=${popEnvironment},shelf=3670016,code=2100000,gp=32768
%constinteger perm=${base}
%integer last,c,d,h,f,p,k,a,b,x,entry,link,top
%integerarray area(18:21)
${sectionCopy}${catalogueReader}
%integerfn exported(%string(8) id)
 %integer j,v
 v=0
 j=top
 %while j<last %cycle
  %if integer(j)=11 %and string(j+12)=id %then %start
   %result=0 %if v#0
   v=integer(j+8)
   %result=0 %unless 0<=v<c %and v&1=0
   v=v+code
  %finish
  j=j+24
 %repeat
 %result=v
%end
%integerfn service(%string(8) id)
${Object.entries(external).map(([key, value]) => ' %result=' + service(value) + ' %if id="' + key + '"').join('\n')}
 ! Unsupported library calls stop if reached.
 %result=${service('FAIL')}
%end
! Counted object name returned by the login's command search.
last=receive(string(env),shelf)
->bad %if last=0
c=integer(shelf)
d=integer(shelf+4)
h=integer(shelf+12)
f=integer(shelf+16)
->bad %unless c+h<=131072 %and d+f<=32768
p=shelf+24
copy(code,p,c)
copy(gp,p+c,d)
copy(code+c,p+c+d,h)
copy(gp+d,p+c+d+h,f)
top=p+c+d+h+f
->bad %unless top+24*integer(shelf+20)=last
entry=exported("POP2")
->bad %if entry=0
area(18)=code+c
area(19)=gp+d
area(20)=code
area(21)=gp
p=top
%while p<last %cycle
 k=integer(p)
 a=integer(p+8)
 %if k#11 %then %start
  ->bad %unless 0<=a<=d-4 %and a&3=0
  a=gp+a
  %if 18<=k<=21 %then %start
   integer(a)=integer(a)+area(k)
  %finish
  %if k=16 %then %start
   ->bad %if a>gp+d-8
   integer(a)=1
   integer(a+4)=950000
  %finish
  %if k=12 %then %start
   ->bad %if a>gp+d-12
   x=exported(string(p+12))
   b=code
   %if x=0 %then %start
    ->bad %if string(p+12)="EVENT"
    b=${rt}
    x=service(string(p+12))
    %if string(p+12)="I#PERM" %then b=perm %and x=perm
   %finish
   integer(a)=b
   integer(a+4)=gp
   integer(a+8)=x
  %finish
  ->bad %unless k=12 %or k=16 %or 18<=k<=21
 %finish
 p=p+24
%repeat
! Separate stack and empty counted command parameter.
link=env
integer(link)=code
integer(link+4)=131072
integer(link+8)=perm
integer(link+12)=gp
integer(link+16)=entry
integer(link+20)=40
byteinteger(131136)=0
integer(3400)=6000000
integer(3404)=6004096
*L_1,LINK
*LM_10,15,0(1)
*BCR_15,14
bad: *SVC_255
%endofprogram`;
}
