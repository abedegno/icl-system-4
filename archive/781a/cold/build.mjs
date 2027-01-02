import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {compileArchive,compile918} from '../../../docs/imp-self.js';
import {assemble} from '../../../docs/usercode.js';
import {placeIMP,put} from '../../../docs/resident.js';
import {System781A} from '../system.mjs';
import {install} from '../installation.mjs';
const upper=text=>text.replace(/'[^']*'|"[^"]*"|[a-z]+/g,s=>/^[a-z]/.test(s)?s.toUpperCase():s);
import {firstPage,nightSupervisor,nightDemons} from '../six/profile.mjs';
import {decks} from '../day/profile.mjs';
const cache=process.argv.includes('--site');
const bounded=cache||process.argv.includes('--bounded');
const integerInput=process.argv.includes('--integer-input');
const stations=process.argv.includes("--six-lines");
const cohort=stations||process.argv.includes("--cohort");
const pool=cohort||process.argv.includes("--pool");
const figure7=pool||process.argv.includes("--figure7");
if(figure7&&integerInput)throw Error("Select one application PERM");
const residency=figure7||integerInput||process.argv.includes('--residency');
const session=residency||process.argv.includes('--session');
const integrated=session||process.argv.includes('--installation');
const rotating=integrated||process.argv.includes('--rotating');
const native=rotating||process.argv.includes('--native');
const chain=process.argv.includes('--chain');
if(native&&(chain||bounded))throw Error("Select one experiment");
if(chain&&bounded)throw Error('Select one experiment');
if((native||chain||bounded)&&process.argv.includes('--browser'))throw Error('Experimental Supervisor is local only');
const day=native||chain||bounded||process.argv.includes('--day');
const six=day||process.argv.includes('--six');
const read=name=>readFileSync(new URL(name,import.meta.url),'ascii');
function source(name){
  if(day)return read(name);
  if(six){
    if(['channel.imp','generation.imp','executive-svc.imp','dump.imp','batch-svc.imp','archive-commands.imp','sysgen.imp','batch.imp'].includes(name))return '';
    if(['operator.imp','locks.imp','address.imp'].includes(name))return read('../six/'+name);
  }
  return read(name);
}
const replace=(text,from,to,value)=>{
  const a=text.indexOf(from),b=text.indexOf(to,a+1);
  if(a<0||b<0)throw Error('Missing source boundary '+from);
  return text.slice(0,a)+value+text.slice(b);
};
const combined=day?decks(read):null;
if(native)(await import('../../native/profile.mjs')).adapt(combined);
if(rotating)(await import('../../rotating/profile.mjs')).adapt(combined);
if(integrated)(await import('../../installation/profile.mjs')).adapt(combined);
if(session)(await import('../../session/profile.mjs')).adapt(combined);
if(residency)(await import('../../residency/profile.mjs')).adapt(combined);
if(figure7)(await import('../../figure7/profile.mjs')).adapt(combined);
if(pool)(await import('../../figure7/profile.mjs')).pool(combined);
if(stations)(await import('../../cohort/profile.mjs')).stations(combined);
let scheduler,coldDir,bci;
if(day){
  ({p2:scheduler,files:coldDir,base:bci}=combined);
  if(cohort){
    for(const [a,b] of [['target=31488','target=31744'],['3088)>1280','3088)>1024'],['27392-integer','27648-integer'],['work+27388','work+27644'],['area+2816,area,1280','area+3072,area,1024'],['area,work+24576,2816','area,work+24576,3072']]){
      if(bci.split(a).length!==2)throw Error(a);
      bci=bci.replace(a,b);
    }
  }
  if(chain)bci=(await import('../../fidelity/chain.mjs')).chain(bci);
  if(bounded)scheduler=(await import('../../fidelity/bounds.mjs')).bounded(scheduler,cache);
}else{
scheduler=source('../../mps74/scheduler.imp');
let live=source('../live.imp').replace('grant,used,reason','grant,used,reason,kport').replace('common(proc,n)','common(proc,integer(slot))')
 .replace(' ! Optional station',source('owner-svc.imp')+source('batch-svc.imp')+' ! Optional station')
 .replace('   r=integer(proc+96)','   r=integer(proc+96)\n'+source('resume.imp')+source('generation.imp')+source('executive-svc.imp')+source('locks.imp')+source('services.imp'))
 .replace(' *BAL_15,2400(12)',` %if proc=start %and integer(proc+120)=0 %start
  integer(214800)=X'80004014'
  integer(214804)=X'8000501C'
 %finish
 %if 4<=integer(proc+124)<=6 %start
  f=22+2*(integer(proc+124)-4)
  integer(204864)=X'80000000'!f
  integer(204868)=X'80001000'!(f+1)
 %finish
 ! Map the two owner buffers only for DEMONS and their respective BCIs.
 r=0
 n=40
 %if proc=start+2*stride %start
  r=204880
  %cycle f=0,1,9
   integer(205360+4*f)=X'8000001E'+f+(((12+f)&15)<<12)
  %repeat
 %finish
 %if proc<start+2*stride %and integer(proc+120)=0 %start
  r=214720
  n=25+5*integer(proc+124)
 %finish
 r=214720 %if proc=top %and integer(proc+120)=0
 %if r#0 %start
  %cycle f=0,1,4
   integer(r+4*f)=X'80000000'+n+f+((((r>>2)+f)&15)<<12)
  %repeat
 %finish
 *BAL_15,2400(12)
 %if r#0 %start
  %cycle f=0,1,4
   integer(r+4*f)=0
  %repeat
 %finish
 %if r=204880 %start
  %cycle f=0,1,9
   integer(205360+4*f)=0
  %repeat
 %finish
 integer(204868)=0
 integer(214800)=0
 integer(214804)=0`)
 .replace(' %if integer(proc+120)=1 %start',source('message.imp')+' %if integer(proc+120)=1 %start')
 .replace(' integer(2000)=m',` %if proc<start+2*stride %start
  f=55632+4*integer(proc+124)
  %if integer(f)#0 %start
   integer(m+512)=integer(f)
   integer(f)=0
  %finish
 %finish
 integer(m+128)=integer(m+128)!16
 integer(2000)=m`)
 .replace('   integer(2028)=48 %if common(proc,n)#0',`   integer(2028)=48 %if common(proc,n)#0
   integer(2028)=48 %if 1000<=n<=1026 %or n=2320`)
 .replace('   fail(12)',`   %if n=2470 %and integer(proc+124)<=2 %then integer(2028)=48
   %if 2400<=n<=2431 %and integer(m+704)=1 %then integer(2028)=48
   fail(12)`)
 .replace('   %if n>=512',`   %if integer(proc+120)>=2 %start
    ->skipmap %if n=512 %or n=516 %or n=528 %or n=529
    n=516 %if n=2347
    n=512 %if n=2344
    n=n-1817 %if 2345<=n<=2346
   %finish
   %if n>=512`)
 .replace('   integer(2020)=f\n   integer(2028)=48','skipmap:\n   integer(2020)=f\n   integer(2028)=48')
 .replace(' integer(204800+64)=0',` integer(204800+2064)=0
 integer(204800+2048)=0
 integer(204800+2112)=0
 integer(204800+2116)=0
 integer(204800+64)=0`)
 .replace('  fail(26)',`  %if integer(proc+120)>=2 %start
   n=2347 %if n=516
   n=2344 %if n=512
   n=n+1817 %if 528<=n<=529
  %finish
  fail(26)`)
 .replace('  page(proc,n,0)',`  %if 2400<=n<=2431 %start
   fail(36) %unless integer(m+704)#0
   fail(44) %unless n-2400<integer(m+708)
   integer(proc+104)=integer(m+700)
   integer(proc+100)=integer(m+712)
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
  integer(s+112)=backing(proc,integer(slot),action)
 integer(s+64)=action`)
 .replace('   wanted=0 %if n=drop',`   wanted=0 %if n=drop
   wanted=0 %if drop=2500 %and n>=518
   wanted=0 %if drop=64 %and 65<=n<=72
   wanted=0 %if drop=2470 %and n=2471
   wanted=0 %if drop=2400 %and 2400<=n<=2431`)
 .replace('  reduce(proc,-1)\n  %if integer(proc+24)',`  reduce(proc,-1)
  %if proc=start %and integer(55200)#0 %and %c
   integer(proc+24)>=integer(c+16) %then reduce(proc,2500)
  %if integer(proc+24)`)
 .replace(' %result=n-997',` %result=34+integer(proc+124) %if n=2470 %and proc<start+2*stride
 %result=35+integer(110968) %if n=68 %and proc=top-stride
 %result=n-479 %if 517<=n<=517
 %result=n-482 %if 512<=n<=516
 %result=0 %if proc=start %and integer(55208)#0
 %result=n-997`)
 .replace('! LIVE ROUTINES',source('../domains.imp')+
   live.replace('%routine runall',source('dump.imp')+source('operator.imp')+'%routine runall')
    .replace('  proc=choose','  operator %if byteinteger(55000)#0\n  proc=choose')
    .replace('  %cycle\n   waiting=0',source('overnight-p2.imp')+source('channel.imp')+'  %cycle\n   waiting=0')
    .replace('   %exit %if waiting=0\n   *BAL_15,2310(12)',`   %if waiting=0 %start
    %exit %if integer(55460)#1 %and integer(55464)#1 %and %c
     integer(55468)#1
    *BAL_15,2370(12)
   %finish %else %start
    *BAL_15,2310(12)
   %finish`)
    .replace(' fail(15) %unless reason=72',' fail(15) %unless reason=72 %or reason=16')+
   source('boot.imp'));
scheduler=scheduler.slice(0,scheduler.indexOf('op=integer(s)'))+
`now=0
top=start+6*stride
integer(s+24)=top
limit=201
real=1536
end=2048
mode=1
cold
%endofprogram
`;
if(six)scheduler=nightSupervisor(scheduler,read,replace);

let dir=source('../director.imp');
coldDir=source('director.imp')
 .replace('! DIRECTORY',source('directory.imp'))
 .replace('! CONSOLE',dir.slice(dir.indexOf('%if op=3'),dir.indexOf('%if op=14')))
 .replace(' %if integer(b)=0 %start\n  *SVC_1\n %finish',`again:
 %cycle b=65536,512,66048
  %if integer(b+272)=who %and integer(b)#0 %then ->found
 %repeat
 *SVC_1
 ->again
found:
 integer(master+512)=b`)
 .replace('%if op=5 %start','%if op=5 %start\n b=integer(master+512)')
 .replace('! SEARCH',dir.slice(dir.indexOf('spare=0'),dir.indexOf('%if op=11')));
if(six)coldDir=coldDir.replace('n=(owner-1)*40960','n=(owner-1)*12288\n  n=n+4096 %if owner>3')
 .replace(' %if op=19 %start',read('../six/space.imp')+' %if op=19 %start')
 .replace('idx=266240 %if owner#who','->bad %if owner#who')
 .replaceAll('40960','12288').replace('40240','11568');
bci=replace(source('../bci.imp'),'%integerfn load','! LOADER',source('window.imp'));
bci=replace(bci,'login:', '%cycle\n output("COMMAND:', '')
 .replace(' ->login %if line="LOGOUT"',` %if line="LOGOUT" %start
  output("SYSTEM NAME:")
  *SVC_12
 %finish`)
 .replace(' %if cmd="EDIT"',` %if cmd="PERMIT" %start
  ->bad %unless b="R" %or b="RW" %or b="GUEST1" %or b="GUEST2"
  string(box+16)=a
  integer(box+8)=1
  integer(box+8)=3 %if b="RW"
  integer(box+8)=259 %if b="GUEST1"
  integer(box+8)=515 %if b="GUEST2"
  service(16)
  ->missing %if integer(box+4)#0
  ->next
 %finish
 %if cmd="EDIT"`)
 .replace('! LOADER',source('../loader.imp').replaceAll('copy(0,','copy(7503872,').replaceAll('integer(3400)','integer(7507272)').replaceAll('integer(3404)','integer(7507276)'));
bci=bci.replace('%routine service',source('printer.imp')+'%routine service')
 .replace(' integer(box)=op',' %if op=5 %and integer(job+4)#-1 %then printchunk %and %return\n integer(box)=op')
 .replace('  say("COMPILATION FAILED")','  integer(job+16)=8 %if integer(job+4)=1\n  say("COMPILATION FAILED")')
 .replace(' save(b,d+y,2)',` %if byteinteger(box+200)=0 %start
  display(listing,integer(7507272))
  integer(job+16)=0
  %return
 %finish
 %if third=".LP" %start
  %if integer(job+4)=1 %start
   display(listing,integer(7507272))
  %finish %else %start
   k=integer(7507272)-listing
   %if 0<k<=4096 %start
    copy(job+4096,listing,k)
    integer(job+104)=k
    string(job+116)=".LP"
    string(job+80)=a
    integer(job+68)=4
    *SVC_23
    say(string(job+512))
   %finish %else say("LISTING TOO LARGE")
  %finish
 %finish
 save(b,d+y,2)`)
 .replace(' %integer code,gl',' %string(127) record\n %integer batchpos,ch\n %integer code,gl')
 .replace(' *SVC_8\n',' *SVC_8\n'+source('batch-read.imp'))
 .replace('unresolved:', 'exhausted:\n say("SYSIN EXHAUSTED")\n %return\nunresolved:')
 .replace('say("EMAS 781A',source('sysgen.imp').replace('! ASSEMBLER',source('assembler.imp')+source('link.imp'))+source('batch.imp')+'say("EMAS 781A')
 .replace(' %if cmd="FLIST"',source('owner-commands.imp')+source('rename.imp')+source('archive-commands.imp')+` %if line="DETACH" %start
  output("SYSTEM NAME:")
  *SVC_17
  ->next
 %finish
 %if cmd="CHERISH" %or cmd="HAZARD" %or cmd="ARCHIVE" %start
  ->bad %unless 1<=length(a)<=8
  string(box+16)=a
  integer(box+8)=0
  integer(box+8)=1 %if cmd="CHERISH"
  integer(box+8)=2 %if cmd="ARCHIVE"
  service(18)
  ->missing %if integer(box+4)#0
  ->next
 %finish
 %if cmd="DESTROY" %start
  ->bad %unless 1<=length(a)<=8
  string(box+16)=a
  service(17)
  ->missing %if integer(box+4)#0
  ->next
 %finish
 %if cmd="SYSGEN" %start
  ->bad %unless string(7000200)="GUEST1"
  generate
  ->next
 %finish
 %if cmd="FLIST"`);
bci=bci.replace('%integer i,n,j','%integer i,n,j,k,ptr\n%constinteger catalogue=8019968\n%string(63) row')

bci=bci.replace('n+length(line)>4063','n+length(line)>131055')
 .replace(' ->bad %unless 1<=length(a)<=8 %and length(b)<=8',` ->bad %unless 1<=length(a)<=15 %and length(b)<=8
 ->bad %if length(a)>8 %and cmd#"LIST"`);
bci=bci.replace('%string(127) line,cmd,a,b','%string(127) line,cmd,a,b,third,fourth')
 .replace('say("EMAS 781A   RECONSTRUCTION")','say("EMAS 781A   RECONSTRUCTION") %unless integer(job+4)=1')
 .replace(' output("COMMAND:")\n input\n',source('owner-input.imp'))
 .replace(' cmd=""',' third=""\n fourth=""\n cmd=""')
 .replace("j=2 %and ->skip","j=j+1 %and ->skip")
 .replace('  b=b.tostring(n) %if j=2',`  b=b.tostring(n) %if j=2
  third=third.tostring(n) %if j=3
  fourth=fourth.tostring(n) %if j=4
  ->bad %if j>4`)
 .replace(' %if line="LOGOUT"', ' ->endjob %if line="LOGOUT" %and integer(job+4)=1\n %if line="LOGOUT"')
 .replace('bad:\n say("INVALID COMMAND")','bad:\n integer(job+16)=12 %if integer(job+4)=1\n say("INVALID COMMAND")')
 .replace('missing:\n say','missing:\n integer(job+16)=12 %if integer(job+4)=1\n say')
 .replace('next:\n%repeat\n%endofprogram','next:\n%repeat\nendjob:\n %if byteinteger(job+144)#0 %and integer(job+12)>0 %start\n  copy(data,job+12288,integer(job+12))\n  save(string(job+144),integer(job+12),1)\n %finish\n*SVC_12\n%endofprogram')
 .replace(' %if cmd="IMP" %and b#"" %start',' %if cmd="IMP" %and b#"" %start\n  ->bad %unless third="" %or third=".LP"')
// The SVC resumes at the BCI continuation, also used on ordinary return.
bci=bci.replace(/\*SVC_[78]\n/g,call=>call+` %if string(7000200)="GUEST1" %start
  %while byteinteger(8142976)#0 %cycle
   say(string(8142976))
   byteinteger(8142976)=0
   *SVC_18
  %repeat
 %finish
`);
if(six)bci=bci.replace('  generate','  ->bad')
 .replace(' %if cmd="DETACH"',read('../six/commands.imp')+' %if cmd="DETACH"')
 .replace(' %if line="LOGOUT" %start',` %if line="STOP" %or line="LOGOUT" %start
  service(24)
  integer(job+216)=integer(box+8)
  integer(job+68)=8
  *SVC_23
  %cycle k=0,1,integer(job+72)-1
   say(string(job+512+128*k))
  %repeat`);
}
if(cohort){
 mkdirSync("build/cohort",{recursive:true});
 writeFileSync('build/cohort/original.imp',scheduler);
 scheduler=(await import('../../cohort/profile.mjs')).adapt(scheduler);
 writeFileSync('build/cohort/p2.imp',scheduler);
}
const supervisor=compileArchive(new TextEncoder().encode(scheduler.toUpperCase()));
const B=4096,system=new System781A([{}, {}, {}],{program:supervisor,globalAt:cohort?31744:session?31488:integrated?30720:28672});
const mem=system.cpu.memory,v=system.view;
const gateDeck=residency?source('../gate.uc').replace(' SSP 128(8),2112',' BAL 14,2450(12)\n BCR 0,0').replace(' LSP 96(24),144(1)',' BAL 14,2850(12)\n BCR 0,0'):source('../gate.uc');
const additions=residency?[[2450,'select'],[2700,'init'],[2800,'row'],[2850,'restore']].map(([at,name])=>[at,source('../../residency/'+name+'.uc')]):[];
if(pool)additions.splice(1,0,[2560,source(cohort?'../../cohort/pool.uc':'../../figure7/pool.uc')]);

