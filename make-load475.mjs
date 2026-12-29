import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {readFileSync, writeFileSync} from 'node:fs';
import {compile918,compileArchive,sourceBytes} from './docs/imp-self.js';
import {assemble} from './docs/usercode.js';
import {residentImage,loader,loaderSource} from './docs/linkage.js';
import {origin} from './docs/imp-object.js';
import {baseGLA,commandRegisters} from './docs/shared-program.js';
import {windowAt} from './docs/terminal-layout.js';
import {bciSource} from './docs/bci.js';
import {fileCommands} from './docs/file-commands.js';
import {prepareSource} from './docs/compiler-port.js';
import {packSource,unpackSource,packing,unpacking} from './docs/program-file.js';
import {buildSource} from './docs/build-program.js';

// The normal BCI, SYSGEN and the 729 system keep their original command sets.
// Add two commands only to this private BCI, after USERLIB lookup.
const read = path=>readFileSync('src/'+path,'ascii');
const command=bciSource.replace('%externalroutinespec run','%externalroutinespec r475(%integer mode,%string(8) id)\n%externalroutinespec run')
.replace('k=lookup(baselib)',`k=22 %and ->found %if word="R"
k=23 %and ->found %if word="RR"
k=lookup(baselib)`)
.replace('string(parm)=a\n%if k=9',`%if k=22 %or k=23 %then %start
 spaces
 ->syntax %if p#last
 integer(result)=19
 c='F'
 c='E' %if k=23
 r475(c,a) %if byteinteger(1024)=2
 ->done
%finish
string(parm)=a
%if k=9`);
// The missing-entry gate takes the name pointer from the fourth word
// of the call slot and returns to R475 through its saved stack frame.
const port=assemble(read('load475-port.uc')+read('load475.uc').replace('MISSING IDL 0,0',`MISSING BALR 5,0
 DROP 14
FAILURE EQU *
 USING FAILURE,5
 L 1,FRAME
 MVC 12(4,1),12(12)
 L 1,0(1)
 LM 4,15,16(1)
 BCR 15,15
FRAME DC F'2457616'`));
// The bootstrap installs only the #BCI prefix. Carry the P1 gate as
// IMP constants in that image, in short statements for IMP 9/18.
assert.ok(port.bytes.length <= 2048);
const words=Buffer.alloc((port.bytes.length+3)&~3);
words.set(port.bytes);
const constants=Array.from(port.symbols).filter(([n])=>['FIRST','MISSING','BINDER','IOCP','TEXT'].includes(n))
.map(([n,at])=>'%CONSTINTEGER '+(n==='MISSING'?'MISS':n)+'='+(2048+at)).join('\n');
let arrays='',copies='';
for(let start=0; start<words.length; start+=64){
 const chunk=words.subarray(start,start+64);
 const array=Array.from({length:chunk.length/4},(_,i)=>"X'"+chunk.toString('hex',4*i,4*i+4).toUpperCase()+"'").join(',%C\n');
 arrays+='%CONSTINTEGERARRAY GATE'+start+'(0:'+ (chunk.length/4-1)+')=%C\n'+array+'\n';
 copies+=` %CYCLE I=0,4,${chunk.length-4}
 INTEGER(PERM+${2048+start}+I)=GATE${start}(I>>2)
 %REPEAT
`;
}
// Pin the two archival files before extracting routines by line number.
function lines(name, first, last, digest) {
  const bytes = readFileSync('archive/ecsc98-1980/' + name + '.imp');
  assert.equal(createHash('sha256').update(bytes).digest('hex'),digest);
  return bytes.toString('latin1').split('\n').slice(first-1,last).join('\n');
}
const callers = [
  lines('io',812,838,'eb3ff685ab162d8d8c1a54ec3c0bc35f6d55741f5e5ef857277ce4b42def1de4'),
  lines('servb',578,597,'de4a410df5f4463be4153967e5138fa389135b4927be6cff292fcd5a5662c2c8'),
].join('\n');

