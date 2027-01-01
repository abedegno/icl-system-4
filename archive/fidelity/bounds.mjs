// Experimental IMP variant. Count the master once. A present descriptor
// contributes to held even when attached to an already resident frame.
import assert from 'node:assert/strict';
export function bounded(source,cache=false){
 if(cache){
  // Invariant: no slot below low can be free. Migration may release a
  // pseudo-drum slot, so that path must lower the bound as well.
  for(const [old,next] of [
   ['%integerfn site\n %integer n\n n=1','%owninteger low=1\n%integerfn site\n %integer n\n n=low'],
   ['fail(2) %if n>end','fail(2) %if n>end\n low=n'],
   ['integer(sites+4*n)=0','integer(sites+4*n)=0\n low=n %if n<low'],
   ['integer(sites+i*4)=0','integer(sites+i*4)=0\n   low=i %if i<low']
  ]){
   assert.equal(source.split(old).length,2);
   source=source.replace(old,next);
  }
 }
 const [before,body,...more]=source.split('%routine execute(%integer proc)');
 assert.ok(body&&!more.length);
 const scan=' %cycle slot=proc+144,16,proc+2160\n  f=integer(slot+8)\n  %if f#0 %start';
 assert.equal(body.split(scan).length,3);
 return before+'%routine execute(%integer proc)'+body
 .replace('used,reason,kport','used,reason,kport,left')
 .replaceAll(scan,' left=integer(proc+20)-1\n'+scan.replace('  f=', '  %exit %if left=0\n  f=')+'\n   left=left-1');
}