const keyDeck=source(residency?'../../residency/keys.uc':session?'../../session/keys.uc':'../keys.uc');
if(session){
 if(supervisor.sizes[0]+supervisor.sizes[3]>(cohort?27648:27392)||supervisor.sizes[1]+supervisor.sizes[4]>(cohort?1024:1280))throw Error('P2 overlaps global area '+supervisor.sizes);
 mem.fill(0,36864+2500,36864+2700);
 const keys=put(mem,36864+2500,keyDeck);
 if(pool&&keys.bytes.length>60)throw Error('Storage key code overlaps selector');
}
if(residency){
 put(mem,36864+2400,gateDeck);
 for(const [i,[at,deck]] of additions.entries()){
  const obj=put(mem,36864+at,deck);
  const limit=at===2450?2500:additions[i+1]?.[0]??3000;
  if(at+obj.bytes.length>limit)throw Error('P2 gate overlap at '+at);
 }
}
put(mem,36864+2330,' BCR 15,15');
put(mem,36864+2340,' BCR 15,15');
put(mem,36864+2380,' BCR 15,15');
put(mem,36864+2370,' BCR 15,15');
put(mem,36864+2360,' BCR 15,15');
put(mem,36864+2350,' BCR 15,15');
const boot=assemble(source('ipl.uc')).bytes;
if(boot.length>1700)throw Error('IPL stub overlaps scratch constants');
mem.set(boot.subarray(1536),1536);
// Discard IPL records in the first disposable frame, clear of the three roots.
const scratch=cohort?39*B:150000;
for(let i=0;i<17;i++){
  const at=2560+i*8;
  const dest=i===0?scratch:i===1?scratch+24:(i-1)*B;
  v.setUint32(at,(i===0?0x05000000:0xa5000000)+dest);
  v.setUint32(at+4,(i===16?0:0x40000000)+(i===0?24:i===1?3072:B));
}
v.setUint32(1764,0x10000000+2560+17*8);
v.setUint32(1768,0x48010000);
[(integrated?0xdf000000:0x9f000000)+60000,0,0,0,1216,0,0,session?0x02000100:0x02000000,4096,0,4096,32768,36864,cohort?31744:session?31488:integrated?30720:28672,4096,416]
 .forEach((n,i)=>v.setUint32(1700+i*4,n));
