// Report 1 service exchange. Experimental service numbers. Entries give
// handler numbers, leaving source and reply activity fields unchanged.
export function part(replace){
 replace('%routine initialise',`%constinteger exchange=1035104,tally=1035232
%routine initialise`);
 replace(' integer(freeq)=1',` %cycle i=1,1,5
  byteinteger(exchange+i)=i
  integer(tally+4*i)=0
 %repeat
 integer(freeq)=1`);
 replace(' %integer b,p,r\n %cycle b=53248',' %integer b,p,r,id,fn\n %cycle b=53248');
 replace('  %if integer(p)>>16=1 %start',`  id=integer(p)>>16
  fail(70) %unless 1<=id<=5
  fn=byteinteger(exchange+id)
  integer(tally+4*id)=integer(tally+4*id)+1
  %if fn=1 %start`);
 replace('   %if integer(p)>>16=3 %then echo(p) %else operator',`   %if fn=2 %then operator
   %if fn=3 %then echo(p)
   %if fn=4 %then integer(62912)=integer(62912)+1
   %if fn=5 %then integer(62916)=integer(62916)+1
   fail(71) %unless 2<=fn<=5`);
 replace('  integer(62912)=integer(62912)+1 %if reason=12\n  integer(62916)=integer(62916)+1 %if reason=20',`  %if reason=12 %or reason=20 %start
   kick(4+(reason-12)//8,1,0,0,integer(92))
   integer(62900)=1
  %finish`);
}
