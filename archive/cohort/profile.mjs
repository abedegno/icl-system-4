// Keep the existing Director, DEMONS and command interpreter decks unmodified.
import assert from 'node:assert/strict';
export function adapt(p){
 function sub(a,b){
  assert.equal(p.split(a).length,2,a);
  p=p.replace(a,()=>b);
 }
 function span(a,b,value){
  const i=p.indexOf(a),j=p.indexOf(b,i+1);
  assert.ok(i>=0&&j>i,a);
  sub(p.slice(i,j),value);
 }
 // Six page-sized headers, with unmodified five-page virtual spacing.
 span(' %result=122880','%end',' %result=(29+id)<<12\n');
 sub('buffer=303104','buffer=1036288');
 sub('limit=176','limit=201');
 sub(' f=buffer+4096*f',' f=(49+f)<<12\n f=159744 %if f=217088');
 sub(' integer(frames+4*((f-buffer)>>12))=0',' f=217088 %if f=159744\n integer(frames+4*((f>>12)-49))=0');
 // Use the existing shared-file fetch and writeback policy with a small
 // reserved range of common keys. DEMONS owns the backing across logout.
 sub('%integerfn backing',`%integerfn payload(%integer proc,n)
 %result=n-140 %if proc=daemon %and 141<=n<=169
 %result=5*(integer(proc+124)-1)+n-2480 %if proc<daemon %and %c
  2481<=n<=2484
 %result=0
%end
%integerfn backing`);
 sub(' q=baseof(id)',' k=payload(proc,n)\n %result=2028812+k %if k#0\n q=baseof(id)');
 sub(' %integer a,b,k,candidate',' %integer a,b,k,candidate\n k=payload(proc,n)\n %result=247850+k %if k#0');
 sub('integer(2028)=48 %if common(proc,n)#0','integer(2028)=48 %if 0<common(proc,n)<247850');
 span('   %cycle f=0,1,29','  %finish\n  %if proc<daemon',`   %cycle f=0,1,5
    install(t,140+5*f,30+f)
   %repeat
`);
 sub('    r=2480\n    n=portof(integer(proc+124))>>12','    install(t,2480,29+integer(proc+124))');
 // Release a cached translation when P2 removes the computation. Touch the
 // selector again on admission before the first possible prepage.
 sub(' integer(proc+68)=0',' integer(root(proc)+972)=0\n integer(proc+68)=0');
 sub(' fetch(proc,proc+128,32)',' integer(root(proc)+960)=0\n fetch(proc,proc+128,32)');
 return p;
}

// The two original console fixtures leave gaps at the end of each ring.
// Pack six complete rings including the restart counter into frame 13.
export function stations(d){
 // The old 16-byte prompt at +288 would overwrite the next ring. Keep it
 // with its process in the gap before the four history maps.
 d.files=d.files.replace(" %and byteinteger(b+288)", " %and %c\n  byteinteger(b+288)").replaceAll("b+288","133072").replaceAll("b+289","133073");
 d.files=d.files.replace('65536,512,66048','65536,288,66976');
 d.unit=d.unit.replace('65536,512,66048','65536,288,66976')
  .replace('65536+i*512','65536+i*288')
  .replace('%cycle i=0,1,1\n  b=65536+512*i','%cycle i=0,1,5\n  b=65536+288*i');
 assert.ok(d.unit.includes('65536+288*i')&&d.files.includes('66976'));
 d.p2=d.p2.replaceAll('53248,512,53760','53248,288,54688')
  .replace('f=0 %or f=512 %or f=-65536','(0<=f<=1440 %and f//288*288=f) %or f=-65536')
  .replace('slot=53248+512-f\n   %if integer(slot+272)=integer(proc+124) %start',
   ' %cycle slot=53248,288,54688\n    ->other %if integer(slot+272)#integer(proc+124)')
  .replace('    integer(slot+272)=0\n   %finish\nfinishjob:', '    integer(slot+272)=0\nother:\n   %repeat\nfinishjob:')
  .replace('  %if integer(53248)=0 %and integer(53760)=0 %start\n   *BAL_15,2330(12)\n  %finish',
  '  %cycle r=53248,288,54688\n   ->busy %if integer(r)#0\n  %repeat\n  *BAL_15,2330(12)\nbusy:');
 assert.ok(d.p2.includes('other:')&&!d.p2.includes('53760'));
}
