// Private late EMAS-A trial. No change to the distributed system volume.
import assert from 'node:assert/strict';
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {createInterface} from 'node:readline';
import {pathToFileURL} from 'node:url';
import {loaderBCI} from './make-load475.mjs';
import {SharedProgram} from './docs/shared-program.js';
import {residentTerminal} from './docs/shared-run.js';
import {bootStudent} from './archive/toal78/machine.mjs';

const read = name => readFileSync('archive/toal78/' + name + '.imp', 'ascii');
function edit(source, original, replacement) {
  assert.equal(source.split(original).length, 2, 'Expected exactly one ' + original);
  return source.replace(original, replacement);
}

// The ordinary generation of BASEFILE uses no hooks. In this trial the first
// command activation enters R475 directly. No typed verb is passed to #BCI.
const student = {
  entry(source) {
    const start = 'p=line\ninteger(1985028)=0';
    return edit(source, start, `%if byteinteger(1024)=2 %start
 string(1310)="TOALLIB"
 byteinteger(2459328)=0
 r475('F',"TOALOBJ")
 ->done
%finish
` + start);
  },
  entries: {
    'S#COMREG':'NEG475', 'S#SIM2':'SIM475', 'S#RIM':'RIM475',
    'S#CONNEC':'CON475', 'S#DISCON':'DIS475', 'S#SYSMES':'MSG475',
    'S#LOAD':'SYSLOAD475', 'S#UNLOAD':'SYSUNLOAD475', 'S#HASHCO':'HASH475',
    CPUTIME:'CPU475',
    ...Object.fromEntries(['S#LMP','S#SETLIB','S#LOSEFD','S#OUTFIL',
      'SSFOFF','SSFON','SSFAIL','OUTSTREA','S#INTPT'].map(name => [name,'FAIL475'])),
  },
  adapt(source) {
    source = edit(source, 'WAIT475(%STRING(8)', 'WAIT475(%STRING(15)');
    source = edit(source, ' INIT475\n INTEGER(ROOT+24)', ' INIT475\n SETUP NEG\n INTEGER(ROOT+24)');
    source = edit(source, '%ROUTINE INIT475', read('services') + '%ROUTINE INIT475');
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
  const files = JSON.parse(t.snapshot(false)).filter(([name]) =>
    ['TOALOBJ', 'PROBEO', 'TOALLIB'].includes(name));
  assert.equal(files.length, 3);
  return {bci: loaderBCI(true, student), files};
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