v.setUint32(0,1536);
v.setUint32(8,0xa5000400);
v.setUint32(12,3072);
const rdu=new Uint8Array(52*B);
rdu.set(mem.subarray(0,65536));
const exportsDeck=source('exports.uc');
rdu.set(assemble(exportsDeck).bytes,37*B);
const mag=source('../../../docs/magipls.txt');
rdu.set(assemble(mag).bytes,38*B);
const d=new Uint8Array(64*B);
if(native){
  // The native trial has a two-page Director above its GLA.
  const obj=compile918(coldDir);
  if(obj.sizes[0]+obj.sizes[3]>2*B)throw Error('Director overflow');
  placeIMP(d,obj,47*B,147456,151552,200704,2*B);
  rdu.set(d.subarray(47*B,48*B),50*B);
  d.fill(0,47*B,48*B);
}else placeIMP(d,compile918(coldDir),196608,147456,151552,200704);
rdu.set(d.subarray(36*B,37*B),35*B);
d.fill(0,36*B,37*B);
let demons=day?combined.unit:source('demons.imp').replace('! SPOOL',source('spool.imp').replace('! OWNERS',source('punch.imp')+source('owner-spool.imp')));
if(six&&!day)demons=nightDemons(demons,read,replace);
const unitRecord=six?compileArchive(new TextEncoder().encode(upper(demons))):compile918(demons);
console.log('DEMONS',unitRecord.sizes);
placeIMP(d,unitRecord,39*B,47*B,151552,51*B,(day?6:3)*B);
rdu.set(d.subarray(39*B,(day?45:42)*B),(day?25:28)*B);
rdu.set(d.subarray(47*B,48*B),36*B);
rdu.set(d.subarray(48*B,native?50*B:52*B),48*B);
if(native)rdu.set(d.subarray(51*B,52*B),51*B);
const rescue=new Uint8Array(28672);
const rescueSource=source('restore.imp');
placeIMP(rescue,compile918(rescueSource),12368,16384,24576,20480,4016);
rdu.set(rescue.subarray(12368,16384),39*B);
rdu.set(rescue.subarray(16384,20480),40*B);
const execSource=day?combined.tapes:source('executive.imp')
 .replace('! ALLOCATION',source('directory.imp'))
 .replace('! READERS',source('volumes.imp'));
