import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import {compile918,start} from '../../docs/imp-self.js';
import {Rotating,media,clock} from './machine.mjs';
function guest(name,body,setup=()=>{}){
 const source=readFileSync(new URL(name+'.imp',import.meta.url),'ascii');
 const obj=compile918(`%begin
%integer x,y
%routine fail(%integer n)
 integer(17000)=n
 %stop
%end
`+source+body+'\n%endofprogram');
 const {cpu,v}=start(obj,6010000);
 setup(v);
 while(!cpu.done&&cpu.steps<5000000)cpu.step();
 assert.ok(cpu.done);
 assert.equal(v.getUint32(17000),0);
 return v;
}
test('Report 1 MAIN-Q, side chains, inhibition and recycling',()=>{
 const v=guest('part',`
initialise
kick(70,1,31,9,10)
kick(31,2,70,8,11)
kick(89,3,31,7,12)
kick(43,4,31,6,13)
kick(70,5,31,5,14)
kick(89,6,31,4,15)
kick(89,7,31,3,16)
integer(heads+16*70+12)=1
%cycle x=0,1,6
 integer(heads+16*70+12)=0 %if x=1
 y=take
 integer(18000+x*8)=integer(y)
 integer(18004+x*8)=integer(y+12)
 give(y)
%repeat
integer(18100)=take
%cycle x=1,1,192
 kick(1,x,2,9,x)
%repeat
integer(18104)=integer(freeq)
%cycle x=1,1,192
 y=take
 fail(90) %unless integer(y+12)=x
 give(y)
%repeat`);
 assert.deepEqual(Array.from({length:7},(_,i)=>[v.getUint16(18000+i*8),v.getUint32(18004+i*8)]),
  [[31,11],[70,10],[70,14],[89,12],[89,15],[89,16],[43,13]]);
 assert.equal(v.getUint32(18100),0);
 assert.equal(v.getUint32(18104),0);
 const seen=new Set();
 for(let n=v.getUint32(1046528);n;n=v.getUint32(1040352+32*n+8)){
  assert.ok(n<=192&&!seen.has(n));seen.add(n);
 }
 assert.equal(seen.size,192);
});
test('Guest FAST, four sector queues and a second device',()=>{
 const q=61000;
 const requests=['XX+oo','+ooo','XX+++','+oo'].flatMap((s,i)=>[...s].reverse().map(type=>16*i+'X+o'.indexOf(type)));
 requests.push(256);
 const v=guest('fast','fast',v=>{
  v.setUint32(q,requests.length);
  requests.forEach((r,i)=>v.setUint32(q+4+4*i,r));
 });
 const order=requests.map((_,i)=>(v.getUint32(q+804+4*i)&0xffffff)-1);
 assert.equal(new Set(order).size,requests.length);
 assert.equal(v.getUint8(q+804),8);
 assert.deepEqual(order.slice(0,8).map(i=>requests[i]),[0,17,32,49,0,18,32,50]);
 assert.equal(order.at(-1),requests.length-1);
});
test('Channel interrupt during P1 delivers input to the other station',()=>{
 const m=new Rotating(media(),clock);
 m.lines('GUEST1','GUEST4');m.lines('DEMO','DEMO');
 for(const s of ['EDIT(F)','FOUR','.'])m.lines(null,s);
 m.input(['FLIST']);
 let injected=false;
 for(const _ of m.slices(40)){
  if(!injected&&m.cpu.state===1&&(m.cpu.scratch[32]&16)&&!m.cpu.testPending){
   m.indicate(1,Buffer.from('LIST(F)\x03'));
   injected=true;
  }
 }
 assert.ok(injected);
 assert.deepEqual(m.output,['COMMAND:','FOUR\nCOMMAND:']);
 assert.equal(m.get(53760+284),1);
 assert.equal(m.get(62900),0);
 assert.equal(m.get(1046532),0);
});
test('Director publishes two live shared connections under one name',()=>{
 const m=new Rotating(media(),clock);
 m.lines('GUEST1','GUEST4');m.lines('DEMO','DEMO');
 const line='AB'.repeat(54),count=44;
 m.lines('EDIT(F)');
 for(let i=0;i<count;i++)m.lines(line);
 m.lines('.');m.lines('PERMIT(F,GUEST4)');
 const index=m.media.files.get(2),at=128+70*24;
 let peak=0;
 const io=m.io.bind(m);
 m.io=()=>{
  io();
  peak=Math.max(peak,index[at+12]);
  if(index[at+12])assert.equal(index[at+11],8);
 };
 assert.deepEqual(m.lines('LIST(F)','LIST(GUEST1.F)'),Array(2).fill((line+'\n').repeat(count)+'COMMAND:'));
 assert.equal(index[at+12],0);
 assert.equal(peak,2);
});
