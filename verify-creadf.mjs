// Exercise the surviving System 4 path in the DEIMOS cross compiler.
// This is an experiment. The archived copy branches to FAIL on the 2900.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {compile918,start} from './docs/imp-self.js';

const bytes=readFileSync(process.argv[2]);
assert.equal(createHash('sha256').update(bytes).digest('hex'),
  '2dc77deb065fb8966d17802270a4e7f01f2dbfb78ed287994d6838ef1ffc4836');
const source=bytes.toString('latin1').replaceAll('\r','').split('%ENDOFFILE')[0]
  .replace('%EXTERNALROUTINE','%ROUTINE')
  .replace(/PRINTSTRING\("REALS NOT IMPLEMENTED[^!]+!THIS CODE/,'!THIS CODE')
  .replace('!  X=SHORTINTEGER','   X=SHORTINTEGER')
  .replace('!  Y=SHORTINTEGER','   Y=SHORTINTEGER');
const object=compile918(`%begin
%integerarray input(1:8)
%integer high,low,pos,flag
${source}
pos=1
input(1)='1'
input(2)='.'
input(3)='5'
input(4)='!'
creadf(high,low,input,pos,flag)
integer(5000000)=high
integer(5000004)=low
integer(5000008)=pos
integer(5000012)=flag
%endofprogram`);
const {cpu,v}=start(object,8388608,new Map());
while(!cpu.done) {
  assert.ok(cpu.steps<100000);
  cpu.step();
}
assert.deepEqual([0,4,8,12].map(n=>v.getInt32(5000000+n)),[0x40c0,0,4,3]);
console.log('CREADF System 4 experiment: 1.5 gives 40C0 0000');
