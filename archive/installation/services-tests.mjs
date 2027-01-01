import {decks} from '../781a/day/profile.mjs';
import {adapt as native} from '../native/profile.mjs';
import {adapt as rotating} from '../rotating/profile.mjs';
import {adapt} from './profile.mjs';
import {readFileSync} from 'node:fs';
import {compile918,start} from '../../docs/imp-self.js';
import assert from 'node:assert/strict';
import test from 'node:test';
const d=decks(n=>readFileSync('archive/781a/cold/'+n,'ascii'));
native(d);rotating(d);adapt(d);
function run(body){
 const {cpu,v}=start(compile918(body+'\n%endofprogram'),6010000);
 while(!cpu.done&&cpu.steps<10000000)cpu.step();
 assert.ok(cpu.done);
 return v;
}
test('Rees access matrix for owner and individual plus public',()=>{
 const v=run(d.files.split('attached=0')[0]+`
idx=262144
p=idx+128
integer(p+20)=3200<<16
cell=300000
%cycle i=0,1,15
 byteinteger(p+9)=i
 integer(idx+3200)=(i<<28)!(2<<16)
 %cycle j=0,1,15
  byteinteger(p+10)=j
  %cycle n=0,1,3
   %cycle who=1,1,3
    byteinteger(cell)=allowed(p,who,1,1<<n)
    cell=cell+1
   %repeat
  %repeat
 %repeat
%repeat
%cycle i=0,1,3
 byteinteger(p+11)=1<<i
 %cycle j=0,1,3
  byteinteger(p+12)=1
  byteinteger(cell)=allowed(p,1,1,1<<j)
  byteinteger(p+12)=255
  byteinteger(cell+1)=allowed(p,1,1,1<<j)
  cell=cell+2
 %repeat
%repeat`);
 let address=300000;
 for(let i=0;i<16;i++)for(let j=0;j<16;j++)for(let n=0;n<4;n++)
  for(const rights of [i,i,0])assert.equal(v.getUint8(address++),((rights|j)>>n)&1);
 for(let i=0;i<4;i++)for(let j=0;j<4;j++){
  assert.equal(v.getUint8(address++),+(i===j&&i>=2));
  assert.equal(v.getUint8(address++),0);
 }
});
test('PART paged inbox stays off MAIN-Q, inhibition, return routing and FIFO',()=>{
 const v=run(`%begin
%integer x,y
%routine fail(%integer n)
 integer(17000)=n
 %stop
%end
`+d.p2.slice(d.p2.indexOf('%constinteger pool='),d.p2.indexOf('%routine submit'))+`
initialise
kick(14,3,94,7,222)
kick(14,3,94,8,333)
%cycle x=1,1,2
 y=take
 reply(y,integer(y+12))
 give(y)
%repeat
integer(18000)=take
integer(18004)=integer(pool+32*integer(heads+16*94+8))
integer(heads+16*94+12)=1
integer(18008)=receive(94)
integer(heads+16*94+12)=0
integer(18012)=receive(94)
integer(18016)=receive(94)
integer(18020)=receive(94)
integer(18024)=receive(93)`);
 assert.deepEqual(Array.from({length:7},(_,i)=>v.getUint32(18000+i*4)),[0,94*65536+7,0,222,333,0,0]);
});
test('experimental SPAM changes only at saturation boundaries',()=>{
 const v=run('%begin\n%integer x\n'+readFileSync('archive/installation/pressure.imp','ascii')+`
%cycle x=0,1,2048
 byteinteger(18000+x)=pressure(x,1536,2048)
%repeat`);
 for(let i=0;i<=2048;i++)assert.equal(v.getUint8(18000+i),i<1536?1:i<2048?2:3);
});
test('P2 retargets a pseudo-drum slot only after a real site becomes free',()=>{
 // Observe the hardware gate separately from the original allocation logic.
 const site=d.p2.slice(d.p2.indexOf('%owninteger low=1'),d.p2.indexOf('! Read-shared catalogue'));
 const migrate=d.p2.slice(d.p2.indexOf('%routine migrate'),d.p2.indexOf('%integerfn choose'));
 const v=run(`%begin
%constinteger sites=45056,s=40960,real=1536,end=2048
%integer i
%routine fail(%integer n)
 integer(18000)=n
 %stop
%end
%routine move(%integer action,proc,slot,address)
 fail(15) %unless action=5 %and proc=0 %and slot=78000
 integer(18004)=address
 integer(18008)=integer(slot+4)
%end
`+site+migrate+`
%cycle i=1,1,real
 integer(sites+4*i)=66000
%repeat
integer(sites+4*2048)=78000
integer(78004)=2048
integer(s+36)=1537
integer(s+108)=1
migrate
fail(20) %unless integer(78004)=2048
integer(66004)=917
release(67000,66000)
migrate`);
 assert.deepEqual([18000,18004,18008,78004,45056+4*917,45056+8192,40960+108].map(i=>v.getUint32(i)),[0,917,2048,917,78000,0,0]);
});
