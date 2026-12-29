import {unpacking} from './docs/program-file.js';
// Private late EMAS-A trial. No change to the distributed system volume.
import assert from 'node:assert/strict';
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {createInterface} from 'node:readline';
import {pathToFileURL} from 'node:url';
import {loaderBCI} from './make-load475.mjs';
import {hashCommand} from './docs/hash-command.js';
import {residentTerminal} from './docs/shared-run.js';
import {StudentMachine,bootStudent,nextLogin} from './archive/toal78/machine.mjs';

const read = name => readFileSync('archive/toal78/' + name + '.imp', 'ascii');
function edit(source, original, replacement) {
  assert.equal(source.split(original).length, 2, 'Expected exactly one ' + original);
  return source.replace(original, replacement);
}

// Reuse just the supported NPROC19S reset, SETBASE and SFI display paths.
function hashServices() {
  const subset=hashCommand.slice(0,hashCommand.lastIndexOf('%end'))
    .replace('%routine hashcommand(%string(63) s,t)','%externalroutine hash475(%string(63) s,t)')
    .replace(/%routine announce[^]*?%routine service/,`%routine announce(%string(100) text)
 %integer v
 v=ioc475(6,addr(text))
%end
%routine service`)
    .replace("x'00200002'","x'00210002'")
    .replace(/connect/gi,'basecon').replace('announce("basecon FAILED ".t.tostring(10))','announce("CONNECT FAILED".tostring(10))')
    .replace(/^%if s="(NEWBASE)".*$/gm,'')
    .replace(/CSW\(23\):[^]*?CSW\(24\):/,'CSW(24):')
    .replace(' INVALID',' UNAVAILABLE');
  assert.ok(subset.includes('CSW(12):') && subset.includes('CSW(17):'));
  // Keep service routines at file scope, outside HASH475's stack frame.
  const start=subset.indexOf('%routine announce'), end=subset.indexOf('length(s)=');
  const body=subset.slice(start,end)+subset.slice(0,start)+subset.slice(end);
  return body.replaceAll(/\bparm\b/g,'1048').replaceAll(/\bdsn\b/g,'1037')
    .toUpperCase()+'%END\n';
}

