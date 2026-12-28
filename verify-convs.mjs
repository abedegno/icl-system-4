// Extract only the numeric conversions from ECSC03.SAVSSL_CONV.
// Run them with valid input. Any diagnostic from the listing fails the test.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {compile918,start} from './docs/imp-self.js';

const bytes=readFileSync(process.argv[2]);
assert.equal(createHash('sha256').update(bytes).digest('hex'),
  'e725ea87220d057835556279c7b147e6302c9e985a7523117202bed679d62d05');
let last=0;
const rows=[];
for(const line of bytes.toString('latin1').split('\n')) {
  const n=line.slice(0,6).trim();
  if(n===String(last+1)) last++;
  else if(n!=='C') continue;
  if((6<=last && last<=21)||(225<=last && last<=284)) rows.push(line.slice(10));
  if(last===284) break;
}
assert.equal(last,284);
const routines=rows.join('\n').replace('%EXTERNALLONGREALARRAY','%OWNLONGREALARRAY')
  .replaceAll('%EXTERNALLONGREALFN','%LONGREALFN');
const object=compile918(`%begin
%routine message(%string(255) s,%string(8) m)
 %stop
%end
%routine fail(%byteintegerarrayname b,%integer p)
 %stop
%end
%stringfn itod(%integer n)
 %stop
%end
${routines}
longreal(5000000)=dtor(" -12.5, ")
longreal(5000008)=dtor("3@2 ")
longreal(5000016)=dtor("@-99 ")
integer(5000024)=1
%endofprogram`);
const {cpu,v}=start(object,8388608,new Map());
while(!cpu.done) {
  assert.ok(cpu.steps<100000);
  cpu.step();
}
assert.equal(v.getInt32(5000024),1);
assert.equal(v.getBigUint64(5000000),0xc1c7ffffffffffffn);
assert.equal(v.getBigUint64(5000008),0x4312c00000000000n);
assert.equal(v.getBigUint64(5000016),0n);
console.log('CONVS NINT, TOR and DTOR passed decimal, exponent and @-99 cases');
