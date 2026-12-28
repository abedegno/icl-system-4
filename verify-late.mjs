// Compare archival inputs independently of the terminal build.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { compileArchive } from './docs/imp-self.js';

function load(file,hash) {
  const bytes = readFileSync(join(process.argv[2],file));
  assert.equal(createHash('sha256').update(bytes).digest('hex'),hash,file);
  return bytes.toString('latin1');
}
// Compare coefficient strings, retaining every printed digit. AROUT33S
// contains 2900 instructions, so only the data is compared.
const arout = load('arout33s.txt','bf40aa78db0786e811194a07656ade49eb738044bcb574da1b35ee7cc5f93415');
const maths = readFileSync('archive/late-emas/portenv03_maths.txt','latin1');
function constants(source,first,n) {
  return source.split('\n').slice(first-1,first-1+n)
    .map(x=>x.split(';')[0].replaceAll(' ',''));
}
for (const [a,b,n] of [[121,53,15],[232,128,1],[233,131,7],[313,211,6],[409,337,7],[416,344,16]]) {
  assert.deepEqual(constants(arout,a,n),constants(maths,b,n));
}
console.log('AROUT33S and PORTENV03 agree on 36 coefficients and 16 EXP2 entries');
const joanne = load('joannel.txt','92e87e2bfeb8159eb0f9926d2089b6953625f1d062f96ac9710cb293a7c1934e');
const confer = load('conferl.txt','7a694e322a9665b5e9f67591745a67afbd06104710c68db896f4af39ac1c9178');
const editor = load('ecces.txt','0be592e9cd9099d31c90b5ed443533a78338ebb6749a99139fdf37b0d25f9276');
const cross = load('sk11v.imp','98ced489e8ae8c560dcd5d955b9e68abb0232e5eccf3b6c23cff19e82bda23bd');
const expected = {
  OLDAML4S:1864, OLDAML5S:2413, 'ZX experiment':2334, OLDAMLS:56, DSKCLCS:1461,
  CONFER:807, DSKCLC:1461, ECCE:798, 'signed experiment':4713, 'May bounds':4713,
  'ASS11 writer':22, 'creadf6.imp':96, 'rune.imp':184, 'dbin6.imp':368, 'dumpbin.imp':4,
};
function probe(name,source,options) {
  try {
    const result=compileArchive(Buffer.from(source,'latin1'),options);
    assert.equal(result.count,expected[name],name);
    console.log(name,result.count,result.sizes.join(','),result.links.filter(x=>x.kind===12).map(x=>x.name).join(' '));
    return result;
  } catch(error) {
    if(!error.log) throw error;
    const faults=error.log.split('\n').filter(line=>/^\*.*(?:FAULT |SYNTAX   )/.test(line));
    assert.equal(faults.length,{OLDALGS:26,SK11V:38}[name],name);
    if(name==='OLDALGS') assert.ok(faults.every(line=>line.includes('FAULT 29') && line.endsWith('ZX')));
    console.log(name,faults.length,'expected diagnostics');
  }
}
for(const listing of joanne.trimStart().split(/(?=^SOURCE FILE:)/m)) {
  const name=listing.match(/^SOURCE FILE: (\S+)/)[1];
  const rows=sourceLines(listing);
  assert.match(rows.at(-1).trim(),/^%ENDOF(FILE|PROGRAM)$/);
  assert.match(listing,/^PARM\(OPT\)/m);
  const source=rows.map(s=>s.slice(Math.min(Math.max(0,s.length-72),s.match(/^ */)[0].length))).join('\n')+'\n';
  if (name.startsWith('OLD')) {
    assert.equal(readFileSync('archive/late-emas/'+name+'.imp','latin1'),source);
    const standalone=readFileSync(join(process.argv[2],name.toLowerCase()+'.txt'),'latin1');
    const compact=s=>s.replace(/[\s\0]/g,'');
    assert.equal(compact(standalone),compact(source),name);
  }
  probe(name,source,0x810000);
  if(name==="OLDALGS") probe("ZX experiment",source.replace("%CONSTSHORTINTEGER ZX","%OWNSHORTINTEGER ZX"),0x810000);
}
const alias='%CONSTSHORTINTEGER ZX\n%EXTERNALROUTINE TEST\n%SHORTINTEGERNAME X\nX==ZX\n%END\n%ENDOFFILE\n';
for (const options of [0x800000,0x810000]) {
  assert.throws(()=>compileArchive(Buffer.from(alias),options),error=>/FAULT 29.*ZX/.test(error.log));
  compileArchive(Buffer.from(alias.replace('CONST','OWN')),options);
}
assert.equal(editor,readFileSync('archive/late-emas/ecces.txt','latin1'));
const grammar=probe('CONFER',readFileSync('archive/late-emas/confers.txt','latin1'),0x800000);
const recorded=confer.match(/CODE +([0-9]+) BYTES +GLAP (\d+)\+ (\d+) BYTES +DIAG TABLES (\d+) BYTES/);
assert.match(confer,/807 STATEMENTS COMPILED/);
const [code,gla,,diag,privateData]=grammar.sizes;
assert.deepEqual([code,gla,privateData,diag],recorded.slice(1).map(Number));
probe('DSKCLC',readFileSync('archive/late-emas/dskclcs.txt','latin1'),0x810000);
const ecce=probe('ECCE',editor,0x800000);
const references = new Set(ecce.links.filter(x=>x.kind===12).map(x=>x.name));
for(const [file,hash,entries] of [
  ['savssl_serv.txt','7725a47ca23a49d1f6dceb9315d0a7f3d38b91172a5d0192332097ba44931164',
    {80:'MESSAGE',94:'CONN',156:'NEWNAME',175:'GETINFO',951:'OBEYINT'}],
  ['savssl_io.txt','34568c7643c6d7877b795fda661d4b7b11ee11e5724c3939bd7c22657b81596b',
    {718:'CREATE',825:'TRIM'}],
]) {
  const listing = load(file,hash);
  if(entries[951]) {
    const lines=listing.split('\n');
    const start=lines.findIndex(l=>l.slice(0,6).trim()==='951');
    const end=lines.findIndex(l=>l.slice(0,6).trim()==='981');
    const code=lines.slice(start,end+1).filter(l=>/^ *(?:[0-9]+|C)$/.test(l.slice(0,6))).map(l=>l.slice(10)).join('\n')+'\n';
    assert.equal(code,readFileSync('archive/late-emas/obeyint.imp','latin1'));
  }
  for(const [number,id] of Object.entries(entries)) {
    const row=listing.split('\n').find(line=>line.slice(0,6).trim()===number);
    const entry=row.slice(10).replaceAll(' ','').split('(')[0];
    assert.equal(entry,'%EXTERNAL'+(id==='OBEYINT'?'STRINGFN':'ROUTINE')+id);
    assert.ok(references.delete(id));
  }
}
console.log('ECCE references outside the seven matched entries', ...references);
const signature=s=>s.split('\n').slice(0,2).join('').replaceAll(' ','');
assert.equal(signature(cross.slice(cross.indexOf('%EXTERNAL'))).replace('%EXTERNALROUTINESPEC','%ROUTINE'),
  signature(readFileSync('archive/late-emas/dumpbin.imp','ascii')));
