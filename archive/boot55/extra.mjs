// Adams, scan 25. Experimental extension of the withdrawal pack only.
// Slot bit 64 follows a preloaded page until OUT or the first strobe.
// Count the master at entry (Adams, event 3). It cannot alone trigger
// a second strobe since every grant is at least 16 pages.
export function extraStrobe(p,edit){
 const start=p.indexOf('%cycle slot=(slots(proc)+16)',p.indexOf('%routine charge('));
 const end=p.indexOf('integer(proc+36)=integer(proc+36)+',start);
 if(start<0||end<=start)throw Error('Missing periodic strobe');
 const loop=p.slice(start,end);
 return edit(p)
 .replace(loop,'strobe(proc)\n')
 .replace('%routine enter(%integer proc,c,allowance)',`%routine strobe(%integer proc)
%integer slot
${loop}%end
%routine enter(%integer proc,c,allowance)`)
 .replace('integer(slot+12)=integer(slot+12)&50','integer(slot+12)=(integer(slot+12)&50)!64')
 .replace('integer(slot+12)=integer(slot+12)&47','integer(slot+12)=integer(slot+12)&111')
 .replace('integer(slot+12)=integer(slot+12)&12','integer(slot+12)=integer(slot+12)&76')
 .replace('leave(proc,1)\n%return',`avail=1
%cycle r=slots(proc)+16,16,lastslot(proc)
avail=avail+1 %if integer(r+8)#0 %and integer(r+12)&64#0
%repeat
%if 2*avail>integer(proc+20) %start
integer(56560)=integer(56560)+1
r=integer(proc+20)
strobe(proc)
integer(56568)=integer(56568)+r-integer(proc+20)
%if integer(proc+20)<integer(c+8) %start
integer(56564)=integer(56564)+1
->room
%finish
%finish
leave(proc,1)
%return`)
 .replace('%if integer(proc+20)>=integer(proc+68) %or','room:\n%if integer(proc+20)>=integer(proc+68) %or').text;
}