// Replace the offline fixture's memory map and search only in the build.
// Route failed first calls through the missing-entry gate so the BCI
// can regain control. Report the first unresolved static reference.

const src=read('load475.imp').replace(/! Private experiment[\s\S]*?(?=%INTEGERFN TAKE)/,`%CONSTINTEGER ROOT=2457600,COM=2457728,FLOOR=2490368,CEILING=2621440
%OWNINTEGER TOP=2490368,LEVEL=0,FILES=0
`).replace(/%INTEGERFN SEARCH[\s\S]*?(?=%SYSTEMROUTINE UNLOAD)/,read('load475-catalogue.imp'))
.replace('*PUT_0','INTEGER(DEST+8)=INTEGER(ROOT+8)')
.replace(' U=INTEGER(COM+28)',` U=INTEGER(COM+28)
 %IF U#0 %AND INTEGER(ROOT+24)=16385 %START
  STRING(16384)="Unsatisfied reference ".STRING(U+20).TOSTRING(10)
  INTEGER(ROOT+24)=16385+BYTEINTEGER(16384)
 %FINISH`)
.replace('%ENDOFFILE',constants+'\n'+arrays+read('load475-command.imp').replace('! INSTALL PORT',copies).replace('! ARCHIVE CALLERS',callers));
assert.ok(src.includes('REQUEST(169)') && src.includes('REQUEST(170)'));
assert.ok(src.includes(callers) && !src.includes('*PUT_0'));
const basic=[fileCommands,prepareSource,packSource,unpackSource,buildSource].map(s=>compile918(s));
const main=compile918(command);
// A counted argument in the command scratch area, above the stream descriptors.
const rrArgument=2457600+1728;
const trialSource=command
 .replace('k=22 %or k=23 %then %start',`k=22 %or k=23 %then %start
 byteinteger(${rrArgument})=0
 %if k#23 %and byteinteger(p)=40 %start
  ->syntax %if last-p>63 %or byteinteger(last-1)#41
  %while p<last %cycle
   c=byteinteger(p)
   c=c-32 %if 97<=c<=122
   string(${rrArgument})=string(${rrArgument}).tostring(c)
   p=p+1
  %repeat
 %finish
 %if k=23 %and byteinteger(p)=44 %start
  p=p+1
  ->syntax %if last-p>63
  %while p<last %cycle
   c=byteinteger(p)
   c=c-32 %if 97<=c<=122
   string(${rrArgument})=string(${rrArgument}).tostring(c)
   p=p+1
  %repeat
 %finish`)
 .replace('48<=c<=57','48<=c<=57 %or (c=35 %and k=5)')
 .replace('k=lookup(baselib)', 'k=27 %and ->found %if word="OPTION"\nk=25 %and ->found %if word="PARM"\nk=26 %and ->found %if word="REMOVEFILE"\nk=lookup(baselib)')
 .replace('%if k=21 %then %start',read('shared-option.imp')+read('shared-parm.imp')+'%if k=21 %then %start')

 .replace('k=22 %and ->found %if word="R"', 'k=24 %and ->found %if word="RUN"\nk=22 %and ->found %if word="R"')
 .replace('k=22 %or k=23','22<=k<=24')
 .replace(' integer(1520)=1',` integer(15504)=2 %unless 2<=integer(15504)<=8
 integer(15508)=integer(15504)
 %cycle k=0,1,2
  %cycle c=parm,4,parm+16
   integer(c)=0
  %repeat
  string(parm)="SS#GLA"
  string(parm)="SS#STK" %if k=1
  string(parm)="SS#LIB" %if k=2
  integer(parm+12)=16
  integer(parm+12)=integer(15508)<<4 %if k=1
  integer(parm+12)=1 %if k=2
  byteinteger(dsn)=162
  *BAL_15,256
  ->done %if integer(parm)#0
  string(parm)="SS#GLA"
  string(parm)="SS#STK" %if k=1
  string(parm)="SS#LIB" %if k=2
  integer(parm+16)=((132+12*k)<<16)+3
  integer(parm+16)=(130<<16)+2 %if k=2
  byteinteger(dsn)=169
  *BAL_15,256
  ->done %if integer(parm)#0
 %repeat
 integer(${commandRegisters})=204
 integer(${commandRegisters+4})=132<<16
 integer(${commandRegisters+116})=${commandRegisters}
 integer(${commandRegisters+200})=${commandRegisters+256}
 integer(130<<16)=4096
 integer((130<<16)+4)=X'4C483735'
 integer(${origin+loader.symbols.get('INIT')+4})=144<<16
 integer(1750940)=(144+integer(15508))<<16
 integer(1520)=1`).replace(/^ *!.*$/gm,"");
