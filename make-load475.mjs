import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {readFileSync, writeFileSync} from 'node:fs';
import {compile918,compileArchive} from './docs/imp-self.js';
import {assemble} from './docs/usercode.js';
import {residentImage,loader} from './docs/linkage.js';
import {origin} from './docs/imp-object.js';
import {windowAt} from './docs/terminal-layout.js';
import {bciSource} from './docs/bci.js';
import {fileCommands} from './docs/file-commands.js';
import {prepareSource} from './docs/compiler-port.js';
import {packSource,unpackSource} from './docs/program-file.js';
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
// For a mounted public file, use UNPACK's four address/length pairs
// directly. Code and shared tables stay in their original file pages.
// No private LPUT staging area or copy of the code is built.
function connected(source) {
  const shared = source
    .replace(/! The index links[\s\S]*?(?=%SYSTEMROUTINE UNLOAD)/, read('load475-shared.imp'))
    .replace('   TOP=Q', '   RELEASE(Q)\n   TOP=Q')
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
    .replace(' NEXTCELL=ROOT+512\n NEXTCODE=2621440','');
  assert.ok(shared.includes('RELEASE(Q)') && shared.includes('PC=INTEGER(Y)'));
  assert.doesNotMatch(shared,/NEXTCODE|NEXTCELL|RECORDS\(H\)|PC\+C/);
  return shared;
}
// This private trial reads manager indexes. The normal BCI still creates
// and updates those files. Keep both builds inside the original volume slot.
const trialCommands=fileCommands.split('! Local library index')[0]+`%externalroutine library
 %if integer(1028)=15 %then string(1310)=string(1292)
 %if 16<=integer(1028)<=18 %then integer(1320)=1
%end
%endoffile
`;
function trialModules() {
 const commands=trialCommands.replace(/ old=string\(first\)\n string\(first\)="#IMP918"[\s\S]*?\*BAL_15,768\n/,read('shared-compiler.imp'));
 const prepare=prepareSource.replace('b=2000000','b=(28<<16)+16');
 assert.ok(commands.includes('MANAGR.#IMP918') && prepare.includes('b=(28<<16)+16'));
 return [compile918(commands),compile918(prepare),...basic.slice(2)];
}
function make(addr,source,modules) {
 const o=compileArchive(Buffer.from(source.replace('BINDPC',String(addr))),0x810040);
 // The local BCI bootstrap reserves '#' for resident names. Apply the
 // same private spelling to both ends of the archived system imports.
 for(const l of o.links) {
   if(['S#LOAD','S#UNLOAD','S#BIND'].includes(l.name)) l.name=l.name.slice(2);
 }
 const image=residentImage({...main,libraries:[...modules,o]},origin,windowAt);
 assert.ok(image);
 const code=Buffer.from(image).readUInt32BE(loader.symbols.get('INIT'));
 const bind=code+[main,...modules].reduce((n,m)=>n+m.sections[0].length+m.sections[3].length,0)+o.links.find(l=>l.name==='BIND').offset;
 return {bind,bytes:image.slice(0,code-origin)};
}
export function loaderBCI(shared=false){
 const source=shared ? connected(src) : src;
 // Bind the gate to the actual guest entry, then check placement is stable.
 const modules=shared ? trialModules() : basic;
 const first=make(origin,source,modules);
 const {bind,bytes}=make(first.bind,source,modules);
 assert.equal(bind,first.bind);
 const file=Buffer.alloc(16+bytes.length);
 file.write('\x04#BCI');
 file.writeUInt32BE(1,8);
 file.writeUInt32BE(bytes.length,12);
 file.set(bytes,16);
 assert.ok(bytes.length<=46080,'BCI '+bytes.length);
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
