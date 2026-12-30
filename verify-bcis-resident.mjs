import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {libraryLoader,libraryFiles} from './archive/newcli/libraries.mjs';
import {fullSearch} from './archive/newcli/fullsearch.mjs';
import {volume} from './docs/terminal-volume.js';
import {residentTerminal} from './docs/shared-run.js';
import {StudentMachine,bootStudent,nextLogin} from './archive/toal78/machine.mjs';
const read=p=>readFileSync(p,'ascii');
const html=readFileSync('docs/toal78.html','utf8');
const embedded=html.split('id="volume">')[1].split('</script>')[0];
const image=JSON.parse(embedded);
const src=image.files.find(([n])=>n==='BCIS');
const start=src[1].indexOf('%ROUTINE DOLLARCO\n');
assert.ok(start>src[1].indexOf('! Reconstruction begins'));
const limit=src[1].match(/ %RETURN %UNLESS COMM="CPULIMIT"[^]*? FLAG=0\n%END/)[0].split('\n%END')[0];
src[1]=src[1].slice(0,start)+read('archive/newcli/resident.imp').replace(' ! INCLUDE CPULIMIT',limit);
assert.ok(src[1].startsWith('S'+read('archive/toal78/bcis.imp')));
const loader=image.files.find(([n])=>n==='SRC6');
loader[1]=libraryLoader(fullSearch(loader[1]));
const files=image.files.find(([n])=>n==='SRC1');
files[1]=libraryFiles(files[1]);
// The original TOALLIB also indexes implementation modules. MOD1's LIST
// takes no string argument. Compile the loader outside the user index.
const {bci}=JSON.parse(read('docs/shared475.json'));
const builder=residentTerminal(new StudentMachine(16,'GUEST1.TOALBASE'),bci,'GUEST1',
  [files,loader,['PROBES','S'+read('archive/toal78/probes.imp')]]);
await builder.line('GUEST1');
await builder.line('DEMO');
assert.match(await builder.line('IMP SRC1,MOD1'),/COMPILED SUCCESSFULLY/);
assert.match(await builder.line('IMP SRC6,MOD6'),/COMPILED SUCCESSFULLY/);
assert.equal(await builder.line('USERLIB(TOALLIB)'),'USERLIB TOALLIB');
assert.match(await builder.line('IMP PROBES,PROBEO'),/COMPILED SUCCESSFULLY/);
for(const name of ['MOD1','MOD6','PROBEO','TOALLIB'])
  image.files.find(([n])=>n===name)[1]=builder.director.read(name,true);
await builder.line('LOGOFF');
image.files.push(['MYLIST','S'+read('archive/newcli/mylist.imp')]);
console.log('Guest built MOD1, MOD6 and separate TOALLIB');
image.files.push(['CALLLIST','S'+read('archive/newcli/calllist.imp')]);
// Distinct source files only. The guest must compile and index each one.
for(const name of ['ROOTLIB','LIB1','LIBA','LIBB','LIBC','LIB2']){
  image.files.push(['S'+name,`S%EXTERNALROUTINE WHICH(%STRING(63) S)
 PRINTSTRING("${name}")
 NEWLINE
%END
%ENDOFFILE
`]);
}
const s=await bootStudent(image);
assert.equal(s.enter('IMP(BCIS,BCIO)').message,'Compiled BCIO\n');
assert.equal(s.enter('LINK(RELINK)').message,'Linked NEXTBASE\n');
assert.equal(s.enter('#SETBASE(NEXTBASE)').message,'BASEFILE SET TO NEXTBASE\n');
assert.equal(s.enter('QUIT').waiting,false);

const built=s.director.read("NEXTBASE",true);