probe('SK11V',cross,0x810000);
const compiler=probe('signed experiment',cross.replaceAll('HALFINTEGER','SHORTINTEGER'),0x810000);
const writer=readFileSync('archive/late-emas/dumpbin.imp','ascii')
  .replace('%ROUTINE DUMP BIN','%EXTERNALROUTINE DUMP BIN').replace('HALFINTEGER','SHORTINTEGER');
const modules=[compiler,probe('ASS11 writer',writer+'%ENDOFFILE\n',0x810000)];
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
for(const [file,digest] of [
  ['creadf6.imp','2dc77deb065fb8966d17802270a4e7f01f2dbfb78ed287994d6838ef1ffc4836'],
  ['rune.imp','91bda6902afad5902a55048a9d0d80368060e3e1759411eb23c17bae0dfac5f0'],
  ['dbin6.imp','a7d1f66bc275d30132f9c4b33444b958e98101100afe66e29f2df6d9a6603b1f'],
  ['dumpbin.imp','50eb518ee6e830d322c4f9f08cc6f4e83b4df0a4e6e568b113aa1a20f2a270b6'],
]) {
  const text=load(file,digest).replaceAll('\r','').replace(/\x1a$/,'');
  const object=probe(file,text.replaceAll('HALFINTEGER','SHORTINTEGER'),0x810000);
  if(file!=='dumpbin.imp') modules.push(object);
}