// Retain only the terminal bootstrap and catalogue service requests.
// No command records are routed through the ordinary BCI parser.
// One origin for positive and negative indices. The displacement is a
// hypothesis: place word zero on the first page boundary that fits -978.
function registers(source) {
  return source.replace(/\b858[89]\d{3}\b/g,n=>+n>=8588288 && +n<8589312 ? String(+n+1024) : n)
    .replaceAll('(131<<16)+4096+i','(131<<16)+12288+i')
    .replace(/\(131<<16\)\+(3168|3180|3260)/g,(_,n)=>'(131<<16)+'+(+n+1024))
    .replaceAll('8585216 %if x=1320','8586240 %if x=1320');
}
const student = {
  layout: {
    bootstrap(source) {
      const jump=edit(source,' SR 7,7\n L 1,TABLE',' B PREP\n DS 2C');
      return edit(jump,'MAIN LM 10,13,INIT','MAIN B BASEGO\n DS 2C')+'\n'+
        readFileSync('archive/toal78/entry.uc','ascii')+readFileSync('archive/toal78/links.uc','ascii');
    },
    files(source) {
      return registers(source).replaceAll('byteinteger(parm+17)=32','byteinteger(parm+17)=33')
        .replaceAll(/\b32<<16/g,'33<<16');
    },
  },
  entry(source) {
    const between = (from,to) => {
      const a=source.indexOf(from), b=source.indexOf(to,a);
      assert.ok(a>=0 && b>a);
      return source.slice(a,b);
    };
    return registers(`%begin
%constinteger result=1028,dsn=1037,parm=1048,line=1536
%externalroutinespec build
%externalroutinespec save
%externalroutinespec loadobj
%externalroutinespec library
%externalroutinespec login475
%integer p,c,k
integer(result)=0
${between('%if byteinteger(1024)=10 %and','%if byteinteger(1024)=10 %or')}
${between('%if byteinteger(1024)=10 %then','p=line\ninteger(1985028)=0')}
%if byteinteger(1024)=2 %start
 integer(result)=15
 string(1292)="TOALLIB"
 library
 integer(result)=0
 integer(1328)=0
 login475
%finish
done:
%endofprogram`);
  },
  entries: {
    LINK:'LINK475', IMP:'IMP475', R:'RUN475', NEW:'NEW475', LIST:'LST475',
    'S#COMREG':'NEG475', 'S#SIM2':'SIM475', 'S#RIM':'RIM475',
    'S#CONNEC':'CON475', 'S#DISCON':'DIS475', 'S#SYSMES':'MSG475',
    'S#LOAD':'SYSLOAD475', 'S#UNLOAD':'SYSUNLOAD475', 'S#HASHCO':'HASH475',
    CPUTIME:'CPU475','S#INTPT':'FIX475',
    ...Object.fromEntries(['S#LMP','S#SETLIB','S#LOSEFD','S#OUTFIL',
      'SSFOFF','SSFON','SSFAIL','OUTSTREA'].map(name => [name,'FAIL475'])),
  },
  adapt(source) {
    source = registers(source).replaceAll('(32<<16)','(33<<16)').replaceAll('BYTEINTEGER(1065)=32','BYTEINTEGER(1065)=33');
    // A native PSRM item retains its own address at +16. Compact IMP
    // slots carry a direct pointer to the counted name instead.
    source = edit(source," LOAD(STRING(INTEGER(DEST+12)),'E',DEST,L,U,F)",`
 %INTEGER ID,T,J
 ID=INTEGER(DEST+12)
 ID=DEST+16 %IF ID=DEST-4
 LOAD(STRING(ID),'E',DEST,L,U,F)
 ! Update the compact call slot as well as the native reference.
 %IF F=0 %AND ID=DEST+16 %START
  T=INTEGER(2000208)
  %WHILE INTEGER(T)#0 %CYCLE
   %IF INTEGER(T)=1 %AND INTEGER(T+8)=DEST %START
    %CYCLE J=0,4,8
     INTEGER(INTEGER(T+4)+J)=INTEGER(DEST+J)
    %REPEAT
   %FINISH
   T=T+24
  %REPEAT
 %FINISH`);
    source = edit(source, 'WAIT475(%STRING(8)', 'WAIT475(%STRING(15)');
    source = edit(source, ' INIT475\n INTEGER(ROOT+24)', ' INIT475\n SETUP NEG\n INTEGER(ROOT+24)');
    source = edit(source, '%ROUTINE INIT475', hashServices() + read('services') + '%ROUTINE INIT475');
    // Reserve the bottom of SS#GLA for the compiler's private data.
    source = edit(source,'FLOOR=8650752','FLOOR=8658944');
    source = edit(source,'TOP=8650752','TOP=8658944');
    // The local MESSAGE stub unwinds the whole session. Return to LOADCO
    // on a failed R instead. Keep the archived successful sequence intact.
    source = source.replaceAll(' MESSAGE(FAULTMESSAGE(FLAG).":  IN R(".PROG,"STOP") %UNLESS FLAG=0',
      ' %IF FLAG#0 %THEN NOTICE475("Cannot load") %AND %RETURN');
    source = edit(source,'%EXTERNALROUTINE R(',read('commands')+'%EXTERNALROUTINE R(');
    source = edit(source,'%EXTERNALROUTINE R475(%INTEGER MODE,%STRING(8) ID)',read('link')+read('vectors')+`
%EXTERNALROUTINE RUN475(%STRING(63) S)
 %IF 0<LENGTH(S)<=8 %THEN R(S) %ELSE NOTICE475("R(object)")
%END
%EXTERNALROUTINE LOGIN475
 %CONSTSTRING(8) ID="BCIS"`);
    source = edit(source,' %INTEGER I,F,GP,SAVE,V,PREV',' %EXTERNALROUTINESPEC BCIS\n %INTEGER I,F,GP,SAVE,V,PREV');
    source = edit(source," MODE='F' %IF MODE='L'","");
    source = edit(source," %IF MODE='F' %THEN R(ID.STRING(2459328)) %ELSE RR(ID,STRING(2459328),F)"," BCIS");
    source = edit(source,' INTEGER(PERM+BINDER)=BINDPC',
      ' INTEGER(PERM+BINDER)=VECTOR475("BIND",12)');
    source = edit(source,' *ST_13,GP',' *ST_13,GP\n V=VECTOR475("LOGIN475",4)');
    source = source.replaceAll('STREAMBASE','V')
      .replace(/ENTRY([A-Z]+475)/g,(_,label)=>'VECTOR475("'+label.replace(/^SYS([A-Z]+)475$/, '$1')+'",12)');
    return edit(source, ' I=ENTER(3,"S#COMREG",PERM,COM-3072,PERM+1320)', '');
  },
};

