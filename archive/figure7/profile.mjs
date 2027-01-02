import assert from 'node:assert/strict';
// A local experimental limit of eight pages within the existing editor
// buffer. Keep the 16-byte prefix, section lengths and original linkage.
// Do not extend the private GLA, application PERM or background spool.
export function adapt(d){
 function change(a,b){
  assert.equal(d.base.split(a).length,2,a);
  d.base=d.base.replace(a,b);
 }
 change('0<x<=4024','0<x<=32728');
 change('0<=y<=4064-d-24','0<=y<=32768-d-24');
 change(' ->badobj %unless integer(data)=count',` ->badobj %unless 40<=count<=32768
 ->badobj %unless integer(data)=count`);
 change(' ->badobj %unless code>0 %and gl>0',' ->badobj %unless 0<code<=count %and 0<=shared<=count %and 0<=priv<=3072\n ->badobj %unless 0<gl<=3072');
}
export function pool(d){
 const start=d.p2.indexOf('%integerfn root('),end=d.p2.indexOf('%routine install(',start);
 assert.ok(start>=0&&end>start);
 d.p2=(d.p2.slice(0,start)+`%integerfn root(%integer proc)
 integer(1988)=proc
 *BAL_15,2560(12)
 %result=integer(1988)
%end
`+d.p2.slice(end)).replace('limit=169','limit=176');
 assert.ok(d.p2.includes('limit=176'));
}
