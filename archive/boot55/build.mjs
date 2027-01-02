import {assemble} from '../../docs/usercode.js';
import {adapt} from '../figure7/profile.mjs';
import {extraStrobe} from './extra.mjs';
import {scheduling} from './scheduling.mjs';
import {format} from '../../docs/781a/cold.js';
import {rebuild} from './rebuild.mjs';
import {transfer} from './reel.mjs';
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs';
import {Scale,index} from '../../docs/781a/scale.js';
import deck from '../../docs/781a/scale-deck.js';
import {put} from '../../docs/resident.js';
import {install} from '../781a/installation.mjs';
import {compile918,compileArchive,sourceBytes} from '../../docs/imp-self.js';
import {placeIMP} from '../../docs/resident.js';
const source=name=>read(new URL(name+'.imp',import.meta.url),'utf8');
const executives=process.argv.includes('--executives');
const extra=executives||process.argv.includes('--extra');
const filesTrial=process.argv.includes('--files');
if(filesTrial&&extra)throw Error('Select one experimental pack');
const withdrawal=filesTrial||extra||process.argv.includes('--withdrawal');
const demonsTrial=withdrawal||process.argv.includes('--demons');
const inputTrial=process.argv.includes('--april-read');
const april=demonsTrial||inputTrial||process.argv.includes('--april');
if(demonsTrial&&inputTrial)throw Error('Select one experimental pack');
const trial=filesTrial?'files':executives?'executives':extra?'extra':withdrawal?'withdrawal':
 demonsTrial?'demons':inputTrial?'april-read':april?'april':'';
const dir='build/boot55/'+(trial?trial+'/':'');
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
splice('\nop=integer(s)\n',null,'\n'+source('../781a/cold/dump').replace('cc=82400,h=114664','cc=184384,h=180224')+source('operator')+source('start'));
p=edit(p).replace('start=65536','daemon=72576,start=65536')
 .replace('188416,2048,215040','188416,768,198400')
 .replace('%routine drop(%integer proc)\n %integer a,b','%routine drop(%integer proc)\n %integer a,b,k,t')
 .replace(' integer(b+708)=0\n',source('rows')+' integer(b+708)=0\n')
 .replace('  b=integer(t+704)\n  fail(73) %if b>=t+2048\n  integer(t+704)=b+64',
          '  b=integer(63356)\n  fail(73) %if b=0\n  integer(63356)=integer(b)')
 .replace('  %return %if reserve(first)>active %or integer(s+40)>=limit',source('pressure'))
 .replace(' first=integer(s+88)',` n=0
 %cycle r=start,stride,top
  n=n+1 %if integer(pointer(r))#0
 %repeat
 %return %if n>=14
 first=integer(s+88)`)
 .replace('  %cycle\n   waiting=0',source('exstart')+source('arrivals')+'  %cycle\n   waiting=0')
 .replace('j<55','j<59').replace('j>=55','j>=59')
 .replace(' g=id//14',' %return %if proc>=daemon\n g=id//14')
 .replace('n-551 %if 552<=n<=578','n-999 %if 1000<=n<=1026')
 .replace('n-20 %if 48<=n<=49','n-20 %if 48<=n<=50')
 .replace('integer(m+192)=200704','integer(m+192)=204800')
 .replace(' fail(74) %unless integer(proc+124)=0','')
 .replace('integer(slot)=512','integer(slot)=integer(m+712)')
 .replace('  integer(proc+104)=integer(m+1024) %if integer(proc+116)=0',`  %if 256<=n<304 %start
   integer(proc+104)=integer(m+1024)
   integer(proc+108)=integer(m+1028)
   integer(56000+4*number(proc))=integer(m+1032)
  %finish`).text;