function packSource(bootstrap) {
  const names={...student.entries,'S#LOAD':'LOAD','S#UNLOAD':'UNLOAD',
    'S#SIGNAL':'SIG475','S#IOCP':'IOC475','S#QUIT':'QUIT475',DEFINE:'DEF475'};
  const aliases=Object.entries(names).filter(([id])=>id.startsWith('S#') || ['CPUTIME','DEFINE','OUTSTREA','SSFOFF','SSFON','SSFAIL'].includes(id)).map(([id,name])=>' %RESULT="'+name+'" %IF V="'+id+'"').join('\n');
  const unpack=unpacking(true).split('%endoffile')[0].replace('%externalroutine','%routine')
    .replace(/ b=integer\(1344\)[^]*? n=integer\(b\)/,' b=win\n n=integer(b)')
    .replace(/^ %return %if byteinteger\(1024\).*$/m,'')
    .replace('r=integer(1364)','r=work')
    .replace(/ names=integer\(1360\)[^]*? first=l/,' names=work+100000\n seen=work+105000\n %cycle i=seen,4,seen+8192\n integer(i)=0\n %repeat\n used=0\n first=l');
  assert.ok(bootstrap.bytes.length<=1024);
  for(const [name,at] of Object.entries({TABLE:208,SYMBOLS:212,LIMIT:216,INIT:224}))
    assert.equal(bootstrap.symbols.get(name),at);
  const bytes=Buffer.from(bootstrap.bytes);
  const stub=Array.from({length:bytes.length/4},(_,i)=>"INTEGER(INPUT+"+4*i+")=X'"+bytes.subarray(i*4,i*4+4).toString('hex').toUpperCase()+"'").join('\n');
  return read('pack').replace('! INCLUDE UNPACK',unpack.toUpperCase())
    .replace('! INCLUDE SPELLINGS',aliases).replace('! INCLUDE STUB',stub);
}
export async function buildStudent(log = () => {}) {
  const {bci} = JSON.parse(readFileSync('docs/shared475.json'));
  const t = residentTerminal(new StudentMachine(16,'GUEST1.TOALBASE'), bci, 'GUEST1');
  await t.line('GUEST1');
  await t.line('DEMO');
  t.director.saveSource('BCIS', read('bcis') + read('support'));
  t.director.saveSource('PROBES', read('probes'));
  assert.equal(await t.line('USERLIB(TOALLIB)'), 'USERLIB TOALLIB');
  for (const command of ['IMP PROBES,PROBEO', 'IMP BCIS,TOALOBJ']) {
    const report = await t.line(command);
    log(command + '\n' + report);
    assert.match(report, /STATEMENTS COMPILED SUCCESSFULLY/);
  }
  t.director.saveSource('HELLO',read('hello'));
  t.director.saveSource('RELINK',readFileSync('archive/toal78/relink.txt','ascii'));
  const {objects,bootstrap}=loaderBCI(true,student);
  for(const [i,{sections,links}] of objects.entries()) {
    assert.ok(t.director.saveObject('MOD'+i,{sections,links}));
  }
  t.director.saveSource('PACK',packSource(bootstrap));
  const result=await t.line('IMP PACK,PACKO');
  log(result);
  assert.match(result,/STATEMENTS COMPILED SUCCESSFULLY/);
  const d=t.director;
  const files=JSON.parse(t.snapshot(false)).filter(([name])=>name!=='TOALOBJ' && name!=='PROBES');
  log(await t.line('R(PACKO)'));
  const record=Buffer.from(d.read('TOALBASE',true).slice(1),'base64');
  const stub=Buffer.from(d.read('TOALBOOT',true).slice(1),'base64').subarray(8);
  return installStudent(stub,record,files,log,t);
}

