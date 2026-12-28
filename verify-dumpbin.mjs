import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {compile918,start} from './docs/imp-self.js';
import {base} from './docs/imp-object.js';

const routine=readFileSync('archive/late-emas/dumpbin.imp','ascii');
if (process.argv[2]) {
  const file=readFileSync(process.argv[2]);
  assert.equal(createHash('sha256').update(file).digest('hex'),
    'eadec6e5cb8ed258bacf29075bbf448e1d7a90dddfbeed77506c30f0a02c36bb');
  assert.equal(file.toString('latin1').split('\n').slice(7,28).join('\n')+'\n',routine);
}
// The only dialect change is halfword signedness. PUT masks both bytes.
// START=1 exercises a non-zero slice. SK11V then sends an END record
// and a negative START to close the tape.
const program=compile918(`%begin
%shortintegerarray words(0:3)
%string(8) t
%integer flag
${routine.replace('HALFINTEGER','SHORTINTEGER')}
flag=0
t=""
words(0)=512
words(1)=256
words(2)=4660
words(3)=-1
dumpbin(words,1,3,t,flag)
t="END"
dumpbin(words,0,0,t,flag)
dumpbin(words,-1,200,t,flag)
%endofprogram`);
const {cpu,v}=start(program,8388608,new Map([['S#IOCP',1200]]));
const r=cpu.regs,records=[];
let stream=2;
while(!cpu.done) {
  assert.ok(cpu.steps<100000);
  if(cpu.pc!==base+1200) {cpu.step();continue;}
  const f=r[11],ret=r[15]&0xffffff;
  const ep=v.getInt32(f+64),n=v.getInt32(f+68);
  if(ep===9) {
    assert.equal(n,stream===2?3:2);
    stream=n;
    if(n===3) records.push([]);
  } else {
    assert.equal(ep,5);
    assert.equal(stream,3);
    records.at(-1).push(n);
  }
  for(let i=7;i<=14;i++) r[i]=v.getInt32(f+4*i);
  cpu.pc=ret;
}
assert.equal(stream,2);
assert.deepEqual(records.map(row=>row.slice(0,-1)),[
  [1,0,10,0,0,1,0x34,0x12,255,255],[1,0,6,0,0,2],
]);
for(const row of records) {
  assert.equal(row.reduce((a,b)=>a+b,0)&255,0);
  console.log(Buffer.from(row).toString('hex'));
}
