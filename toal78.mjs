// Private late EMAS-A trial. No change to the distributed system volume.
import assert from 'node:assert/strict';
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {createInterface} from 'node:readline';
import {pathToFileURL} from 'node:url';
import {loaderBCI} from './make-load475.mjs';
import {packBase} from './archive/toal78/basefile.mjs';
import {hashCommand} from './docs/hash-command.js';
import {Terminal} from './docs/terminal.js';
import {SharedProgram} from './docs/shared-program.js';
import {residentTerminal} from './docs/shared-run.js';
import {bootStudent} from './archive/toal78/machine.mjs';

const read = name => readFileSync('archive/toal78/' + name + '.imp', 'ascii');
function edit(source, original, replacement) {
  assert.equal(source.split(original).length, 2, 'Expected exactly one ' + original);
  return source.replace(original, replacement);
}

// Reuse just the supported NPROC19S reset and SFI display paths.
function hashServices() {
  const subset=hashCommand.slice(0,hashCommand.indexOf('CSW(23):'))
    .replace('%routine hashcommand(%string(63) s,t)','%externalroutine hash475(%string(63) s,t)')
    .replace(/%routine announce[^]*?%routine service/,`%routine announce(%string(100) text)
 %integer v
 v=ioc475(6,addr(text))
%end
%routine service`)
    .replace(/%routine connect[^]*?%routine phex/,'%routine phex')
    .replace(/^%if s="(NEWBASE|SETBASE)".*$/gm,'')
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
const student = {
  layout: {
    pack:packBase,
    bootstrap(source) {
      const jump=edit(source,' SR 7,7\n L 1,TABLE',' B PREP\n DS 2C');
      return edit(jump,'MAIN LM 10,13,INIT','MAIN B BASEGO\n DS 2C')+'\n'+
        readFileSync('archive/toal78/entry.uc','ascii');
    },
    files(source) {
      return source.replaceAll('byteinteger(parm+17)=32','byteinteger(parm+17)=33')
        .replaceAll(/\b32<<16/g,'33<<16');
    },
  },
  entry(source) {
    const between = (from,to) => {
      const a=source.indexOf(from), b=source.indexOf(to,a);
      assert.ok(a>=0 && b>a);
      return source.slice(a,b);
    };
    return `%begin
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
%endofprogram`;
  },
  entries: {
    IMP:'IMP475', R:'RUN475', NEW:'NEW475', LIST:'LST475',
    'S#COMREG':'NEG475', 'S#SIM2':'SIM475', 'S#RIM':'RIM475',
    'S#CONNEC':'CON475', 'S#DISCON':'DIS475', 'S#SYSMES':'MSG475',
    'S#LOAD':'SYSLOAD475', 'S#UNLOAD':'SYSUNLOAD475', 'S#HASHCO':'HASH475',
    CPUTIME:'CPU475',
    ...Object.fromEntries(['S#LMP','S#SETLIB','S#LOSEFD','S#OUTFIL',
      'SSFOFF','SSFON','SSFAIL','OUTSTREA','S#INTPT'].map(name => [name,'FAIL475'])),
  },
  adapt(source) {
    source = source.replaceAll('(32<<16)','(33<<16)').replaceAll('BYTEINTEGER(1065)=32','BYTEINTEGER(1065)=33');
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
    source = edit(source,'%EXTERNALROUTINE R475(%INTEGER MODE,%STRING(8) ID)',`
%EXTERNALROUTINE RUN475(%STRING(63) S)
 %IF 0<LENGTH(S)<=8 %THEN R(S) %ELSE NOTICE475("R(object)")
%END
%EXTERNALROUTINE LOGIN475
 %CONSTSTRING(8) ID="BCIS"`);
    source = edit(source,' %INTEGER I,F,GP,SAVE,V,PREV',' %EXTERNALROUTINESPEC BCIS\n %INTEGER I,F,GP,SAVE,V,PREV');
    source = edit(source," MODE='F' %IF MODE='L'","");
    source = edit(source," %IF MODE='F' %THEN R(ID.STRING(2459328)) %ELSE RR(ID,STRING(2459328),F)"," BCIS");
    return edit(source, ' I=ENTER(3,"S#COMREG",PERM,COM-3072,PERM+1320)', '');
  },
};

export async function buildStudent(log = () => {}) {
  const {bci} = JSON.parse(readFileSync('docs/shared475.json'));
  const t = residentTerminal(new SharedProgram(16), bci, 'GUEST1');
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
  const object=t.director.library('TOALOBJ');
  const files = JSON.parse(t.snapshot(false)).filter(([name]) =>
    ['HELLO', 'PROBEO', 'TOALLIB'].includes(name));
  assert.equal(files.length, 3);
  return linkStudent(object, files, log);
}
async function linkStudent(object,files,log=()=>{}) {
  const names={...student.entries, 'S#LOAD':'LOAD','S#UNLOAD':'UNLOAD',
    'S#SIGNAL':'SIG475','S#IOCP':'IOC475','S#QUIT':'QUIT475',DEFINE:'DEF475'};
  const links=object.links.map(l=>l.kind===12 && names[l.name] ? {...l,name:names[l.name]} : l);
  links.push({kind:11,name:'BCIS',extra:0,offset:0});
  const bci=loaderBCI(true, {...student,modules:[{...object,links}]});
  // Check the full guest text against the public portion of the envelope.
  const image=Buffer.from(bci,'base64');
  const shared=image.subarray(16+image.readUInt16BE(6));
  assert.ok(object.sections[0].length && shared.includes(object.sections[0]));
  return installStudent(image,shared,files,log);
}

async function installStudent(image,shared,files,log) {
  const t=new Terminal('[]');
  await t.line('GUEST1');
  await t.line('DEMO');
  const d=t.director;
  // The ordinary catalogue stores kind at +4. Keep that convention
  // outside the four-word header of the historical program file.
  const record=Buffer.alloc(8+shared.length);
  record.writeUInt32BE(record.length);
  record[4]=79;
  record.set(shared,8);
  log('BASEFILE '+[0,4,8,12].map(at=>shared.readUInt32BE(at)).join(' '));
  assert.ok(record.length<=65536);
  assert.equal(d.call(162,'TOALBASE'),0);
  assert.equal(d.call(169,'TOALBASE','',3),0);
  d.system.transfer(d.process,32*65536,record,true);
  assert.equal(d.call(170,'TOALBASE'),0);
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
  assert.match(await t.line('LOGOFF'),/PROCESS STOPPED/);
  log('LOGOFF\nPROCESS STOPPED');
  const prefix=image.subarray(0,16+image.readUInt16BE(6)).toString('base64');
  return {prefix,files,selection,catalogue:[[selection[0],saved]]};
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
  const {first, enter} = await bootStudent(image);
  const input = createInterface({input:process.stdin, crlfDelay:Infinity});
  let reply = first;
  process.stdout.write(reply.message + reply.prompt);
  try {
    for await (const line of input) {
      reply = enter(line);
      process.stdout.write(reply.message + reply.prompt);
      if (!reply.waiting) break;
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
