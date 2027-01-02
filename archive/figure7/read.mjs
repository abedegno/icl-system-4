// In-process test of the surviving I8IOCP body. The wrappers are local.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {Session,clock,media} from './pool.mjs';
import {request,panel} from '../../docs/781a/unit-record.js';
import {compileArchive} from '../../docs/imp-self.js';
const file=readFileSync('archive/impi85/impis_intsys.txt');
assert.equal(createHash('sha256').update(file).digest('hex'),'f7723b2230095cd2734162abca8d7fa857ecefae4fef14e043282bcab0fd3dcd');
const part=(a,b)=>file.toString('ascii').split(/\r?\n/).slice(a-1,b).join('\n');
const numeric=readFileSync('examples/desk-services.imp','ascii').split('\n').slice(1,18).join('\n').toUpperCase().replaceAll('%EXTERNAL','%').replaceAll('PRINTSTRING("NUMBER TOO LARGE") %AND ','');
const adapted=`%BEGIN
%INTEGER HELD,V,I
${numeric}
%INTEGERFN NEAREST(%LONGREAL X)
 %RESULT=CUTNUM(X-0.5) %IF X<0
 %RESULT=CUTNUM(X+0.5)
%END
%INTEGERFN GETINT
${part(63,66)}
%INTEGER IP1
%LONGREAL RP1
%INTEGERFN SYMBOL
 %INTEGER T
 %IF HELD<0 %THEN READSYMBOL(T) %ELSE T=HELD
 HELD=-1
 %RESULT=T
%END
%ROUTINE BACK
 HELD=S
%END
%ROUTINE MONITOR(%INTEGER EP,EXTRA)
 WRITE(-1000-EP,1)
 %STOP
%END
${part(99,111)}
 VAL=0
${part(116,151).replace('INT(RP1)','NEAREST(RP1)')}
${part(155,157).replace('FRACPT(','FRACTION(').replace('INT(VAL)','NEAREST(VAL)')}
 %RESULT=IP1
%END
HELD=-1
%CYCLE I=1,1,3
 V=GETINT
 WRITE(V,1)
%REPEAT
%ENDOFPROGRAM
`;
const control=process.argv.includes('--control');
const source=control?adapted.slice(0,adapted.indexOf(numeric))+adapted.slice(adapted.indexOf('%INTEGERFN GETINT'))
 .replaceAll('NEAREST(','INT(').replaceAll('FRACTION(','FRACPT('):adapted;
assert.ok(source.split('\n').every(l=>l.length<=72));
const object=compileArchive(Buffer.from(source));
console.log(object.sizes,object.links.filter(x=>x.name).map(x=>x.name));
for(const [data,expected] of [['-27+8 0','-27 8 0'],['7\n 23.0 +4','7 23 4'],['5 1.5 0','5-1016'],['X 1 2','-1014'],['1@2 2 3','100 2 3']]){
 const m=new Session(media(),clock);
 const text="//GUEST6 JOB 'EDINBURGH'\n// EXEC IMP\n//SYSIN DD *\n"+source+data+"\n//\n";
 request(m,{action:'read',text});m.run();
 request(m,{action:'print'});m.run();
 const {listing}=panel(m,'print');
 console.log(JSON.stringify({data,listing:listing.slice(-140)}));
 if(control){
  assert.match(listing,/UNRESOLVED S#INT/);
  assert.match(listing,/RETURN CODE 12/);
  break;
 }
 assert.match(listing,/RETURN CODE 0/);
 assert.ok(listing.includes('\n'+expected+'\n')||listing.includes('\n '+expected+'\n'));
}
