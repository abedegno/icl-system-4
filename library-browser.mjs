import {readFileSync,writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {studentImports} from './toal78.mjs';
import {checkDisc} from './archive/toal78/index78.mjs';

const wide=process.argv.includes('--wide');
const file=wide?'build/late-sysgen/resident-pair.disc':'build/toal78/libraries.disc';
const pack=readFileSync(file);
checkDisc(pack);
const {imports}=studentImports('disc','archive/toal78/disc.mjs');
imports.tcp='data:text/javascript;base64,'+readFileSync('archive/toal78/tcp78.mjs').toString('base64');
imports.entry='data:text/javascript;base64,'+
  Buffer.from(readFileSync('archive/newcli/library-worker.mjs','utf8')
    .replace('{libraries:true}',wide?'{libraries:true,wide:true,resident:true}':'{libraries:true}')).toString('base64');
let template=readFileSync('archive/newcli/libraries.html','utf8');
if(wide)template=template.replace('Shared libraries ·','Two-segment BASEFILE ·')
 .replace('Two users, one library</h1>',`Two users, one BASEFILE</h1>
<p>Both terminals start from GUEST1’s two-segment LASTBASE on this experimental late EMAS-A disc. The guest pages in one shared Director extension on demand. The command interpreter executes in segment 33. Use discs saved with this edition. Enter <code>#LISTSFI</code> on each to see the selection. Try <code>IMP(HELLO,ONE)</code> and <code>IMP(HELLO,TWO)</code> with <strong>Send both</strong>, then <code>R(ONE)</code> and <code>R(TWO)</code>. Both should print 55.</p>`)
 .replace('  if(r.sharing){',`  if(r.director){
    const hex=n=>"X'"+n.toString(16).toUpperCase()+"'";
    id('director-frames').textContent='Shared Director '+hex(r.director.code)+' · Master pages '+r.director.masters.map(hex).join(' and ')+' · Private data '+r.director.data.map(hex).join(' and ');
  }
  if(r.sharing){`)
 .replace('  monitor.textContent=initial;\n','  monitor.textContent=initial;\n  id("director-frames").textContent="Waiting for a shared frame.";\n')
 .replace('<summary>Commands to try</summary>',`<summary>Trace shared Director instructions</summary>
<p>On a fresh disc use <strong>Send both</strong> for each row. Each user creates a private library and grants the other user shared read access.</p>
<pre style="height:auto;white-space:pre">GUEST1                       GUEST2
USERLIB(LOCAL)               USERLIB(LOCAL)
PERMITLIB(LOCAL,GUEST2,RS)   PERMITLIB(LOCAL,GUEST1,RS)</pre>
<p>The last matching sample shows the physical addresses of one shared instruction page and each login’s master page and working page. The latter occupy pages 0 and 4 of logical segment 2. A reload between observations invalidates the comparison.</p>
<output id="director-frames">Waiting for a shared frame.</output>
</details><details><summary>Inspect a suspended IMP program</summary>
<p>Start on a fresh terminal. Enter the lines individually. BREAKIN is a local command that runs a compiled OUTER and INNER with Edinburgh’s IMPMON. The command reader supports a subset of IMPI. The other terminal stays available while this one is stopped.</p>
<code id="frame-example" style="display:block;white-space:pre-wrap">USERLIB(LOCAL)
APPENDLIB(GUEST2.DEBUG)
BREAKIN
$TRAP 7, 3
PRINTSTRING(MON_B)
$UP
WRITE(MON_A,3)
MON_A=88
$DOWN
MON_B='RED'
$MONITOR
$RESUME</code>
<p>The trap selects line 7 of the routine beginning on line 3. INNER starts with BLUE and OUTER with 11. After the edits, the program prints RED 88. This reader only writes strings that fit in the current value.</p>
</details><details><summary>Commands to try</summary>`)
 .replace('Open a saved library trial disc','Open a disc saved on this page')
 .replace('libraries.disc','wide.disc').replace('LIBRARIES-A.md','LATE-WIDE.md')
 .replace('<footer>','<footer><a href="https://github.com/abedegno/icl-system-4/blob/main/LATE-RESIDENT.md">Guest-built disc and fidelity audit</a><a href="libraries.html">Single-segment trial</a>');
const html=template
  .replace('PACK_SIZE',String(pack.length))
  .replace('PACK_DATA',()=>gzipSync(pack).toString('base64'))
  .replace('MODULE_DATA',()=>JSON.stringify(imports));
writeFileSync(wide?'docs/wide.html':'docs/libraries.html',html);