const execMem=new Uint8Array(52*B);
placeIMP(execMem,compile918(execSource),43*B,47*B,37*B,49*B,4*B);
rdu.set(execMem.subarray(43*B,47*B),43*B);
rdu.set(execMem.subarray(47*B,48*B),47*B);
const template=install(1);
const initial=template.pages.get(32);
for(let i=0;i<5;i++){
  const page=initial.slice(),w=new DataView(page.buffer);
  w.setUint32(132,0x02000600);
  w.setUint32(136,i>=3?43*B:i===2?39*B:native?47*B:48*B);
  w.setUint32(512,65536+(i%2)*512);
  page[522]=49+i;
  [w.getUint32(136),151552,(i===2?51:49)*B,i>=2?47*B:147456].forEach((x,k)=>w.setUint32(184+k*4,x));
  rdu.set(page,(i>=3?38+i:32+i)*B);
}
const batch=initial.slice(),bw=new DataView(batch.buffer);
bw.setUint32(136,16);
bw.setUint32(512,0);
batch.fill(0,516,524);
batch.set([5,...new TextEncoder().encode('BATCH')],516);
[16,69632,20480,65536].forEach((x,k)=>bw.setUint32(184+k*4,x));
if(six)bw.setUint32(524,6);
if(day)bw.setUint32(528,11);
rdu.set(batch,31*B);
const user=template.memory;
if(integerInput){
 const deck=assemble(source('../../residency/integer.uc')).bytes;
 if(deck.length>3000||user.subarray(7413760+2500,7413760+deck.length).some(Boolean))
  throw Error('Read entry overlaps application PERM');
 user.set(deck.subarray(2500),7413760+2500);
 const test='     ->unresolved %unless string(p+12)="I#PERM"';
 if(!bci.includes(test))throw Error('Missing PERM link');
 bci=bci.replace(test,`     %if string(p+12)="S#READ" %start
      t=perm+2500
     %finish %else %start
${test}
     %finish`);
}
user.fill(0,0,6*B);
const interp=compileArchive(new TextEncoder().encode(upper(bci)));
console.log('BCI',interp.sizes);
if(interp.sizes[0]+interp.sizes[3]>20464)throw Error('BASEFILE overflow');
placeIMP(user,interp,16,65536,69632,20480,20464);
new DataView(user.buffer).setUint32(0,24576);
new DataView(user.buffer).setUint32(4,16);
const sparse=[];
// The original stream starts at user address 3000024, partway into a page.
const archived=readFileSync(new URL('../../../docs/imp918s.txt',import.meta.url));
const stream=new Uint8Array(97*B);
const header=new DataView(stream.buffer,3000000%B);
header.setUint32(0,24+archived.length);
header.setUint32(4,24);
stream.set(archived,3000000%B+24);
for(let i=0;i<97;i++)sparse.push([92000+i,stream.subarray(i*B,(i+1)*B)]);
const original=file=>readFileSync(new URL('../../../docs/'+file,import.meta.url));
const gates=[' ORG HIGH+8192','GATES EQU *',' ORG GATES+2300',' BCR 15,15',
 ...[2310,2320,2330,2340,2350,2360,2370,2380].flatMap(n=>[' ORG GATES+'+n,' BCR 15,15']),
 ' ORG GATES+2400',gateDeck.trimEnd(),
 ...additions.filter(([at])=>at<2500).flatMap(([at,deck])=>[' ORG GATES+'+at,deck.trimEnd()]),
 ' ORG GATES+2500',keyDeck.trimEnd(),
 ...additions.filter(([at])=>at>2500).flatMap(([at,deck])=>[' ORG GATES+'+at,deck.trimEnd()]),' ORG GATES+3000',exportsDeck.trimEnd(),' END'].join('\n');
