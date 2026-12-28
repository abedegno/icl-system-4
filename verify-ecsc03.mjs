// Recompile public ECSC03 printouts locally. No archive directory crawling.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { compileArchive } from './docs/imp-self.js';

const inputs = {
  savssl_io: '34568c7643c6d7877b795fda661d4b7b11ee11e5724c3939bd7c22657b81596b',
  savssl_serv: '7725a47ca23a49d1f6dceb9315d0a7f3d38b91172a5d0192332097ba44931164',
  impil_utilit: 'b68bf66b3a9f981b9c21d40c2d5008c60534c9783aceec049c66c844f649fd69',
  impil_intext: 'c744a8cfd144c53d971299d1ffa3ea29e6aaa601623fe1d19bd4c791506114e8',
  impil_soap: '3507ad90988c1b51ed25c7d15fe205975a205cf2790b139f3303a8825db6bc08',
  impil_intsys: '095f608a45aa31a280e9a857832bbf7854de7f09173d5d05aee5f650bb017c30',
  impil_layout: '06a47b1b4f43a5b3b72129425b48119af2f72deebbb3963a369b5571be9c47bc',
  impil_sint: 'f01cdd0cf2b5e5804ebaeff99100bb0ecd88f676180f72642306fe145c1c999b',
};
const root = process.argv[2];
if (!root) throw Error('Supply a directory of printouts. See ECSC03.md');
// Optionally check the extracted routine against the CONVS printout.
if (process.argv[3]) {
  const conv = readFileSync(process.argv[3]);
  assert.equal(createHash('sha256').update(conv).digest('hex'),
    'e725ea87220d057835556279c7b147e6302c9e985a7523117202bed679d62d05');
  const tty = conv.toString('latin1').split('\n')
    .filter(line => /^ +(?:7[89]|8[0-9])    /.test(line))
    .map(line => line.slice(10));
  assert.equal(tty.length, 12);
  assert.equal(readFileSync('archive/late-emas/tty.imp', 'latin1'),
    tty.join('\n') + '\n%ENDOFFILE\n');
}
// The later collection repeats five members and replaces the launcher.
const collection = readFileSync(join(root,'pubimpil.txt')).toString('latin1');
assert.equal(createHash('sha256').update(collection,'latin1').digest('hex'),
  '0c3256eb1da5b302cf0226fd0a1b4e654f014a0407fcdf25ce4c85dabc8ed799');
for (const [name, hash] of Object.entries(inputs)) {
  const file = readFileSync(join(root, name+'.txt'));
  assert.equal(createHash('sha256').update(file).digest('hex'), hash, name);
  const listing = file.toString('latin1');
  if (name.startsWith('impil_') && name !== 'impil_intsys')
    assert.ok(collection.includes(listing.trim()),name);
  check(name,listing);
}
check('ECSC98 INTSYSS',collection.slice(collection.indexOf('SOURCE FILE: INTSYSS'),
  collection.indexOf('SOURCE FILE: SINTS')));

function check(name,listing) {
  const rows = sourceLines(listing);
  assert.equal(rows.at(-1).trim().toUpperCase(),name === 'impil_sint' ? '%ENDOFPROGRAM' : '%ENDOFFILE',name);
  const parm = listing.match(/^PARM.*$/m)[0];
  const options = {'PARM(OPT)':0x810000,'PARM(NOTRACE,OPT)':0x810040,'PARM: DEFAULTS':0x800000}[parm];
  assert.ok(options,name);
  const fitted = rows.map(text => {
    const excess = Math.max(0,text.length-72);
    return text.slice(Math.min(excess,text.match(/^ */)[0].length));
  });
  if (name === 'impil_layout' || name === 'impil_soap')
    assert.equal(readFileSync('archive/late-emas/'+name.slice(6)+'.imp','latin1'),
      fitted.join('\n')+'\n',name);
  const result = compileArchive(Buffer.from(fitted.join('\n')+'\n','latin1'), options);
  assert.deepEqual(sourceLines(result.log).map(s=>s.trim()), rows.map(s=>s.trim()),name);
  if (name === 'impil_intext') {
    const routine = rows.slice(rows.findIndex(s=>s.includes('%SYSTEMROUTINE DECODE')),
      rows.findIndex(s=>s.includes('%SYSTEMINTEGERFN RTINFO')));
    const local = readFileSync('docs/intexts.txt','latin1').split('\n').slice(247,377);
    const normal = lines => lines.map(l=>l.trim()).filter(l=>l && l!=='!');
    assert.deepEqual(normal(routine),normal(local),'DECODE');
  }
  const recorded = listing.match(/CODE\s+(\d+) BYTES\s+GLAP\s+(\d+)\+\s*(\d+) BYTES\s+DIAG TABLES\s+(\d+) BYTES/);
  const count = Number(listing.match(/(\d+) STATEMENTS COMPILED/)[1]);
  const [code,gla,,tables,privateData] = result.sections.map(s=>s.length);
  const now = [result.count,code,gla,privateData,tables];
  const before = [count,...recorded.slice(1).map(Number)];
  console.log(name, '9/18 minus printout', now.map((n,i)=>n-before[i]));
  assert.equal(tables,before[4]);
  assert.equal(privateData,before[3]);
}

function sourceLines(listing) {
  const rows = [];
  let next = 1;
  for (const line of listing.split('\n')) {
    const label = line.slice(0,6).trim();
    if (label === String(next)) next++;
    else if (label !== 'C') continue;
    rows.push(line.slice(10));
  }
  return rows;
}
