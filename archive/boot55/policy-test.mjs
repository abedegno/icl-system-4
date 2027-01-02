// Execute the installed FAST in P2 on controlled vectors. Replace an empty
// command list after I/O and read the vector before the next publication.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Boot55} from '../../docs/781a/boot55.js';
import {format} from '../../docs/781a/cold.js';
const image=readFileSync('build/boot55/system.bin');
const m=new Boot55(format(image));
const tests=[[2,1,0,0,2,1,0,1,2,0],Array.from({length:181},(_,i)=>256*(i%3)+16*((i>>2)%4)+((i>>4)%3))];
function order(input){
 const remain=input.map((key,i)=>({key,index:i+1}));
 const answer=[];
 while(remain.length){
  const drum=remain[0].key>>8,first=answer.length;
  for(let j=0;j<8;j++){
   const eligible=remain.filter(x=>x.key>>4===16*drum+j%4);
   if(!eligible.length)continue;
   const next=eligible.sort((a,b)=>a.key-b.key)[0];
   answer.push(next.index);
   remain.splice(remain.indexOf(next),1);
  }
  answer[first]+=(answer.length-first)*0x1000000;
 }
 return answer;
}
const io=m.io.bind(m),step=m.cpu.step.bind(m.cpu);
let pending;
m.io=()=>{
 io();
 if(!tests.length||m.get(61000)||m.drums.pending.length||m.drums.active)return;
 const input=tests.shift();
 pending=order(input);
 m.set(61000,input.length);
 input.forEach((v,i)=>m.set(61004+4*i,v));
};
m.cpu.step=()=>{
 if(pending&&m.cpu.state===2&&m.cpu.pc===36864+2340){
  assert.equal(m.get(61000),0);
  assert.deepEqual(pending.map((_,i)=>m.get(61804+4*i)),pending);
  console.log('FAST order and chain lengths checked',pending.length);
  pending=null;
 }
 step();
};
m.lines('USER01');m.lines('DEMO');
assert.ok(!pending&&!tests.length);
m.cpu.step=step;
m.io=io;
// Use the pack's actual IMP functions with a private test bitmap.
const src=readFileSync('build/boot55/p2.imp','utf8');
function fn(name){
 const a=src.indexOf('%integerfn '+name+'(');
 assert.ok(a>=0);
 return src.slice(a,src.indexOf('\n%end',a)+5);
}
const deck=`%begin
%integer mode,m,k,r,i,j,t,n
%byteintegerarray bits(0:4095)
${fn('bit')}
${fn('keep')}
m=addr(bits(0))
t=0
%cycle mode=1,1,3
%cycle r=0,1,3
integer(m+68)=2048+512*r
%cycle k=0,1,15
%cycle j=0,1,7
n=1016+j
%cycle i=0,1,3
byteinteger(m+2048+512*((r+i+1)&3)+(n>>3))=((k>>i)&1)<<(7-j)
%repeat
write(keep(m,n),1)
%repeat
%repeat
%repeat
%repeat
%endofprogram`;
for(const line of ['EDIT(S)',...deck.toUpperCase().split('\n'),'.'])assert.match(m.lines(line)[0],/^>|SAVED/);
assert.match(m.lines('IMP(S,O)')[0],/SAVED/);
const actual=m.lines('RUN(O)')[0].match(/\d+/g).map(Number),expected=[];
for(let mode=1;mode<=3;mode++)for(let r=0;r<4;r++)for(let k=0;k<16;k++)for(let j=0;j<8;j++){
 const retain=mode===1?k!==0:mode===2?!!(k&8)||(k&7)===7:false;
 expected.push(retain?128>>j:0);
}
assert.deepEqual(actual,expected);
console.log('Three methods, four rotations, 16 histories and eight bit positions checked',actual.length);
for(let mode=1;mode<=3;mode++){
 const media=format(image);
 new DataView(media.rdu.buffer).setUint32(41040,mode);
 const cpu=new Boot55(media);
 for(const line of ['USER01','DEMO','EDIT(S)','%BEGIN','WRITE(47,1)','%ENDOFPROGRAM','.','IMP(S,O)'])cpu.lines(line);
 assert.equal(cpu.lines('RUN(O)')[0],' 47\nCOMMAND:');
 const sites=cpu.get(40996);
 cpu.waitUntil(cpu.drums.now+125e9);
 const idle=cpu.get(40996);
 assert.equal(cpu.lines('RUN(O)')[0],' 47\nCOMMAND:');
 console.log('Policy, sites before and after expiry',mode,sites,idle);
}