const trialMain=compile918(trialSource);
// For a mounted public file, use UNPACK's four address/length pairs
// directly. Code and shared tables stay in their original file pages.
// No private LPUT staging area or copy of the code is built.
const streamEntries={
  OPENINPU:'OPN475','S#READ':'NUM475',DEFINE:'DEF475',CLOSESTR:'CLS475',SETMARGI:'MARG475',
  'S#IOCP':'IOC475','S#SIGNAL':'SIG475',
  'S#SUSPEN':'SUSP475','S#QUIT':'QUIT475',
};
function connected(source, extra={}) {
  const shared = source.replace("64<=INTEGER(W)<=131072","64<=INTEGER(W)<=196608")
    .replace(' I=ENTER(3,"S#IOCP",PERM,PERM+4096,PERM+IOCP)',
      Object.entries({...streamEntries,...extra}).map(([id,label])=>' I=ENTER(3,"'+id+'",STREAMBASE,GP,ENTRY'+label+')').join('\n')+'\n INIT475')
    .replace('R(ID) %ELSE',`R(ID.STRING(${rrArgument})) %ELSE`)
    .replace('RR(ID,"",F)',`RR(ID,STRING(${rrArgument}),F)`)
    .replace(' INTEGER(ROOT+20)=TOP',' %IF INTEGER(SD+520)#0 %START\n  STRING(16384)="Stream error"\n  INTEGER(1324)=16385\n  INTEGER(1328)=BYTEINTEGER(16384)\n %FINISH\n INTEGER(ROOT+20)=TOP')
    .replace('%ROUTINE SELECT INPUT(%INTEGER I)', '%ROUTINE SELECT INPUT(%INTEGER I)\n %INTEGER V\n INTEGER(COM+88)=I\n V=IOC475(8,I) %IF INTEGER(SD+544)#0')
    .replace('%ROUTINE SELECT OUTPUT(%INTEGER I)', '%ROUTINE SELECT OUTPUT(%INTEGER I)\n %INTEGER V\n INTEGER(COM+92)=I\n V=IOC475(9,I) %IF INTEGER(SD+544)#0')
    .replace('  INTEGER(ROOT+24)=16385+BYTEINTEGER(16384)',
      '  INTEGER(ROOT+24)=16385+BYTEINTEGER(16384)\n  INTEGER(3400)=INTEGER(ROOT+24)')
    .replace('COM=2457728','COM='+commandRegisters)
    .replace(' FILES=0\n LEVEL=0',` FILES=0
 LEVEL=0
 %CYCLE I=3,1,8
  INTEGER(COM+4*I)=0
 %REPEAT`)
    .replace(' I=ENTER(3,"S#IOCP"',` %CYCLE I=1320,4,1336
  INTEGER(PERM+I)=INTEGER(86016+I)
 %REPEAT
 I=ENTER(3,"S#COMREG",PERM,COM-3072,PERM+1320)
 I=ENTER(3,"S#IOCP"`)
    .replaceAll('2490368','8650752').replace('CEILING=2621440','CEILING=9437184')
    .replace('%INTEGERFN TAKE', '%OWNINTEGER LIMIT=8716288\n%INTEGERFN TAKE')
    .replace(' TOP=X+((N+7)&(-8))',` %WHILE X+N>LIMIT %CYCLE
  INTEGER(1048)=0
  INTEGER(1052)=0
  STRING(1048)="SS#GLA"
  INTEGER(1060)=16
  BYTEINTEGER(1037)=165
  *BAL_15,256
  %RESULT=0 %IF INTEGER(1048)#0
  LIMIT=LIMIT+65536
 %REPEAT
 TOP=X+((N+7)&(-8))\n INTEGER(COM+4)=TOP`)
    .replace(/! The index links[\s\S]*?(?=%SYSTEMROUTINE UNLOAD)/, read('shared-index.imp')+read('load475-shared.imp'))
    .replace(' TOP=FLOOR',' MODE=\'F\' %IF MODE=\'L\'\n NEXTIMAGE=180<<16\n TOP=FLOOR')
    .replace(' INTEGER(PERM+BINDER)',` INTEGER(PERM+2064)=COM+144
 INTEGER(PERM+940)=INTEGER(1750940)
 ! Redirect the local P13 AFAIL stop to an error return through P6.
 INTEGER(PERM+3548)=X'47F0CDD4'
 I=PERM
 *L_1,I
 *MVC_642(4,1),3548(1)
 INTEGER(PERM+3540)=X'9201CDE0'
 INTEGER(PERM+3544)=X'47F0C018'
 INTEGER(PERM+3552)=0
 INTEGER(PERM+${2048+port.symbols.get('CONTROL')})=3400
 INTEGER(PERM+16)=X'47F0CDA0'
 INTEGER(PERM+56)=X'47F0CDAC'
 INTEGER(PERM+3488)=X'904D0CC8'
 INTEGER(PERM+3492)=X'98BCCDC0'
 INTEGER(PERM+3496)=X'47F0C010'
 INTEGER(PERM+3500)=X'904D0CC8'
 INTEGER(PERM+3504)=X'98BCCDC0'
 INTEGER(PERM+3508)=X'47F0C038'
 INTEGER(PERM+3520)=81920+1824
 INTEGER(PERM+3524)=81920+16
 INTEGER(PERM+BINDER)`)
    .replace('\n INTEGER(ROOT+24)=16385',`\n INTEGER(ROOT+24)=16385
 %CYCLE I=0,4,60
  INTEGER(PERM+3600+I)=INTEGER(3100+I)
  INTEGER(3100+I)=INTEGER(81920+3100+I)
 %REPEAT
 INTEGER(PERM+3664)=INTEGER(3400)
 INTEGER(PERM+3668)=INTEGER(3404)
 INTEGER(3400)=16385
 INTEGER(3404)=20480`)
    .replace(' *MVC_1200(120,12),312(1)',` *MVC_1200(120,12),312(1)
 ! R and RR enter their own PERM. P28/P29 must be present there too.
 I=PERM
 *L_2,I
 *MVC_112(8,2),48(1)
 *MVC_944(256,2),56(1)
 *MVC_1200(120,2),312(1)`)
    .replace(' INTEGER(GP+96)=PREV',` INTEGER(GP+96)=PREV
 FIN475(INTEGER(PERM+3584))
 %CYCLE I=0,4,60
  INTEGER(3100+I)=INTEGER(PERM+3600+I)
 %REPEAT
 INTEGER(ROOT+24)=INTEGER(3400) %IF INTEGER(3400)>INTEGER(ROOT+24)
 INTEGER(3400)=INTEGER(PERM+3664)
 INTEGER(3404)=INTEGER(PERM+3668)
`)
    .replace(' *STM_4,14,16(11)\n %IF MODE=',` ! Register one command return through Director 218.
 INTEGER(ROOT+396)=INTEGER(COM+144)
 INTEGER(COM+144)=SAVE
 INTEGER(PERM+3560)=X'5020CE00'
 INTEGER(PERM+3564)=X'984FB010'
 BYTEINTEGER(PERM+3568)=7
 BYTEINTEGER(PERM+3569)=255
 INTEGER(PERM+3584)=0
 INTEGER(ROOT+400+28)=SAVE
 INTEGER(ROOT+400+32)=PERM
 INTEGER(ROOT+400+44)=PERM+3560
 INTEGER(1048)=0
 INTEGER(1052)=ROOT+400
 INTEGER(1060)=COM+512
 BYTEINTEGER(1037)=218
 *BAL_15,256
 *STM_4,14,16(11)
 %IF MODE=`)
    .replace(' *L_1,V\n *MVC_112(8,12),508(1)',` %IF INTEGER(PERM+3584)=0 %START
  INTEGER(1048)=1
  INTEGER(1052)=1
  BYTEINTEGER(1037)=218
  *BAL_15,256
 %FINISH
 *L_1,V
 *MVC_112(8,12),508(1)`)
    .replace(' INTEGER(ROOT+20)=TOP',` %IF BYTEINTEGER(PERM+3552)#0 %START
  STRING(16384)="Array allocation failed"
  INTEGER(1324)=16385
  INTEGER(1328)=BYTEINTEGER(16384)
 %FINISH
 F=INTEGER(PERM+3584)
 %IF F#0 %START
  STRING(16384)="Program fault"
  STRING(16384)="Stream error" %IF 140<=F<=152
  STRING(16384)="Integer divide fault" %IF F=104
  STRING(16384)="Invalid address" %IF F=92
  STRING(16384)="Operator interrupt" %IF F=128
  STRING(16384)="Integer overflow" %IF F=120
  INTEGER(1324)=16385
  INTEGER(1328)=BYTEINTEGER(16384)
 %FINISH
 INTEGER(COM+144)=INTEGER(ROOT+396)
 INTEGER(ROOT+20)=TOP`)
    .replace('   TOP=Q', '   RELEASE(Q)\n   TOP=Q\n   INTEGER(COM+4)=TOP')
    .replace(/ P=RECORDS\(H\)[\s\S]*? PC=Y\+24/, ` Y=INTEGER(H+4)
 P=Y+40
 PC=INTEGER(Y)
 C=INTEGER(Y+4)
 D=INTEGER(Y+12)
 N=INTEGER(Y+28)`)
    .replace('AREA(18)=PC+C+D', 'AREA(18)=INTEGER(Y+16)')
    .replace('INTEGER(PC+C+I)', 'INTEGER(INTEGER(Y+8)+I)')
    .replace('INTEGER(P-N+I)', 'INTEGER(INTEGER(Y+24)+I)')
    .replace('INTEGER(A)=INTEGER(H+4)+24','INTEGER(A)=INTEGER(INTEGER(H+4))')
    .replace('%ROUTINE STREAMS(%STRING(255) S)\n%END',read('streams475.imp')
      +read('acp475.imp')+'%ROUTINE STREAMS(%STRING(255) S)\n MAP475(S)\n%END')
    .replace(' NEXTCELL=ROOT+512\n NEXTCODE=2621440','');
  assert.ok(shared.includes('RELEASE(Q)') && shared.includes('PC=INTEGER(Y)'));
  assert.doesNotMatch(shared,/NEXTCODE|NEXTCELL|RECORDS\(H\)|PC\+C/);
  return shared;
}
// The shared profile uses the same hashed format for private and public indexes.
const trialCommands=fileCommands.split('! Local library index')[0]+read('shared-library.imp');
function gate918(){
 const gate=assemble(read('call918.uc'));
 assert.ok(gate.bytes.length<=2704);
 const words=Buffer.from(gate.bytes);
 let code='';
 for(let p=2560;p<words.length;p+=4)
   code+=' integer(perm+'+p+")=X'"+words.toString('hex',p,p+4).toUpperCase()+"'\n";
 for(const [slot,label] of [[16,'WRITE'],[24,'DONE'],[56,'PC'],[120,'TEXT']])
   code+=' integer(perm+'+slot+")=X'47F0C000'+"+gate.symbols.get(label)+'\n';
 return read('call918.imp').replace(' ! ENTRY VECTORS',code);
}
function trialModules(layout) {
 // A three-segment connection overwrites the report just before the
 // workspace. Preserve the counts across SAVE as LPUT already does.
 const commands=trialCommands.replaceAll('131072','196608')
  .replace('File exceeds two segments','File exceeds three segments')
  .replace(/ %if integer\(1028\)=14 %then %start\n  stage=[\s\S]*? %finish %else %start/, ' %if integer(1028)=8 %start')
  .replace(/ %if integer\(1028\)=14 %then %start\n  ! Preserve[\s\S]*? ! LPUT captures/,' ! LPUT captures')
  .replace(' %externalroutinespec prepimp',' %externalroutinespec index475(%integer op,%string(8) key)\n %externalroutinespec putindex\n %externalroutinespec prepimp')
  .replace(' string(first)=string(second)\n save\n%end',' string(first)=string(second)\n p=integer(1364)\n count=integer(p-12)\n body=integer(p-8)\n save\n integer(p-16)=0\n integer(p-12)=count\n integer(p-8)=body\n index475(1,string(second)) %if integer(status)=0 %and integer(15488)=0\n putindex %if integer(status)=0\n%end')
  .replace(/ old=string\(first\)\n string\(first\)="#IMP918"[\s\S]*?\*BAL_15,768\n/,read('shared-compiler.imp'));
 const prepare=prepareSource.replace('b=2000000','b=(44<<16)+16')
   .replaceAll('1750000','1835008').replaceAll('24576','8650752')
   .replace('g+3264>34<<16','g#132<<16').replace('g+5824>34<<16','g#132<<16')
   .replace('integer(g+3072+184)=3000000','integer(g+3072+184)=39<<16')
   .replace('integer(a+4)=8650752','integer(a+4)=8650752\n   integer(a+4)='+baseGLA+' %if x=1320')
   .replaceAll('g+3072+',commandRegisters+'+').replaceAll('g+3180',String(commandRegisters+108))
   .replace('integer(1484)=g+3264','integer(1484)=27840')
   .replace('integer(g+3264)=byteinteger(1664)','integer(27840)=byteinteger(1664)')
   .replace('integer(a+4)=950000','integer(a+4)=integer(1750940)');
 assert.ok(commands.includes('MANAGR.#IMP918') && prepare.includes('b=(44<<16)+16'));
 const service=commands.replace('%externalroutine imp',gate918()+'\n%externalroutine imp');
 const inputs=[layout ? layout.files(service) : service,layout ? layout.files(prepare) : prepare,
   packing(true).replace('131072','196608'),(layout ? layout.reader(unpacking(true)) : unpacking(true)).replace('131072','196608'),
   '%externalroutine build\ninteger(1320)=1\n%end\n%endoffile'];
 return layout ? inputs : inputs.map(input=>compile918(input));
}
function make(addr,source,modules,entry) {
 const start=230*65536;
 const bootstrap=loader;
 const prefix=[entry,...modules].reduce((n,m)=>n+m.sections[0].length+m.sections[3].length,0);
 const moduleBase=start+prefix;
 // These services live in the loader module. Give each a distinct
 // provisional fullword so IMP's literal sharing is stable across passes.
 function compile(previous) {
   const entries=new Map(previous?.links.filter(l=>l.kind===11).map(l=>[l.name,l.offset]));
   let placeholder=65536;
   const input=source.replace('BINDPC',String(addr))
     .replaceAll('STREAMBASE',String(moduleBase))
     .replace(/ENTRY([A-Z]+475)/g,(_,label)=>{
       if(!previous) return String(moduleBase+(placeholder+=4));
       label=label.replace(/^SYS([A-Z]+)475$/, 'S#$1');
       assert.ok(entries.has(label),label);
       return String(moduleBase+entries.get(label));
     });
   return compileArchive(Buffer.from(input),0x810040);
 }
 let o=compile();
 if(modules!==basic) {
   const relocated=compile(o);
   assert.deepEqual(relocated.links.filter(l=>l.kind===11),o.links.filter(l=>l.kind===11));
   o=relocated;
 }
 // The local BCI bootstrap reserves '#' for resident names. Apply the
 // same private spelling to both ends of the archived system imports.
 for(const l of o.links) {
   if(['S#LOAD','S#UNLOAD','S#BIND'].includes(l.name)) l.name=l.name.slice(2);
 }
 const text=modules===basic ? undefined : {at:start,globals:baseGLA+8192,bytes:Buffer.alloc(
   [entry,...modules,o].reduce((n,m)=>n+m.sections[0].length+m.sections[3].length,0))};
 const image=residentImage({...entry,libraries:[...modules,o]},origin,windowAt,text,bootstrap);
 assert.ok(image);
 const code=Buffer.from(image).readUInt32BE(bootstrap.symbols.get('INIT'));
 const bind=code+prefix+o.links.find(l=>l.name==='BIND').offset;
 const end=text ? origin+image.length : code;
 const bytes=Buffer.from(image.subarray(0,end-origin));
 return {bind,bytes,text};
}
export function loaderBCI(shared=false, experiment){
 if(experiment) assert.ok(shared);
 let source=shared ? connected(src,experiment?.entries) : src;
 if(experiment) source=experiment.adapt(source);
 // Bind the gate to the actual guest entry, then check placement is stable.
 const modules=shared ? [...trialModules(experiment?.layout), ...(experiment?.modules ?? [])] : basic;
 const entry=experiment?.entry ? experiment.entry(trialSource) : shared ? trialMain : main;
 if(experiment?.layout) {
   // The late guest resolves service vectors from its own entry list.
   // Supply independently compiled modules and the unplaced P1 prelude.
   assert.doesNotMatch(source,/BINDPC|STREAMBASE|ENTRY[A-Z]+475/);
   const bootstrap=assemble(experiment.layout.bootstrap(loaderSource));
   for(const label of ['MAIN','INIT']) assert.equal(bootstrap.symbols.get(label),loader.symbols.get(label));
   const sources=[entry,...modules].map(text=>Buffer.from(sourceBytes(text)).toString('ascii'));
   sources.push('%CONTROL 0\n'+source.replace(/%SYSTEMROUTINE(SPEC)? (LOAD|UNLOAD|BIND)\b/g,'%EXTERNALROUTINE$1 $2'));
   return {bootstrap,sources};
 }
 const first=make(origin,source,modules,entry);
 const {bind,bytes,text}=make(first.bind,source,modules,entry);
 assert.equal(bind,first.bind);
 const file=Buffer.alloc(16+bytes.length+(text?.bytes.length??0));
 if(text) {
   // Local distribution envelope. Only the prefix enters the login volume.
   file[5]=1;
   file.writeUInt16BE(bytes.length,6);
   file.set(text.bytes,16+bytes.length);
 }
 file.write('\x04#BCI');
 file.writeUInt32BE(1,8);
 file.writeUInt32BE(file.length-16,12);
 file.set(bytes,16);
 assert.ok(bytes.length<=46080 && (!text || text.bytes.length<=65536),'BCI '+file.length);
 return file.toString('base64');
}

if (process.argv[2] === '--volume') {
  writeFileSync("docs/shared475.json",JSON.stringify({bci:loaderBCI(true)})+"\n");
  const snapshot = [
    ['GREET', 'S%EXTERNALROUTINE SAY\nPRINTSTRING("HELLO")\n%END\n%ENDOFFILE\n'],
    ['TEST', "S%BEGIN\n%DYNAMICROUTINESPEC SAY\n%PRINTTEXT 'BEFORE '\nSAY\nSAY\n%ENDOFPROGRAM\n"],
    ['#BCI', 'B'+loaderBCI()],
  ];
  writeFileSync('docs/load475.json',JSON.stringify(snapshot)+'\n');
}
