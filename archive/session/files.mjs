export function files(replace){
 const b=(a,v)=>replace(a,v,1,'base'),d=(a,v)=>replace(a,v,1,'files'),t=(a,v)=>replace(a,v,1,'tapes');
 // The BCI has 32 segments' relocation. Director and executive operands
 // are absolute. The offset is measured in pages in the master.
 b('  k=11\n  k=27',`  ptr=128
  %if third#"" %start
   ->bad %unless length(third)=3
   ptr=0
   %cycle i=1,1,3
    n=charno(third,i)-48
    ->bad %unless 0<=n<=9
    ptr=10*ptr+n
   %repeat
   ->bad %unless 128<=ptr<=191
  %finish
  integer(box+40)=(ptr-128)<<4
  ptr=ptr<<16
  k=29
  k=27`);
 b('   j=j!!integer(window+i)','   j=j!!integer(ptr+i)');
 d(' op=11 %if op=27 %or op=28',' op=11 %if 27<=op<=29');
 d('  integer(master+716)=i',`  integer(master+1280)=0
  %if 27<=pages<=29 %start
   j=integer(box+40)
   ->bad %unless 0<=j<=1008 %and j&15=0
   ->bad %if j+(integer(p+16)&65535)>1024
   integer(master+1280)=j
  %finish
  integer(master+716)=i`);
 replace('   fail(69) %unless integer(m+704)#0 %and n-2560<integer(m+708)\n   kport=4*((n-2560)>>4)',`   r=n-2560-integer(m+1280)
   fail(69) %unless integer(m+704)#0 %and 0<=r<integer(m+708)
   kport=4*((n-2560)>>4)`);
 replace('integer(m+1024+kport)!','integer(m+1024+4*(r>>4))!');
 // Preserve the existing one-byte count field in this local tape format.
 t('window=9830400','window=10485760');
 t('1<=n<=32','1<=n<=255');
 t('1<=count<=32','1<=count<=255');
 t('%routine savefile',`%routine mapfile(%integer pages,access)
 %integer i
 integer(m+1280)=0
 integer(m+716)=access
 %cycle i=0,1,(pages-1)>>4
  integer(m+1024+4*i)=ownerbase+section(p,i)
 %repeat
%end
%routine savefile`);
 t(' integer(m+712)=ownerbase+section(p,1) %if n>16',' mapfile(n,2)');
 t('    integer(m+712)=ownerbase+section(p,1) %if count>16','    mapfile(count,1)');
}
