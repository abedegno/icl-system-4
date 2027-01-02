// Apply to this installation only. Keep the original source decks separate.
export function scheduling(p,source){
 function span(first,last,body){
  const a=p.indexOf(first),b=p.indexOf(last,a+1);
  if(a<0||b<0)throw Error(first);
  p=p.slice(0,a)+body+p.slice(b);
 }
 function edit(a,b){
  if(p.indexOf(a)<0||p.indexOf(a)!==p.lastIndexOf(a))throw Error(a);
  p=p.replace(a,b);
 }
 span('%routine fast','%integerfn backing(',source('sectors'));
 span('%routine queue(', '%routine fast',source('admission'));
 span('  first=0\n  normal=0','   n=(integer(first+56)',source('select'));
 edit('first,normal,tries','first,tries');
 edit(' low=0\n %cycle r=start',' low=0\n n=0\n %cycle r=start');
 edit('   space=space-integer(r+68)','   n=n+1\n   space=space-integer(r+68)');
 span(' n=0\n %cycle r=start,stride,top\n  n=n+1 %if integer(pointer(r))',' %return %if n>=14','');
 // Master and page data have different handling. A new page needs a reset
 // after its input completes. The two high flags are local, per mapping.
 const mark=p.slice(p.indexOf('%integerfn bit('),p.indexOf('%integerfn keep('));
 edit(mark,'');
 edit('%routine out(',mark+source('strobe')+'%routine out(');
 edit(' unmap(proc,integer(slot))',' sample(proc,slot) %if integer(slot)#32\n unmap(proc,integer(slot))');
 // A checkpoint must collect the hardware change markers before
 // deciding which pages to write. Mark the master before its own write.
 edit('  move(2,proc,slots(proc),m)\n %finish',`  move(2,proc,slots(proc),m)
 %finish %else %start
  %cycle slot=slots(proc)+16,16,lastslot(proc)
   sample(proc,slot) %if integer(slot+8)#0
  %repeat
 %finish`);
 edit(' k=common(proc,n)\n %if k#0',' k=common(proc,n)\n integer(slot+12)=integer(slot+12)!16 %if n#32 %and k=0\n integer(slot+12)=integer(slot+12)!32 %if k#0\n %if k#0');
 edit('   integer(slot+12)=integer(slot+12)&2\n  %finish\n %repeat\n queue(proc,3)','   integer(slot+12)=integer(slot+12)&50\n  %finish\n %repeat\n queue(proc,3)');
 edit('    out(proc,slot) %if integer(slot+12)&4=0','    sample(proc,slot)\n    out(proc,slot) %if integer(slot+12)&4=0');
 edit('    integer(slot+12)=integer(slot+12)&3','    integer(slot+12)=integer(slot+12)&35');
 edit('  %if f#0 %start\n   n=integer(slot)\n   fail(12)','  %if f#0 %and integer(slot+12)&16#0 %start\n   n=integer(slot)\n   fail(12)');
 edit('   integer(2028)=48 %if common(proc,n)#0','   integer(slot+12)=integer(slot+12)&47');
 // Synchronous shared input has completed before setting key 3. Leave
 // that protection in force until the final mapping is released.
 edit(' move(3,proc,slot,f) %if new=1\n%end',` move(3,proc,slot,f) %if new=1
 %if k#0 %start
  integer(2020)=f
  integer(2028)=48
  *BAL_15,2500(12)
 %finish
%end`);
 edit('  integer(44032+4*k)=0',`  integer(44032+4*k)=0
  integer(2020)=f
  integer(2028)=32
  *BAL_15,2500(12)`);
 span(' integer((slots(proc)+12))=7\n integer(2028)=32',' used=grant-',' integer((slots(proc)+12))=7\n');
 // A translation fault precedes the retry. Only the hardware records use.
 edit(' mark(proc,n)\n integer(slot+12)=integer(slot+12)!4\n integer(slot+12)=7 %if write#0',' integer(slot+12)=7 %if write#0');
 // Keep the master mapped until the final reference has been recorded.
 edit(' %cycle slot=slots(proc),16,lastslot(proc)\n  %if integer(slot+8)#0 %start\n   out(proc,slot)',` %cycle slot=slots(proc)+16,16,lastslot(proc)
  %if integer(slot+8)#0 %start
   out(proc,slot)`);
 edit(' integer(proc+28)=integer(proc+28)+1',' out(proc,slots(proc))\n integer(proc+28)=integer(proc+28)+1');
 return p;
}