const t=await nextLogin(s);
const base=Buffer.from(t.site.basefile.segments[0]);
assert.equal(built[0],'O');
assert.deepEqual(Buffer.from(built.slice(1),'base64').subarray(8),base.subarray(0,base.readUInt32BE(0)));
console.log('NEXTBASE length',base.readUInt32BE(0));
const link=base.readUInt32BE(12);
const table=new Map();
for(let h=base.readUInt32BE(link+4);h;h=base.readUInt32BE(link+h)){
  const p=link+h;
  const id=base.toString('ascii',p+21,p+21+base[p+20]);
  table.set(0x200010+base.readUInt32BE(p+12),[id,0x200010+base.readUInt32BE(p+4),
    (131<<16)+8192+base.readUInt32BE(p+8)]);
}
assert.ok([...table.values()].some(([n])=>n==="LST475"));
let seen=[];
const job=t.director.process;
const trace=()=>{
  const pc=t.site.cpu.pc; // trace runs after each instruction. Capture the branch, before the entry prologue.
  const entry=table.get(pc);
  if(!entry)return;
  const [id,block,gla]=entry;
  if(['LOAD','UNLOAD','PARM475','IMP475','LST475','RUN475','LINK475'].includes(id)){
    seen.push(id);
    if(id.endsWith('475'))assert.deepEqual(Array.from(t.site.cpu.regs.slice(12,15)),[block,gla,pc]);
  }
};
function check(input,out='',route){
  seen=[];
  job.trace=trace;
  const result=t.enter(input);
  if(route)console.log(input,seen.join(' → ') || 'local');
  if(out instanceof RegExp)assert.match(result.message,out);
  else assert.equal(result.message,out);
  if(route)assert.deepEqual(seen,route);
  return result;
}
check('$QUICK');
check('LIST(HELLO)',/^%BEGIN/,['LST475']);
check('PARM', '',['PARM475']);
check('IMP(HELLO,OBJ)','Compiled OBJ\n',['IMP475']);
check('RUN(OBJ)',' 55\n',['RUN475','LOAD','UNLOAD']);
check('ECHO(HI)','[HI]\n',['LOAD','UNLOAD']);
check('.LIST(HELLO)','.LIST NOT VALID\n',[]);
assert.equal(check('LINK','',['LINK475']).prompt,'LINK:');
check('.END');
check('EMPTY','Invalid LINK request\n');
check('.CPULIMIT(,30)');
check('.DEF(SHOW,LIST)');
check('.SHOW(HELLO)',/^%BEGIN/,['LOAD','LST475','UNLOAD']);
check('SHOW(HELLO)','Cannot load\n',['LOAD']);
check('$FULL');
check('SHOW(HELLO)',/^%BEGIN/,['LOAD','LST475','UNLOAD']);
check('.CLEAR');
check('.SHOW(HELLO)','.SHOW NOT VALID\n',[]);
check('LIST(HELLO)',/^%BEGIN/,['LOAD','LST475','UNLOAD']);
check('PARM','',['LOAD','PARM475','UNLOAD']);
check('MISSING','Cannot load\n',['LOAD']);
check('ECHO(BACK)','[BACK]\n',['LOAD','UNLOAD']);
check('IMP(CALLLIST,CALLER)','Compiled CALLER\n');
check('RUN(CALLER)',/^%BEGIN/,['LOAD','RUN475','LOAD','LST475','UNLOAD','UNLOAD']);
check('IMP(MYLIST,MINE)','Compiled MINE\n');
check('LIST(HELLO)','USER LIST HELLO\n',['LOAD','UNLOAD']);
check('$QUICK');
check('LIST(HELLO)',/^%BEGIN/,['LST475']);
// Chapter 10 excludes program calls from the QUICK shortcut.
check('RUN(CALLER)','USER LIST HELLO\n',['RUN475','LOAD','UNLOAD']);
check('$FULL');
check('LIST(HELLO)','USER LIST HELLO\n',['LOAD','UNLOAD']);
// Compiling into the same file removes the old library entries first.
check('IMP(HELLO,MINE)','Compiled MINE\n');
check('LIST(HELLO)',/^%BEGIN/,['LOAD','LST475','UNLOAD']);
check('USERLIB(ONE)');
check('INSERTFILE(PROBEO)');
check('ECHO(OK)','[OK]\n');
check('REMOVEFILE(PROBEO)');
check('ECHO(OK)','Cannot load\n');
check('USERLIB(TOALLIB)');
check('#NB');
check('$NOSKIP');
check('ECHO A B','[A B]\n');
check('$SKIP');
check('#B');
check('.SHIFT');
check('echo(Mixed)','[MIXED]\n');
check('.NOSHIFT');
check('ECHO(Mixed)','[Mixed]\n');
check('$DEF(LONG,X)');
check('ECHO(LONGLONG)','[XX]\n');
for(let i=1;i<=4;i++)check('$DEF(P'+i+',Y)');
check('$DEF(LAST,Z)','$DEF INVALID\n');
check('ECHO(P1P2P3P4)','[YYYY]\n');
check('$CLEAR');
check('$DEF(A,A)','$DEF INVALID\n');
check('$QUICKER','$QUICKER INVALID\n');
check('ECHO(LONG)','[LONG]\n');
check('$QUICK');
check('$MASK(Q)');
function interruptListing(){
  seen=[];
  job.trace=trace;
  t.director.put(volume.symbols.LINE,Buffer.from('LIST(BCIS)\n'));
  t.site.resumeTerminal(job);
  while(!seen.includes('LST475'))assert.ok(job.status==='ready' && t.site.runSlice());
  assert.ok(t.site.interrupt(job));
  const symbols=t.site.serviceImage.symbols;
  const offset=name=>symbols.get(name)-symbols.get('SUPERV');
  const q='Q'.charCodeAt(0);
  job.terminal[offset('OPKEY')]=q;
  t.site.awaitInput(job);
  const response=t.director.response();
  assert.equal(job.terminal[offset('OPKEY')],0);
  assert.equal(job.terminal[offset('LASTWT')+3],128);
  assert.equal(job.terminal[offset('LASTEX')+1],q);
  return response.message;
}
assert.doesNotMatch(interruptListing(),/TERMINATION REQUESTED/);
check('$UNMASK');
assert.match(interruptListing(),/TERMINATION REQUESTED/);
check('ECHO(AFTER)','[AFTER]\n');
assert.equal(check('QUIT').waiting,false);