splice(' %if integer(proc+116)=0 %start',' integer(2000)=m',source('map'));
splice('  %if integer(proc+96)=9 %start','  %if integer(proc+124)#0','');
splice('  %if integer(proc+96)=1 %and',' %finish\n charge(proc,used)',source('stop'));
p=p.replace('  %if 11<=integer(proc+96)',source('exsvc')+source('seek')+source('pin')+source('detach')+source('login')+'  %if 11<=integer(proc+96)');
p=p.replace(/^ *!.*$/gm,'')
 .replace(' integer(proc+48)=now',` integer(proc+48)=now
 %if integer(55088)=0 %or now+120<integer(55088) %then %c
  integer(55088)=now+120`)
 .replace('%routine expire\n %integer i','%routine expire\n %integer i\n integer(55088)=0')
 .replace('   integer(i+52)=1',`   integer(i+52)=1
  %finish
  %if integer(i)=0 %and integer(i+24)>0 %and integer(i+52)=0 %start
   %if integer(55088)=0 %or integer(i+48)+120<integer(55088) %then %c
    integer(55088)=integer(i+48)+120`)
 .replace(' %if integer(proc+24)>=integer(c+16) %start\n  reduce(proc,-1)',` %if integer(proc+24)>=integer(c+16) %or %c
  (empty=0 %and lastslot(proc)>=slots(proc)+1776) %start
  reduce(proc,-1)
  %if integer(proc+24)>=integer(c+16) %or integer(proc+24)>=112 %start
   %cycle r=slots(proc)+16,16,lastslot(proc)
    %if integer(r+8)=0 %and integer(r+4)#0 %then release(proc,r)
   %repeat
   integer(55092)=integer(55092)+1
  %finish`);
p=scheduling(p,source).replace(/^ *!.*$/gm,'').replace(/^ +/gm,'');
// Report 1, Table 4. Keep the Report 4 grants and successor rows.
if(demonsTrial)p=edit(p).replace('integer(daemon+120)=1',
 'integer(daemon+4)=2\ninteger(daemon+120)=1').text;
// Adams, pp. 101–103. Carry the sampled reference through OUT to LEAVE.
// Existing dirty/writeback bits and the overrun rule remain independent.
if(withdrawal)p=edit(p)
 .replace('integer(slot+12)=integer(slot+12)&2\nk=common',
          'integer(slot+12)=integer(slot+12)&6\nk=common')
 .replace('integer(slot+12)=integer(slot+12)!8 %unless reason=1',
          'integer(slot+12)=integer(slot+12)!8 %if reason#1 %and %c\ninteger(slot+12)&4#0\ninteger(slot+12)=integer(slot+12)&10').text;
if(extra)p=extraStrobe(p,edit);
// Adams describes a later group of executive processes. Test this
// assignment separately from the single DEMONS assumption for 781A.
if(executives)p=edit(p).replace('integer(p+4)=1\ninteger(p+124)',`integer(p+4)=1
integer(p+4)=2 %if p>daemon
integer(p+124)`).text;
write(dir+'p2.imp',p);
const linker=new Scale(1,{trialP2:p});
const B=4096,rdu=new Uint8Array(52*B),v=new DataView(rdu.buffer);
rdu.set(linker.cpu.memory.subarray(0,16*B));
rdu.set(read('docs/781a/cohort.bin').subarray(0,B));
// P2 translation root and GLA in the IPL register image. Move the
// two initial reads clear of the station page records to frame 44.
v.setUint32(41084,1);
v.setUint32(1700,0x9f000000+60000);
v.setUint32(1752,24576);
v.setUint32(2560,0x05000000+180224);
v.setUint32(2568,0xa5000000+180248);
for(const off of [2320,2330,2350,2360])put(rdu,36864+off,' BCR 15,15');
const parts=[rdu];
function file(n,data){
 const tag=Buffer.alloc(4);
 tag.writeUInt32BE(n);
 parts.push(tag,data);
}
const task=install(1);
// Reuse the six-console relocation loop with the smaller resident link set.
const job=source('../781a/day/base');
const link=job.slice(job.indexOf(' body=integer(perm+3072)'),job.indexOf(' %if phase=8 %start\n  copy(org,work'))
 .replace('-l-integer','-integer').replace(' %if phase=5 %then integer(work)=24576 %and integer(work+4)=16','')
 .replaceAll('work+l','work')
 .replace(/ %if phase>=7 %then transfer[\s\S]*? p=integer\(perm\+3116\)/,' p=integer(perm+3116)')
 .replace('   bind\n   ->badgen %if err#0',`   ->badgen %unless string(p+12)="I#PERM"
   integer(q)=r
   integer(q+4)=target
   integer(q+8)=r`);
