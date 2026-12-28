// Run after npm run build. Optional arguments supply the two archive trees
// and the directory containing the six IMPIL compiler printouts.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {adaptAsss, assemblePerm, buildMarch, digest, marchSources} from './imp85.mjs';
import {compileArchive} from './docs/imp-self.js';
import {packImpi} from './docs/imp8.js';
import {Terminal} from './docs/terminal.js';

const files = marchSources();
const build = buildMarch();
const later = assemblePerm(files.get('intperm'), adaptAsss(files.get('asss')), true);
assert.deepEqual(later.bytes,build.perm.bytes);
assert.equal(digest(later.bytes),'c892609c1aee37597f504dcd0ef6fa93104622e834666549035002fb50ca56ec');
const totals = {
  sint:[6287,68280,1784,288,11216], intsys:[310,6792,776,200,3128],
  intext:[284,2416,232,0,1304], utilit:[64,840,192,0,8],
  layout:[708,10032,528,568,1008], soap:[922,9800,944,2496,3320],
};
const units = [...build.objects.slice(0,4), ...build.commands];
assert.deepEqual(units.map(u=>u.name),Object.keys(totals));
for (const {name,object} of units) {
  const [code,gla,unused,tables,data] = object.sections.map(s=>s.length);
  assert.equal(unused,0);
  assert.deepEqual([object.count,code,gla,data,tables],totals[name],name);
}
console.log('Six IMP totals agree. Both ASSS runs agree through PEND.');

