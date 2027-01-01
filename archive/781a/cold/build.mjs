import {readFileSync,writeFileSync} from 'node:fs';
import {compileArchive,compile918} from '../../../docs/imp-self.js';
import {assemble} from '../../../docs/usercode.js';
import {placeIMP,put} from '../../../docs/resident.js';
import {System781A} from '../system.mjs';
import {install} from '../installation.mjs';
const source=name=>readFileSync(new URL(name,import.meta.url),'ascii');
const replace=(text,from,to,value)=>{
  const a=text.indexOf(from),b=text.indexOf(to,a+1);
  if(a<0||b<0)throw Error('Missing source boundary '+from);
  return text.slice(0,a)+value+text.slice(b);
};
let scheduler=source('../../mps74/scheduler.imp');
let live=source('../live.imp').replace('common(proc,n)','common(proc,integer(slot))')
 .replace('   r=integer(proc+96)','   r=integer(proc+96)\n'+source('services.imp'))
 .replace('   fail(12)',`   %if n=2400 %and integer(m+704)=1 %then integer(2028)=48
   fail(12)`)
 .replace('   %if n>=512',`   %if integer(proc+120)>=2 %start
    ->skipmap %if n=512 %or n=528 %or n=529
    n=512 %if n=2344
    n=n-1817 %if 2345<=n<=2346
   %finish
   %if n>=512`)
 .replace('   integer(2020)=f\n   integer(2028)=48','skipmap:\n   integer(2020)=f\n   integer(2028)=48')
 .replace(' integer(204800+64)=0',` integer(204800+2048)=0
 integer(204800+2112)=0
 integer(204800+2116)=0
 integer(204800+64)=0`)
 .replace('  fail(26)',`  %if integer(proc+120)>=2 %start
   n=2344 %if n=512
   n=n+1817 %if 528<=n<=529
  %finish
  fail(26)`)
 .replace('  page(proc,n,0)',`  %if n=2400 %start
   fail(36) %unless integer(m+704)#0
   integer(proc+104)=integer(m+700)
  %finish
  page(proc,n,0)`);
// The transfer request carries its own blocking flag. Use the same
// shared-page lookup for frame allocation and for drum operations.
const common=scheduler.slice(scheduler.indexOf('%integerfn common'),scheduler.indexOf('%routine out'));
scheduler=scheduler.replace(common,'').replace('%routine move',source('address.imp')+common+'%routine move')
 .replace(' integer(s+64)=action',` integer(s+120)=0
 %if action>=4 %or integer(slot)=32 %or integer(slot+4)>real %or %c
  address=buffer %then integer(s+120)=1
 %if proc#0 %and common(proc,integer(slot))#0 %then integer(s+120)=1
 %if action=1 %or action=4 %then %c
  integer(s+112)=backing(proc,integer(slot))
 integer(s+64)=action`)
 .replace(' %result=n-997',` %result=n-482 %if 512<=n<=515
 %result=n-997`)
 .replace('! LIVE ROUTINES',source('../domains.imp')+live+source('boot.imp'));
scheduler=scheduler.slice(0,scheduler.indexOf('op=integer(s)'))+
`now=0
top=start+2*stride
integer(s+24)=top
limit=201
real=1536
end=2048
mode=1
cold
%endofprogram
`;
const bytes=new TextEncoder().encode(scheduler.toUpperCase());
const supervisor=compileArchive(bytes);
let dir=source('../director.imp');
const coldDir=source('director.imp')
 .replace('! CONSOLE',dir.slice(dir.indexOf('%if op=3'),dir.indexOf('%if op=14')))
 .replace('! SEARCH',dir.slice(dir.indexOf('spare=0'),dir.indexOf('%if op=11')));
let bci=replace(source('../bci.imp'),'%integerfn load','! LOADER',source('window.imp'));
bci=replace(bci,'login:', '%cycle\n output("COMMAND:', '')
 .replace(' ->login %if line="LOGOUT"',` %if line="LOGOUT" %start
  output("SYSTEM NAME:")
  *SVC_12
 %finish`)
 .replace(' %if cmd="EDIT"',` %if cmd="PERMIT" %start
  ->bad %unless b="R" %or b="RW"
  string(box+16)=a
  integer(box+8)=1
  integer(box+8)=3 %if b="RW"
  service(16)
  ->missing %if integer(box+4)#0
  ->next
 %finish
 %if cmd="EDIT"`)
 .replace('! LOADER',source('../loader.imp').replaceAll('copy(0,','copy(7503872,').replaceAll('integer(3400)','integer(7507272)').replaceAll('integer(3404)','integer(7507276)'));