const gen=source('generate').replace('! LINK',link);
const loader={base:source('../781a/loader')};
if(april)adapt(loader);
if(inputTrial){
 const test='     ->unresolved %unless string(p+12)="I#PERM"';
 loader.base=edit(loader.base).replace(test,`     %if string(p+12)="S#READ" %start
      t=perm+2500
     %finish %else %start
${test}
     %finish`).text;
}
const commands=filesTrial?edit(source('commands'))
 .replace(' %if cmd="CHERISH"',source('copyfile')+' %if cmd="CHERISH"').text:source('commands');
const bci=edit(source('../781a/bci'))
 .replace(' ->bad %unless 1<=length(a)<=8 %and length(b)<=8',source('queue')+commands)
 .replace(/login:[\s\S]*?%cycle\n output/,'%cycle\n output')
 .replace('%integer i,n,j','%constinteger job=7352320\n%integer batch,pos,total,printed,i,n,j')
 .replace(' string(box+64)=t',source('spool')+' string(box+64)=t')
 .replace('%integer batch,pos','%integer dirty,phase,batch,pos')
 .replace('say("EMAS',gen+rebuild(source).replaceAll('phase','step')+'dirty=0\ntotal=0\nphase=0\nbatch=0\nsay("EMAS')
 .replace(' output("COMMAND:")\n input',source('reader'))
 .replace(' %if cmd="EDIT" %start',source('batch')+' %if cmd="EDIT" %start\n  ->bad %if batch#0\n  string(box+16)=a\n  service(31)\n  ->missing %if integer(box+4)#0')
 .replace('  save(a,n,1) %if n>0','  save(a,n,1) %if n>0\n  service(21)')
 .replace('->bad %if n+length(line)>4063','%if n+length(line)>4063 %then service(21) %and ->bad')
 .replace(' cmd=""',' %if line="REBUILD" %and batch=0 %then rebuild(7) %and ->next\n %if line="RUNTIME" %and batch=0 %then rebuild(8) %and ->next\n cmd=""')
 .replace(' cmd=""',' %if line="DISCONNECT" %then service(21) %and ->next\n cmd=""')
 .replace(' cmd=""',' %if line="SYSGEN" %and batch=0 %then generate %and ->next\n cmd=""')
 .replace('    service(5)','    output(string(box+64))')
 .replace('>4063','>196592').replace('! LOADER',()=>loader.base
 .replace('%routine compile',source('workspace')+'%routine compile')
 .replace(' %integer k,d,p,x,y',' %integer k,d,p,x,y\n prepare')
 .replace(' *SVC_8',' dirty=1\n *SVC_8')
 .replace('    service(5)','    output(string(box+64))').replace('  service(5)','  output(string(box+64))'))
 .replace(' ->login %if line="LOGOUT"',source('logout')).text;
const allocator=source('../781a/day/files').split('%routine bits')[1].split('%integerfn claim')[0];
const indexCode=source('../rotating/index').replace('%integerfn section',
 '%routine bits'+allocator.replace('>12288','>1025')+source('allocation')+'%integerfn section')
 .replace('0<=want<=1024','0<=want<=48').replaceAll('0:63','0:2');