// Compare the names and storage sizes, keeping dynamic requests distinct.
const links=modules.flatMap(m=>m.links);
const data=new Map(links.filter(l=>l.kind===14).map(l=>[l.name,l.extra]));
const refs=links.filter(l=>l.kind===15);
const mismatch=refs.filter(ref=>data.get(ref.name)!==ref.extra);
assert.deepEqual(mismatch.map(r=>[r.name,data.get(r.name),r.extra]),[['T',1200,1204],['T',1200,1204]]);
const may=load('may2imp11.imp','97aa94b97770bb74dfb4966878b3504c39444492df50815fd2ea1a32180ca34e');
assert.ok(may.includes('%OWNINTEGERARRAY T(0:300)'));
assert.ok(may.includes('!%EXTERNALINTEGERARRAY T(1:300)'));
const adjusted=probe('May bounds',cross.replaceAll('HALFINTEGER','SHORTINTEGER')
  .replace('%EXTERNALINTEGERARRAY T(1:300)','%EXTERNALINTEGERARRAY T(0:300)'),0x810000);
const revised=adjusted.links.find(l=>l.kind===14 && l.name==='T');
assert.equal(revised.extra,1204);
console.log('May source text bounds remove the only shared storage size discrepancy');
const exports=new Set(links.filter(l=>l.kind===11).map(l=>l.name));
const remaining=new Set(links.filter(l=>[12,13].includes(l.kind)&&!exports.has(l.name)).map(l=>l.name));
assert.deepEqual(remaining,new Set(['S#IOCP','I#PERM','DATE','TIME','CLOSESTR','SETMARGI','DEFINE','CLEAR']));
assert.deepEqual(links.filter(l=>l.kind===13).map(l=>l.name),['DBIN','CREADF']);
console.log('SK11V group still requires',...remaining);

// A complete document from a later archive. No pre-processing or truncation.
if (process.argv.includes('--layout')) {
  const {Terminal} = await import('./docs/terminal.js');
  const term = new Terminal();
  await term.line('GUEST1');
  await term.line('DEMO');
  const document = load('docum_dmphilp2.txt','c615546e95c3793e74d19800684ee835b8b4d00886010f8308e1c61eaa20b88b');
  term.director.saveSource('DOC',document);
  assert.equal(await term.line('LAYOUT DOC/OUT'),'OUT saved');
  const data=term.director.read('OUT');
  assert.equal(data[0],'S');
  const text=data.slice(1);
  assert.equal(text.length,87793);
  assert.equal(text.split('\f').length-1,58);
  assert.equal(createHash('sha256').update(text).digest('hex'),
    'db998cfe6b5b35e6319fa1845c6ab223637c8df03c9eec39fd063045ec23a9ab');
  assert.ok(text.slice(-300).replace(/\s+/g," ").includes("Burns for the encouragement and help he gave to the author."));
  console.log('DMPHILP2',document.length,text.length,'58 form feeds');
}