function partition(path,hash,owner) {
  const archive = readFileSync(path);
  assert.equal(digest(archive),hash);
  const pd = archive.subarray(4096);
  assert.equal(pd.length,389120);
  const word = p=>pd.readUInt32BE(p);
  const directory = owner ? 387488 : 387536;
  assert.deepEqual([0,4,8,12,24,28].map(word),[directory+224,32,389120,6,directory,7]);
  const names = [];
  for (let i=word(24); i<word(0); i+=32) {
    const name = pd.toString('ascii',i+5,i+5+pd[i+4]).toLowerCase();
    const start = word(i);
    assert.equal(word(start+4),32);
    assert.equal(word(start+12),3);
    const member = pd.subarray(start+32,start+word(start));
    if (owner && name==='intsys') {
      assert.equal(digest(member),owner==='ECSC03'
        ? '4d6279023e5f3f84469c715c5ddd29eaf500739c4df06c55a3cf670d2986c49e'
        : '94e971c754850253965f8c501b251f4e61d8a8b2b3f86a81b3ef67baa96e2e4b');
      const lines = bytes=>bytes.toString('latin1').split('\n');
      const original = lines(files.get(name));
      assert.equal(lines(member)[288].trim(),`INT OWNER='${owner}'`);
      assert.deepEqual(lines(member).flatMap((l,i)=>l===original[i]?[]:[i+1]),[4,289]);
      const launcher = compileArchive(member,0x810000);
      assert.equal(launcher.count,310);
      assert.deepEqual(launcher.sections.map(s=>s.length),[3312,712,0,368,200]);
    } else assert.equal(digest(member),digest(files.get(name)),name);
    names.push(name);
  }
  assert.deepEqual(names.sort(),[...Object.keys(totals),'intperm'].sort());
  return pd;
}
function symbols(log) {
  const table = log.slice(log.lastIndexOf('ABC10 ',log.indexOf('ASSEMBLY SUCCESSFUL')),log.indexOf('ASSEMBLY SUCCESSFUL'));
  return new Map([...table.matchAll(/(\w+) +([0-9A-F]+)\*?(?=\s)/g)].map(m=>[m[1],parseInt(m[2],16)]));
}
if (process.argv[2]) {
  const root = join(process.argv[2],'sm/EMAS');
  const a = partition(join(root,'ecsc03/emas-a/impis2'),'1a75cd4a066ea5553ae1ae959cc642f96d08f73e3291442be2f245984aeb8ce1');
  const b = partition(join(root,'ecsc98/emas-2900/impis2'),'486b06aeb49e928c87d6916b89fc633ba95fec94ca8ac5870fbb9ca9d09812c9');
  assert.equal(a[21],0xdc);
  assert.equal(b[21],0xde);
  a[21]=b[21];
  assert.ok(a.equals(b));
  const c = partition(join(root,'ecsc03/emas-a/impis'),'cedb6791554f15d46bceb9e1872864ade82ce2cd4dfe6db0ab25662d923fd6d2','ECSC03');
  const d = partition(join(root,'ecsc98/emas-2900/impis'),'2f82bcb751cacb17d5905e9605948e2f19759ce58fa212bcbbd624042747c560','ECSC98');
  assert.equal(c[21],0x4c);
  assert.equal(d[21],0x4e);
  const offsets = [];
  for (let i=0;i<c.length;i++) if (c[i]!==d[i]) offsets.push(i);
  assert.deepEqual(offsets,[21,377320,377329,377331,377332,386816,386817]);
  console.log('Four IMPIS archives. The two 1980 launchers differ on lines 4 and 289.');
  const listing = readFileSync(join(root,'ecsc98/emas-2900/impil_intperm.txt'));
  assert.equal(digest(listing),'9a4aae6ae37016f98e0babb65b56a3ed8516d700e467abf3f1b29c31422ef9ee');
  const old = symbols(listing.toString('latin1')), now = symbols(build.perm.log);
  assert.equal(old.get('PEND'),0x15f8);
  assert.equal(now.get('PEND'),0x5f8);
  assert.equal(old.size,147);
  assert.equal(now.size,147);
  for (const [name,value] of old) {
    const relative = value >= 4096 ? value-4096 : value;
    assert.equal(build.image.symbols.get(name),relative,name);
    assert.equal(now.get(name),relative,name);
  }
  console.log('All 147 INTPERM symbol values agree.');
}
// Controlled comparison for SINT alone. IMPIL inserts indentation
// inside multiline literals. Change only those leading spaces.
function checkIndentation(listing) {
  const raw = files.get('sint').toString('latin1').split('\n').filter(l=>l.trim());
  const fitted = [];
  let next=1;
  for (const row of listing.split('\n')) {
    const label = row.slice(0,6).trim();
    if (label===String(next)) next++;
    else if (label!=='C') continue;
    const text = row.slice(10);
    fitted.push(text.slice(Math.min(Math.max(0,text.length-72),text.match(/^ */)[0].length)));
  }
  let i=0, quoted=false, changes=0;
  const corrected = fitted.map(line=>{
    const original = line.trim() ? raw[i++] : '';
    assert.equal(line.trim(),original.replaceAll('\0','').trim());
    if (quoted) {
      if (line.includes("'")) quoted=false;
      const fixed=original.match(/^ */)[0]+line.trimStart();
      if (fixed!==line) changes++;
      return fixed;
    }
    // These are the forms of string opening used in this member.
    if ((line.split("'").length-1)%2 && /%PRINTTEXT|PRINTSTRING|PARAM\.'$|^ *' deleted/.test(line))
      quoted=true;
    return line;
  });
  assert.equal(i,raw.length);
  assert.equal(changes,70);
  assert.equal(quoted,false);
  const compile=rows=>compileArchive(Buffer.from(rows.join('\n')+'\n','latin1'),0x810000);
  assert.equal(compile(fitted).bytes.length,68760);
  const result=compile(corrected);
  console.log('SINT indentation corrections',changes,result.bytes.length);
  assert.equal(digest(result.bytes),digest(units[0].object.bytes));
}