async function installStudent(stub,record,files,log,t) {
  const shared=record.subarray(8);
  const d=t.director;
  // The ordinary catalogue stores kind at +4. Keep that convention
  // outside the four-word header of the historical program file.
  log('BASEFILE '+[0,4,8,12].map(at=>shared.readUInt32BE(at)).join(' '));
  assert.ok(record.length<=65536);
  const sfi=()=>Array.from({length:7},(_,i)=>d.systemName(i+1));
  const before=sfi();
  assert.equal(before[0],'MANAGR.BASEFILE');
  d.saveSource('TEXT','A text file');
  assert.match(await t.line('#SETBASE(TEXT)'),/NOT AN OBJECT FILE/);
  assert.deepEqual(sfi(),before);
  const reply=await t.line('#SETBASE(TOALBASE)');
  log('#SETBASE(TOALBASE)\n'+reply);
  assert.match(reply,/BASEFILE SET TO TOALBASE/);
  const selection=sfi();
  assert.deepEqual(selection.slice(1),before.slice(1));
  log('#LISTSFI\n'+await t.line('#LISTSFI'));
  assert.equal(selection[0],'TOALBASE');
  assert.match(await t.line('FILES'),/TOALBASE/);
  const snapshot=new Map(JSON.parse(t.snapshot()));
  assert.deepEqual(JSON.parse(snapshot.get('#SFI')),selection);
  const saved=snapshot.get(selection[0]);
  assert.equal(saved[0],'O');
  const connected=Buffer.from(saved.slice(1),'base64');
  assert.deepEqual(connected,record);
  d.system.retainCatalogue(d.process,'GUEST1');
  assert.match(await t.line('LOGOFF'),/PROCESS STOPPED/);
  log('LOGOFF\nPROCESS STOPPED');
  const prefix=stub.toString('base64');
  const result={prefix,files,selection,catalogue:[[selection[0],saved]]};
  Object.defineProperty(result,'machine',{value:d.system});
  return result;
}

// The local page has no server dependency. Keep ES module boundaries,
// including cycles, and include just the imports reachable from the trial.
function browser(image) {
  const imports = {};
  function include(id, path) {
    if (id in imports) return;
    imports[id] = '';
    const source = readFileSync(path, 'utf8').replace(
      /from '(?:\.\/|\.\.\/\.\.\/docs\/)([\w-]+\.js)(?:\?v=\w+)?'/g,
      (_, name) => {
        include(name, 'docs/' + name);
        return "from '" + name + "'";
      });
    imports[id] = 'data:text/javascript;base64,' + Buffer.from(source).toString('base64');
  }
  include('student-machine', 'archive/toal78/machine.mjs');
  const template = readFileSync('archive/toal78/index.html', 'utf8');
  const data = JSON.stringify(image).replaceAll('<','\\u003c');
  const html = template.replace('<script type="module">', () =>
    '<script type="importmap">' + JSON.stringify({imports}) + '</script>\n' +
    '<script type="application/json" id="volume">' + data + '</script>\n<script type="module">');
  mkdirSync('build/toal78', {recursive:true});
  writeFileSync('build/toal78/index.html', html);
  console.log('Open build/toal78/index.html in a browser.');
}

async function interact(image) {
  let session=await bootStudent(image,image.machine);
  const input = createInterface({input:process.stdin, crlfDelay:Infinity});
  let reply = session.first;
  process.stdout.write(reply.message + reply.prompt);
  try {
    for await (const line of input) {
      reply = session.enter(line);
      process.stdout.write(reply.message + reply.prompt);
      if (!reply.waiting) {
        if(session.site.mountedBase==='GUEST1.NEXTBASE' || session.director.systemName(1)!=='NEXTBASE') break;
        session=await nextLogin(session);
        process.stdout.write(session.first.message+session.first.prompt);
      }
    }
  } finally {
    input.close();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const image = await buildStudent(console.log);
  if (process.argv.includes('--browser')) browser(image);
  else await interact(image);
}
