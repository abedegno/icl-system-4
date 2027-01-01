// Link the night installation from the same guest components. Keep the
// two-user recovery pack byte-for-byte independent of this trial.
export const firstPage=i=>Math.floor(i/3)*40960+(i%3)*12288;
export function nightSupervisor(code,read,cut){
  code=cut(code,' %if proc=start %and integer(proc+120)=0 %start\n  integer(214800)',' integer(204800+2064)',read('../six/map.imp'));
  code=cut(code,'    %exit %if integer(55460)','   %finish %else %start','    %exit\n');
  code=cut(code,' %cycle i=start+2*stride,stride,top-stride',' integer(163840)=10',' integer(top+120)=1\n');
  return code.replaceAll('start+2*stride','top')
    .replace('%cycle r=start,stride,start+stride','%cycle r=start,stride,top-stride')
    .replace('slot<=2','slot<=6')
    .replaceAll('122880+20480*(integer(proc+124)-1)','portof(integer(proc+124))')
    .replace('122880+20480*(integer(r+124)-1)','portof(integer(r+124))')
    .replace('122880+20480*(slot-1)','portof(slot)')
    .replace('buffer=221184','buffer=303104').replace('limit=201','limit=181')
    .replace('  %if r=23 %start',read('../six/poll.imp')+'  %if r=23 %start')
    .replace('%routine execute',read('../six/sample.imp')+'%routine execute')
    .replace('allocate:\n    slot=1',`allocate:
    integer(n+76)=0
    %cycle slot=176,4,204
     integer(kport+slot)=0
    %repeat
    integer(kport+188)=integer(164640)
    slot=1`)
    .replace(' integer(s+64)=action',` ! Count page transfers, excluding clean first copies to drum.
 %if proc#0 %and proc<top %and (action<=2 %or %c
  (action=3 %and integer(slot+12)&1#0)) %start
  integer(portof(integer(proc+124))+180)=%c
   integer(portof(integer(proc+124))+180)+1
 %finish
 integer(s+64)=action`)
    .replace('   integer(n)=integer(n+68)','   sample(proc,n)\n   integer(n)=integer(n+68)')
    .replace('   integer(n)=7','   sample(proc,n)\n   integer(n)=7');
}
export function nightDemons(code,read,cut){
  code=cut(code,' %routine read',' %integerfn oldest','');
  code=cut(code,' %if integer(port+4)=3',' %if action=1 %start','');
  code=cut(code,' %if action=1 %start',' %if action=2',' %if action=1 %then ->invalid\n');
  code=cut(code,' %if integer(book+4)=0 %and integer(port+4)=0',' ->report\ninvalid:','');
  code=cut(code,'  %cycle u=1,1,2\n   v=573440+(u-1)*20480\n   ->next','   integer(p+20)=integer(p)',read('../six/admit.imp'));
  code=code.replace('  %cycle u=1,1,2',read('../six/account.imp')+read('../six/clock.imp')+`  %if action=7 %or action=8 %start
   %if integer(port+32)>0 %start
    p=oldest(3)
`+read('../six/output.imp')+`   %finish
  %finish
  %cycle u=1,1,2`)
   .replace('  %string(8) uid','  %integer units,col,rate\n  %string(8) uid')
   .replace('   %if op=5 %start',`   %if op=8 %or op=9 %start
    %if op=9 %and rate#0 %start
     respond("PROJECT UNAVAILABLE")
     ->reply
    %finish
    account
    ->reply
   %finish
   %if op=5 %start`)
   .replace('    integer(p+12)=integer(v+12)','    account\n    integer(p+12)=integer(v+12)')
   .replace('   %if op=7 %start','   %if op=7 %start\n    account')
   .replace('   p=0\n   %cycle d=397312',`   %if op=1 %and rate#0 %and integer(v+112)=7 %start
    respond("LOW UNAVAILABLE")
    ->reply
   %finish
   p=0
   %cycle d=397312`)
   .replace('   integer(p+4)=integer(book)',`   integer(p+20)=0
   integer(p+192)=0
   string(p+196)=string(v+192)
   integer(p+4)=integer(book)`);
  return code.replace('next:\n  %repeat\n  %return\nfault:', '  %repeat\n  %return\nfault:')
   .replaceAll('446464','512000').replace('integer(p+104)<=2','integer(p+104)<=6')
   .replaceAll('%cycle u=1,1,2','%cycle u=1,1,6')
   .replace('%cycle i=0,1,1\n idx','%cycle i=0,1,5\n idx')
   .replaceAll('270336+','696320+').replaceAll('275456+','701440+')
   .replace('40960-total','12288-total')
   .replace('integer(593920)>0','integer(593920)>0 %or %c\n  integer(614400)>0 %or integer(634880)>0 %or %c\n  integer(655360)>0 %or integer(675840)>0')
   .replace('   integer(b+276)=1 %if line=string(275456)\n   integer(b+276)=2 %if line=string(283648)',`   %cycle j=1,1,6
    integer(b+276)=j %if line=string(701440+(j-1)*8192)
   %repeat`);
}