if (process.argv[3]) {
  const warnings = s=>s.split('\n').filter(l=>l.startsWith('?')).map(l=>l.trim().replace(/ +/g,' '));
  for (const {name,object} of units) {
    const listing = readFileSync(join(process.argv[3],'impil_'+name+'.txt'),'latin1');
    if (name==='sint') checkIndentation(listing);
    const sizes = listing.match(/CODE\s+(\d+) BYTES\s+GLAP\s+(\d+)\+\s*(\d+) BYTES\s+DIAG TABLES\s+(\d+) BYTES/);
    assert.deepEqual([Number(listing.match(/(\d+) STATEMENTS COMPILED/)[1]),...sizes.slice(1).map(Number)],totals[name]);
    assert.deepEqual(warnings(object.log),warnings(listing),name);
  }
}
// Check the 8d 4/75 witnesses separately from the seven March members.
const witness = readFileSync('archive/impis.txt','latin1').split('\n').slice(2500,2511).join('\n');
assert.match(witness,/^%ROUTINE SIGNAL.*AGENCY\(1, RECORD\(ADDR\(EP\)\)\)\n%END$/s);
assert.ok(readFileSync('src/impi85.imp','ascii').includes(
  witness.replace('%ROUTINE SIGNAL','%SYSTEMROUTINE SIGNAL')));

async function login(saved) {
  const t = new Terminal(saved,false,undefined,'GUEST1','8.5');
  await t.line('GUEST1');
  await t.line('DEMO');
  return t;
}
const t = await login();
const before = t.snapshot();
const image = packImpi(build);
assert.deepEqual(t.director.interpreterFile('#IMPIOBJ'),image);
assert.match(await t.line('IMPI'),/version 8\.5/);
async function deck(name) {
  let out = '';
  for (const l of readFileSync('examples/'+name+'.in','ascii').trimEnd().split('\n')) out+=await t.line(l);
  return out;
}
assert.match(await deck('imp8'),/SQUARES  1  4  9\n#CLOSE#/);
assert.equal(t.snapshot(),before);
await t.line('IMPI');
// Exercise both output shapes in a packaged, paged session. Failed lookups
// must return to SINT, including a procedure requested as common data.
assert.match(await t.line('%EXTRINSICINTEGER HEX'),/cannot load HEX/);
assert.match(await t.line('%EXTERNALROUTINESPEC REG9'),/cannot load REG9/);
assert.match(await t.line('%EXTRINSICINTEGER ABSENT'),/cannot load ABSENT/);
await t.line('%EXTRINSICINTEGER INTSIZE');
assert.equal(await t.line('WRITE(INTSIZE,1)'), ' 16');
assert.match(await t.line('$RESTART'), /version 8\.5/);
await t.line('%EXTERNALROUTINESPEC HEX(%INTEGER N)');
assert.equal(await t.line('HEX(45)'), '0000002D');
console.log('March LOAD resolved data and procedures, rejected unknown and wrong-kind names.');
assert.match(await t.line('$RESTART'),/version 8\.5/);
assert.match(await t.line('%MONITOR'),/MDIAG unavailable/);
await t.line('%INTEGER N');
await t.line('N=0');
assert.match(await t.line('WRITE(42//N,1)'),/MDIAG unavailable/);
assert.equal(await t.line('WRITE(7,1)'),' 7');
assert.match(await t.line('%ENDOFPROGRAM'),/#CLOSE#/);
assert.equal(t.snapshot(),before);
await assert.rejects(t.line('SYSGEN()'),/No March/);
await assert.rejects(t.line('VAGRANCY'),/Unknown command/);
await t.line('IMPI(/DECLS)');
assert.match(await deck('imp8-sendto'),/2 procedures output to file DECLS[\s\S]*DECLS saved/);
const again = await login(t.snapshot());
assert.match(await again.line('PAGE DECLS'),/%ROUTINE TWICE/);
again.director.saveSource('NOTES','HELLO\n*TRY\n');
assert.match(await again.line('FAULTS NOTES'),/HELLO\n\*TRY/);
assert.match(await again.line('IMPIP(DECLS)'),/RT\/FN\/MAP ADD[\s\S]+RT\/FN\/MAP TWICE/);
await again.line('N=20');
await again.line('TWICE');
assert.equal(await again.line('WRITE(N,1)'),' 22');
assert.match(await again.line('%ENDOFPROGRAM'),/#CLOSE#/);
assert.deepEqual(again.director.interpreterFile('#IMPIOBJ'),image);
console.log('Paged March IMPI passed squares, fault recovery and cold procedure reload.');
