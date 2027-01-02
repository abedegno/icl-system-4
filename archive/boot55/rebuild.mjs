// Reuse the earlier 4/75 recovery job. The 55-station Director supplies
// ordinary mapped pages in place of the recovery monitor's fixed DMA port.
export function rebuild(source){
 const job=source('../781a/cold/sysgen');
 const part=(a,b)=>job.slice(job.indexOf(a),job.indexOf(b,job.indexOf(a)));
 const tools=source('../781a/cold/assembler').replace('7503872','0').replace('7507272','3400');
 const bind=source('../781a/cold/link').split('%routine bind')[1].replace(/   %if integer\(port\+24\)[^\n]*\n[^\n]*\n/,'');
 return `%routine rebuild(%integer phase)
 %constinteger work=7008256,area=7118848,page=7000256
 %integer i,j,t,l,n,c,target,r,sp,base,entry,limit
 %integer k,p,q,x,body,width,err
 %routine transfer(%integer action,block)
  integer(box+8)=block
  service(18)
  err=1 %if integer(box+4)#0
 %end
 %routine store(%integer from,block)
  %return %if err#0
  copy(page,from,4096)
  integer(box+8)=block
  service(17)
  err=1 %if integer(box+4)#0
 %end
`+tools+'%routine bind'+bind+`
 err=0
 service(28)
 ->badgen %if integer(box+4)#0
 %if phase=7 %start
  ->badgen %unless dirty=0
  ->compiler
 %finish
 t=91200
`+part('readunit:', ' ! LPUT')+`
 dirty=1
 prepare
`+part(' copy(7503872',' limit=1').replace('7503872','0').replace('7507276','3404').replace('7507272','3400')+`
 l=0
`+part(' %if phase=7 %start\n  entry=93000',' %if integer(port+24)').replace('93000','60').replace('93027','87')
 +part(' p=integer(perm+3116)+integer(perm+3044)','  %cycle i=2300,10,2380')
  .replace('  integer(p+1800)=other','  integer(p+1800)=0')
  .replace('  integer(p+1804)=integer(port+16)',`  integer(p+1804)=0
  integer(p+1728)=X'02000100'
  integer(p+1752)=24576
  integer(p+2560)=X'0502C000'
  integer(p+2568)=X'A502C018'`)
  .replace('store(p,0)','store(p,90)').replace('store(work,38)','store(work,91)')
  .replace('  store(p,49)\n  store(p,51)\n  store(p,90005)','  store(p,92)')
  .replace('store(area,93028)', 'byteinteger(area+1438)=0\n  byteinteger(area+1439)=0\n  store(area,88)')
  .replace('store(area,93029)','store(area,89)')+`
  ->badgen %if err#0
  say("TOOLS READY")
  %return
 %finish
`+part(' %cycle i=0,1,limit-1',' %if phase=4 %and rescue=0')+`
 say("COMPILER READY")
 %return
badgen:
 say("REBUILD FAILED")
%end
`;
}