const port=original('permrts.txt').toString('ascii').replaceAll("F'8208'","F'12304'")
 .replace(/ END\s*$/,gates+'\n');
const ipl=source('ipl.uc').split(' USING ROOT,0')[1].trimEnd()
 .replace('7,FAULT','7,FAULT-PAGE').replace('7,FAULT\n','7,FAULT-PAGE\n')
 .replace('4,KEY','4,KEY-PAGE').replace('SDV 272,0','SDV 272');
if(integrated&&supervisor.sizes[1]+supervisor.sizes[4]>2048)throw Error('P2 GLA overflow');
const bootstrap=source('bootpage.uc').replace('150000',String(scratch)).replace('150024',String(scratch+24)).replace('02000000',session?'02000100':'02000000').replace("DC F'28672'",cohort?"DC F'31744'":session?"DC F'31488'":integrated?"DC F'30720'":"DC F'28672'").replace('* IPL',ipl).replace('9F00EA60',integrated?'DF00EA60':'9F00EA60');
for(const [i,data] of [original('asss.txt'),original('minperms.txt'),Buffer.from(port),Buffer.from(bootstrap)].entries()){
  const deck=new Uint8Array(16*B);
  new DataView(deck.buffer).setUint32(0,data.length);
  deck.set(data,4);
  for(let j=0;j*B<data.length+4;j++)sparse.push([91200+i*16+j,deck.subarray(j*B,(j+1)*B)]);
}
const tapeSource=new Uint8Array(3*B);
new DataView(tapeSource.buffer).setUint32(0,mag.length);
tapeSource.set(Buffer.from(mag,'ascii'),4);
for(let i=0;i<3;i++)sparse.push([91252+i,tapeSource.subarray(i*B,(i+1)*B)]);
const restoreDeck=new Uint8Array(B);
const restoreText=Buffer.from(upper(rescueSource),'ascii');
new DataView(restoreDeck.buffer).setUint32(0,restoreText.length);
restoreDeck.set(restoreText,4);
sparse.push([91256,restoreDeck]);
const execDeck=new Uint8Array(6*B);
const execText=Buffer.from(upper(execSource),'ascii');
new DataView(execDeck.buffer).setUint32(0,execText.length);
execDeck.set(execText,4);
for(let i=0;i*B<execText.length+4;i++)sparse.push([91257+i,execDeck.subarray(i*B,(i+1)*B)]);
const kit=new Uint8Array(200*B);
for(const i of [0,9,10,31,32,33,34,37,38,41,42,49,51])kit.set(rdu.subarray(i*B,(i+1)*B),i*B);
kit.set(user.subarray(20480,24576),55*B);
const sources=[scheduler,coldDir,demons,bci];
for(const [i,text] of sources.entries()){
  const off=(64+i*32)*B;
  const bytes=new TextEncoder().encode(i===0?scheduler.toUpperCase():upper(text));
  if(bytes.length>=32*B-4)throw Error('Source extent');
  new DataView(kit.buffer).setUint32(off,bytes.length);
  kit.set(bytes,off+4);
}
for(let i=0;i<200;i++){
  const page=kit.subarray(i*B,(i+1)*B);
  if(page.some(Boolean))sparse.push([91000+i,page]);
}
for(let i=0;i<2048;i++){
  const p=user.subarray(i*B,(i+1)*B);
  if(p.some(Boolean)&&!(i>=1760&&i<=1764))sparse.push([82640+i,p]);
}
// Offline formatting of two owner indexes and two quadrant name tables.
for(let i=0;i<(six?6:2);i++){
  const q=six?firstPage(i):40960*i,index=new Uint8Array(B),names=new Uint8Array(B);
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
if(day&&process.argv.includes('--browser'))writeFileSync(new URL('../../../docs/781a/day.bin',import.meta.url),out);
if(day)mkdirSync(new URL('../../../build/781a/',import.meta.url),{recursive:true});
const path=new URL(stations?'../../../build/781a/lines.bin':cohort?'../../../build/781a/cohort.bin':pool?'../../../build/781a/pool.bin':figure7?'../../../build/781a/figure7.bin':integerInput?'../../../build/781a/integer-input.bin':residency?'../../../build/781a/residency.bin':session?'../../../build/781a/session.bin':integrated?'../../../build/781a/installation.bin':rotating?'../../../build/781a/rotating.bin':native?'../../../build/781a/native.bin':chain?'../../../build/781a/chain.bin':cache?'../../../build/781a/site.bin':bounded?'../../../build/781a/bounded.bin':day?'../../../build/781a/day.bin':six?'../../../docs/781a/six.bin':'../../../docs/781a/system.bin',import.meta.url);
if(process.argv.includes('--check')){
  if(!readFileSync(path).equals(out))throw Error('Stale system.bin. Run npm run build:781a');
}else writeFileSync(path,out);
console.log('Supervisor',supervisor.sizes,'System media',out.length);
const {recoveryBoot}=await import('../recovery.mjs');
const bootTape=recoveryBoot();
const tapePath=new URL('../../../docs/781a/recovery.tap',import.meta.url);
if(process.argv.includes('--check')){
  if(!readFileSync(tapePath).equals(bootTape))throw Error('Stale recovery tape');
}else if(!day)writeFileSync(tapePath,bootTape);