const director=edit(source('../781a/director'))
 .replace(',idx=262144','').replace('%integer op','%integer idx,lock,op')
 .replace('%cycle\nop=',source('../scale/index').split('%integerfn find')[0]+'lock=0\n%cycle\nop=')
 .replace('b+16+j','b+32+j').replace('b+144','b+160')
 .replace('%integer idx,lock,op','%constinteger map=1011712\n%integer attached,who,owner,first,rights,pages\n%integer idx,lock,op')
 .replace('lock=0\n%cycle',source('account')+indexCode+source('numbers')+'attached=0\nlock=0\n%cycle')
 .replace('op=integer(box)','op=integer(box)\np=0\npages=0')
 .replace(/%if op=14[\s\S]*?spare=0/,source('jobcontrol')+source('store')+source('files')+'spare=0')
 .replace(/%if op=11[\s\S]*?bad:/,(filesTrial?source('management'):'')+source('directory')+source('connect')+'bad:')
 .replace('done:\n*SVC_6',`done:
%if lock=1 %start
 %if p#0 %and pages>0 %and attached=0 %start
  %cycle i=256,1,255+pages
   integer(master+712)=i
   *SVC_13
  %repeat
  byteinteger(p+11)=0
  byteinteger(p+12)=0
 %finish
 unlock
 lock=0
%finish
*SVC_6`).text;
write(dir+'director.imp',director);
write(dir+'bci.imp',bci);
const bciDeck=Buffer.from(bci.replace(/'[^']*'|"[^"]*"|[a-z]+/g,s=>/^[a-z]/.test(s)?s.toUpperCase():s));
task.memory.fill(0,7200768,7208960+20480);
placeIMP(task.memory,compileArchive(bciDeck),7200768,7217152,7221248,7225344,16384);
rdu.set(task.pages.get(32),32*B);
for(const off of [136,184])v.setUint32(32*B+off,7200768);
rdu.fill(0,32*B+512,32*B+524);
// Separate master and private GLA templates for the login process.
rdu.copyWithin(34*B,32*B,33*B);
const executive=source('executive').replace('! ARCHIVE',source('archive')).replace('! CELLS',indexCode.replace(/%routine flush[\s\S]*?%integerfn section/,'%integerfn section'));
write(dir+'executive.imp',executive);
for(const [off,x] of [[132,0x02000600],[136,42*B],[184,42*B],[188,37*B],[192,44*B],[196,36*B]])v.setUint32(34*B+off,x);
placeIMP(rdu,compile918(executive),42*B,36*B,37*B,44*B,8192);
rdu.copyWithin(40*B,36*B,37*B);
rdu.fill(0,36*B,37*B);
rdu.copyWithin(33*B,32*B,33*B);
for(const [off,x] of [[132,0x02000600],[136,39*B],[184,39*B],[188,37*B],[192,51*B],[196,36*B]])v.setUint32(33*B+off,x);
placeIMP(rdu,compile918(source('demons')),39*B,36*B,37*B,51*B);
rdu.copyWithin(35*B,36*B,37*B);
rdu.fill(0,36*B,37*B);
placeIMP(rdu,compile918(director),48*B,36*B,37*B,50*B,8192);
transfer(rdu,task.pages);
// Keep IOCP(1) at 1900 and the compiler's own listing routine untouched.
const app=task.pages.get(2322);
const dispatch=put(app,1850,` LA 2,7
 CR 0,2
 BC 8,1976(12)
 LA 2,1
 CR 0,2
 BC 8,1900(12)
 LA 2,3
 CR 0,2
 BC 7,1512(12)
 LA 0,5
 BC 15,1512(12)`);
const print=assemble(read(new URL('string.uc',import.meta.url),'utf8')).bytes.subarray(1976);
if(dispatch.bytes.length>50||!print.length||print.length>72)throw Error('Station IOCP overlap');
app.set(print,1976);
if(inputTrial){
 const code=assemble(read(new URL('../residency/integer.uc',import.meta.url),'utf8')).bytes;
 if(code.length<=2500||code.length>3000||app.subarray(2500,code.length).some(Boolean))
  throw Error('S#READ would overlap the station PERM');
 app.set(code.subarray(2500),2500);
}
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
// Installation kit carries static pages and the five source decks.
const kit=rdu.slice();
for(const n of [1,2,3,4,5,6,35,36,39,40,42,43,48,49])kit.fill(0,n*B,(n+1)*B);
for(let i=0;i<57;i++)file(65000+i,i<52?kit.subarray(i*B,(i+1)*B):new Uint8Array(B));
for(const [i,bytes] of [Buffer.from(p.toUpperCase()),sourceBytes(director),sourceBytes(source('demons')),bciDeck,sourceBytes(executive)].entries()){
 const data=Buffer.alloc(8*B);
 data.writeUInt32BE(bytes.length);
 data.set(bytes,4);
 for(let j=0;j<8;j++)file(82000+512+1844+8*i+j,data.subarray(j*B,(j+1)*B));
}
const recovery=format(read('docs/781a/system.bin'));
for(const [n,page] of recovery.files)
 if(n===91037||n>=91200&&n<=91254||n>=92000&&n<=92096)file(n,page);
write(dir+'system.bin',Buffer.concat(parts));