console.log('Macros, aliases, options and Director 218 interrupts passed.');
// Repackage the exact linked file as the starting TOALBASE for a fresh
// standalone trial. No session state or address patches are exported.
image.catalogue[0][1]=built;
const demo=html.replace(embedded,()=>JSON.stringify(image).replaceAll('<','\\u003c'))
  .replace('<title>BCIS','<title>Resident search trial')
  .replace('<h1>Student command interpreter</h1>','<h1>Resident command search</h1>')
  .replace(/<p><a href="toal-disc.html".*?<\/p>/,
    '<p>Try replacing the standard LIST command. Enter <code>$FULL</code>, <code>IMP(MYLIST,MINE)</code> and <code>LIST(HELLO)</code>. Your routine prints <code>USER LIST HELLO</code>. Enter <code>$QUICK</code> and repeat <code>LIST(HELLO)</code> to see the source instead.</p>')
  .replace('<footer>',`<p>The separate <a href="https://github.com/abedegno/icl-system-4/blob/main/LIBRARIES-A.md">two-user library trial</a> runs locally with Node.js. Both users execute the same command from one physical page while keeping their own data.</p>
<details><summary>Try the 1976 library search order</summary>
<p>Start a fresh login. Enter one line at a time. Each library has its own version of WHICH. The first call finds LIBC through LIB1 and LIBB before it reaches LIB2.</p>
<pre>$QUICK
USERLIB(LIBC)
IMP(SLIBC,OLIBC)
USERLIB(LIBB)
APPENDLIB(LIBC)
USERLIB(LIB1)
APPENDLIB(LIBB)
USERLIB(LIB2)
IMP(SLIB2,OLIB2)
USERLIB(ROOTLIB)
APPENDLIB(LIB1,LIB2)
WHICH
USERLIB(LIBC)
REMOVEFILE(OLIBC)
USERLIB(ROOTLIB)
WHICH
INSERTFILE(OLIBC)
WHICH</pre>
<p>Expect LIBC, LIB2 and LIBC. REMOVEFILE drops the index entry and keeps the object. INSERTFILE adds it to the current index. The commands are reconstructions for local files.</p></details>
<footer>`)
  .replace('<footer>', '<p>To try a call from a program, enter <code>IMP(CALLLIST,CALLER)</code> and <code>RUN(CALLER)</code>. Even under QUICKSEARCH the program calls your LIST. Restart the demo to discard your changes. The alias and macro syntax is experimental.</p>\n<footer>');
const cold=await bootStudent(JSON.parse(demo.split('id="volume">')[1].split('</script>')[0]));
assert.equal(cold.enter('$FULL').message,'');
assert.equal(cold.enter('IMP(MYLIST,MINE)').message,'Compiled MINE\n');
assert.equal(cold.enter('LIST(HELLO)').message,'USER LIST HELLO\n');
assert.equal(cold.enter('$QUICK').message,'');
assert.equal(cold.enter('LIST(HELLO)').message,read('archive/toal78/hello.imp'));
assert.equal(cold.enter('QUIT').waiting,false);
mkdirSync('build/toal78',{recursive:true});
writeFileSync('build/toal78/resident.html',demo);
console.log('Cold boot passed. Open build/toal78/resident.html');