const B=4096,system=new System781A([{}, {}, {}],{program:supervisor});
const mem=system.cpu.memory,v=system.view;
put(mem,36864+2330,' BCR 15,15');
put(mem,36864+2340,' BCR 15,15');
const boot=assemble(source('ipl.uc')).bytes;
if(boot.length>1700)throw Error('IPL stub overlaps scratch constants');
mem.set(boot.subarray(1536),1536);
for(let i=0;i<17;i++){
  const at=2560+i*8;
  const dest=i===0?150000:i===1?150024:(i-1)*B;
  v.setUint32(at,(i===0?0x05000000:0xa5000000)+dest);
  v.setUint32(at+4,(i===16?0:0x40000000)+(i===0?24:i===1?3072:B));
}
v.setUint32(1764,0x10000000+2560+17*8);
v.setUint32(1768,0x48010000);
[0x9f000000+60000,0,0,0,1216,0,0,0x02000000,4096,0,4096,32768,36864,16384,4096,416]
 .forEach((n,i)=>v.setUint32(1700+i*4,n));
v.setUint32(0,1536);
v.setUint32(8,0xa5000400);
v.setUint32(12,3072);
const rdu=new Uint8Array(52*B);
rdu.set(mem.subarray(0,65536));
const d=new Uint8Array(64*B);
placeIMP(d,compile918(coldDir),196608,147456,151552,200704);
rdu.set(d.subarray(36*B,37*B),35*B);
placeIMP(d,compile918(source('demons.imp')),50*B,147456,151552,51*B);
rdu.set(d.subarray(36*B,37*B),36*B);
rdu.set(d.subarray(48*B,52*B),48*B);
const template=install(1);
const initial=template.pages.get(32);
for(let i=0;i<3;i++){
  const page=initial.slice(),w=new DataView(page.buffer);
  w.setUint32(132,0x02000600);
  w.setUint32(136,i===2?50*B:48*B);
  w.setUint32(512,65536+(i%2)*512);
  [w.getUint32(136),151552,(i===2?51:49)*B,147456].forEach((x,k)=>w.setUint32(184+k*4,x));
  rdu.set(page,(32+i)*B);
}
const user=template.memory;
user.fill(0,0,4*B);
placeIMP(user,compile918(bci),16,65536,69632,12288,8192);
new DataView(user.buffer).setUint32(0,16384);
new DataView(user.buffer).setUint32(4,16);
const sparse=[];
for(let i=0;i<2048;i++){
  const p=user.subarray(i*B,(i+1)*B);
  if(p.some(Boolean)&&!(i>=1760&&i<=1764))sparse.push([82640+i,p]);
}
// Offline formatting of two owner indexes and two quadrant name tables.
for(let i=0;i<2;i++){
  const q=40960*i,index=new Uint8Array(B),names=new Uint8Array(B);
  const label=(at,name)=>at.set([name.length,...new TextEncoder().encode(name)]);
  label(names.subarray(1024),'GUEST'+(i+1));
  label(names.subarray(1032),'DEMO');
  label(index,'GUEST'+(i+1));
  label(index.subarray(32),'MANAGR.BASEFILE');
  label(index.subarray(48),'SS#GLA');
  const v=new DataView(index.buffer);
  v.setUint32(8,224);
  v.setUint32(12,3200);
  v.setUint32(64,82640);
  v.setUint32(68,82656);
  for(let j=3200;j<4092;j+=4)v.setUint32(j,j+4);
  sparse.push([q,new Uint8Array(B)],[q+1,names],[q+2,index]);
}
const out=new Uint8Array(rdu.length+sparse.length*(B+4));
out.set(rdu);
for(const [i,[n,p]] of sparse.entries()){
  const at=rdu.length+i*(B+4);
  new DataView(out.buffer).setUint32(at,n);
  out.set(p,at+4);
}
const path=new URL('../../../docs/781a/system.bin',import.meta.url);
if(process.argv.includes('--check')){
  if(!readFileSync(path).equals(out))throw Error('Stale system.bin. Run npm run build:781a');
}else writeFileSync(path,out);
console.log('Supervisor',supervisor.sizes,'System media',out.length);
