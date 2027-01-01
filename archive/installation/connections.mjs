// Report 2 modes. Local opcodes 27 and 28 connect existing files only.
// The local pager has private drum slots. A shared writer must publish
// changes on eviction and never refill a frame from a stale private slot.
export function connections(edit){
 edit('files',' owner=who\n %if op=11',' owner=who\n pages=op\n op=11 %if op=27 %or op=28\n %if op=11');
 edit('files','  byteinteger(p+11)=1\n  byteinteger(p+11)=8 %if f=1','  byteinteger(p+11)=integer(master+716)');
 edit('files','  %if f=3 %start\n   integer(master+748)','  %if op=12 %start\n   integer(master+748)');
 edit('files','  %if f=1 %start\n   *SVC_16','  %if op=11 %start\n   *SVC_16');
 edit('tapes','(job#0 %or mode&2#0) %and byteinteger(p+11)#1','(job#0 %or mode&2#0) %and byteinteger(p+11)&5=0');
 edit('p2','  fail(27) %if integer(slot+12)&2#0',`  %if k>=246016 %and integer(slot+12)&2#0 %start
   move(4,proc,slot,0)
   integer(slot+12)=0
  %finish
  fail(27) %if integer(slot+12)&2#0`);
 edit('p2',' move(2-new,proc,slot,f)',` new=1 %if k>=246016
 move(2-new,proc,slot,f)`);

 edit('p2','   integer(2028)=48 %if common(proc,integer(slot))#0',`   %if n<2560 %start
    integer(2028)=48 %if common(proc,integer(slot))#0
   %finish`);
}
