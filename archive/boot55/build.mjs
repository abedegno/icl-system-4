import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs';
import {Scale,index} from '../../docs/781a/scale.js';
import deck from '../../docs/781a/scale-deck.js';
import {put} from '../../docs/resident.js';
import {install} from '../781a/installation.mjs';
import {compile918} from '../../docs/imp-self.js';
import {placeIMP} from '../../docs/resident.js';
const source=name=>read(new URL(name+'.imp',import.meta.url),'utf8');
const dir='build/boot55/';
mkdirSync(dir,{recursive:true});
// Match each edit once. A changed upstream deck needs a fresh comparison.
function edit(text){
 return {
  replace(anchor,value){
   const changed=text.replace(anchor,value);
   if(changed===text||typeof anchor==='string'&&text.indexOf(anchor)!==text.lastIndexOf(anchor))
    throw Error('Check source anchor '+anchor);
   return edit(changed);
  },
  text
 };
}
let p=deck.p;
function splice(a,b,code){
 const from=p.indexOf(a),to=b?p.indexOf(b,from):p.length;
 if(from<0||to<=from)throw Error(a);
 p=p.slice(0,from)+code+p.slice(to);
}
splice('%routine move(', ' integer(s+64)=action',source('move'));
splice('\nop=integer(s)\n',null,'\n'+source('start'));
p=edit(p).replace('start=65536','daemon=72576,start=65536')
 .replace('188416,2048,215040','188416,4096,212992').replace('b>=t+2048','b>=t+4096')
 .replace(' first=integer(s+88)',` n=0
 %cycle r=start,stride,top
  n=n+1 %if integer(pointer(r))#0
 %repeat
 %return %if n>=7
 first=integer(s+88)`)
 .replace('j<55','j<56').replace('j>=55','j>=56')
 .replace(' g=id//14',' %return %if proc=daemon\n g=id//14')
 .replace('n-551 %if 552<=n<=578','n-999 %if 1000<=n<=1026')
 .replace(' fail(74) %unless integer(proc+124)=0','')
 .replace('integer(slot)=512','integer(slot)=integer(m+712)')
 .replace('  integer(proc+104)=integer(m+1024) %if integer(proc+116)=0','').text;
splice(' %if integer(proc+116)=0 %start',' integer(2000)=m',source('map'));
splice('  %if integer(proc+96)=9 %start','  %if integer(proc+124)#0','');
splice('  %if integer(proc+96)=1 %and',' %finish\n charge(proc,used)',source('stop'));
p=p.replace('  %if 11<=integer(proc+96)',source('login')+'  %if 11<=integer(proc+96)');
write(dir+'p2.imp',p);
const linker=new Scale(1,{trialP2:p});
const B=4096,rdu=new Uint8Array(52*B),v=new DataView(rdu.buffer);
rdu.set(linker.cpu.memory.subarray(0,16*B));
rdu.set(read('docs/781a/cohort.bin').subarray(0,B));
// P2 translation root and GLA in the IPL register image. Move the
// two initial reads clear of the station page records to frame 44.
v.setUint32(1700,0x9f000000+60000);
v.setUint32(1752,24576);
v.setUint32(2560,0x05000000+180224);
v.setUint32(2568,0xa5000000+180248);
for(const off of [2320,2330,2350])put(rdu,36864+off,' BCR 15,15');
const parts=[rdu];
function file(n,data){
 const tag=Buffer.alloc(4);
 tag.writeUInt32BE(n);
 parts.push(tag,data);
}
const task=install(1);
const bci=edit(source('../781a/bci')).replace('! LOADER',()=>source('../781a/loader'))
 .replace(/login:[\s\S]*?%cycle\n output/,'%cycle\n output')
 .replace(' ->login %if line="LOGOUT"',' %if line="LOGOUT" %start\n  output("SYSTEM NAME:")\n  *SVC_3\n %finish').text;
const director=edit(source('../781a/director'))
 .replace(',idx=262144','').replace('%integer op','%integer idx,lock,op')
 .replace('%cycle\nop=',source('../scale/index').split('%integerfn find')[0]+'lock=0\n%cycle\nop=')
 .replace('b+16+j','b+32+j').replace('b+144','b+160')
 .replace(/%if op=14[\s\S]*?spare=0/,'claimindex(integer(b+16))\nlock=1\nspare=0')
 .replace(' f=(integer(p+20)&65535)<<12',' f=((integer(p+20)&65535)-1000-128*(integer(b+16)-128)+256)<<12')
 .replace(' f=j<<12',' f=j<<12\n integer(master+712)=j')
 .replace(' integer(p+20)=j',' integer(p+20)=1000+128*(integer(b+16)-128)+j-256\n *SVC_13')
 .replace('done:\n*SVC_6','done:\n%if lock=1 %start\n unlock\n lock=0\n%finish\n*SVC_6').text;
write(dir+'director.imp',director);
write(dir+'bci.imp',bci);
task.memory.fill(0,7208960,7208960+20480);
placeIMP(task.memory,compile918(bci),7208960,7217152,7221248,7225344,8192);
rdu.set(task.pages.get(32),32*B);
rdu.fill(0,32*B+512,32*B+524);
// Separate master and private GLA templates for the login process.
rdu.copyWithin(33*B,32*B,33*B);
for(const [off,x] of [[132,0x02000600],[136,39*B],[184,39*B],[188,37*B],[192,51*B],[196,36*B]])v.setUint32(33*B+off,x);
placeIMP(rdu,compile918(source('demons')),39*B,36*B,37*B,51*B);
rdu.copyWithin(35*B,36*B,37*B);
rdu.fill(0,36*B,37*B);
placeIMP(rdu,compile918(director),48*B,36*B,37*B,49*B);
for(const [n,page] of task.pages)if(n>=512&&page.some(Boolean))file(82000+n,page);
const names=new Uint8Array(B);
for(let j=0;j<55;j++){
 const page=index(j+1);
 names.set(page.subarray(0,7),32*j);
 names.set([4,68,69,77,79],32*j+8);
 page.fill(0,128,3200);
 new DataView(page.buffer).setUint32(16,0);
 file(192+j,page);
}
file(64,names);
write(dir+'system.bin',Buffer.concat(parts));
