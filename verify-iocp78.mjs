// Compile ordinary IMP. No local IOCP declarations, stream stubs or
// host calls into the guest. Count instruction fetches at the actual
// resident entry, including when MINPERM converts a number to text.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {DiscMachine,Console78} from './archive/toal78/disc.mjs';
const html=readFileSync('docs/toal-disc.html','utf8');
const pack=gunzipSync(Buffer.from(html.match(/atob\('(H4sI[^']+)'/)[1],'base64'));
const site=new DiscMachine(pack);
const {director,first}=await site.login('GUEST1');
let text='',calls=0;
const visited=new Set(),selections=new Set();
const tty=new Console78(site,director,chunk=>text+=chunk);
const entry=pack.readUInt32BE(96*65536+264+8);
const runner=pack.readUInt32BE(96*65536+264+24+8);
director.process.trace=pc=>{
  if(pc===entry) {
    calls++;
    const [ep,n]=site.cpu.regs;
    visited.add(ep);
    if(ep===8 || ep===9) selections.add(ep+'/'+n);
  }
  if(pc===runner) visited.add('R');
};
async function line(input,prompt=first.prompt) {
  text='';
  const reply=await tty.enter(input);
  assert.equal(reply.prompt,prompt,input+' '+reply.prompt+' '+text+reply.message);
  return text+reply.message;
}
async function compile(name,src) {
  await line('NEW('+name+')','Source:');
  for(const s of ['%BEGIN',...src.split('\n'),'%ENDOFPROGRAM']) await line(s,'Source:');
  await line('.END');
  assert.equal(await line('IMP('+name+','+name+'O)'),'Compiled '+name+'O\n');
}
await compile('MIX',`PRINTSTRING("ABC")
WRITE(123,3)
PRINTSYMBOL('X')
NEWLINE
%PRINTTEXT 'END'`);
// IOS CLOSE OUTPUT issues NEWLINE for a teletype. The blank
// record is a space followed by LF in this SIM2 reconstruction.
for(let i=0;i<2;i++) {
  calls=0;
  assert.equal(await line('R(MIXO)'),'ABC 123X\nEND\n \n');
  assert.ok(calls>=5,'Missing IOCP calls '+calls);
  assert.equal(await line('ECHO(OK)'),'[OK]\n');
}
// Leave unread characters behind. A second activation must neither
// consume the old tail nor repeat output buffered by the first one.
await compile('STATE',`%INTEGER X
X=NEXTSYMBOL
PRINTSYMBOL(X)
READSYMBOL(X)
PRINTSYMBOL(X)
SPACES(2)
PRINTSTRING("ABC")`);
for(const [input,output] of [['QZ','QQ'],['YX','YY']]) {
  await line('R(STATEO)','DATA:');
  assert.equal(await line(input),output+'  ABC\n \n');
}
await compile('NUMS',`%INTEGER N,C
READ(N)
READSYMBOL(C)
PRINTSTRING("N=")
WRITE(N,1)
PRINTSYMBOL(C)
NEWLINE`);
await line('R(NUMSO)','DATA:');
assert.equal(await line('-42!'),'N=-42!\n \n');
await line('NEW(DATA)','Source:');
await line('ABCDEFGHI','Source:');
await line('.END');
await compile('ORD',`%EXTERNALROUTINESPEC DEFINE(%STRING(63) S)
%EXTERNALROUTINESPEC INPUT MARGINS(%INTEGER L,R)
%INTEGER I,C
DEFINE("STREAM02,DATA")
DEFINE("STREAM03,RESULT")
SELECT INPUT(2)
INPUT MARGINS(2,4)
SELECT OUTPUT(3)
%CYCLE I=1,1,4
READSYMBOL(C)
PRINTSYMBOL(C)
%REPEAT
SELECT OUTPUT(0)
PRINTSTRING("OK")
NEWLINE`);
assert.equal(await line('R(ORDO)'),'OK\n \n');
assert.equal(await line('LIST(RESULT)'),'BCD\n');
for(const ep of ['R',1,2,3,5,7,8,9,12]) assert.ok(visited.has(ep),'Missing entry '+ep);
assert.match(await line('R(MISSING)'),/IN R\(MISSING/);
assert.equal(await line('ECHO(AFTER)'),'[AFTER]\n');
// ECCE uses raw characters. Trace the resident IOCP separately from
// the command interpreter's own input and the editor's file services.
visited.clear();
await line('E(.N/FIRST)','EDIT\r\n>');
await line('G*',':');
await line('Ab',':');
await line(':','>');
await line('%C');
for(const ep of [4,18]) assert.ok(visited.has(ep),'ECCE missing IOCP '+ep);
await line('NEW(SECOND)','Source:');
await line('Cd','Source:');
await line('.END');
await compile('COPY',`%INTEGER I,C
%CYCLE I=1,1,6
READSYMBOL(C)
PRINTSYMBOL(C)
%REPEAT`);
selections.clear();
// IOS allocates SM#1 before MAKE INPUT discovers a missing name.
assert.match(await line('R(COPYO(ABSENT/OUT))'),/IN MAKE INPUT/);
assert.equal(await line('R(COPYO(FIRST+SECOND/OUT))'),'');
assert.ok(selections.has('8/1') && selections.has('9/21'));
assert.equal(await line('LIST(OUT)'),'Ab\nCd\n');
assert.match(await line('R(COPYO(FIRST/OUT))'),/OUTPUT EXISTS/);
assert.equal(await line('LIST(OUT)'),'Ab\nCd\n');
assert.match(await line('R(COPYO(FIRST+FIRST/TT))'),/CHECK STREAMS/);
assert.match(await line('R(COPYO(MIXO/TT))'),/NOT A TEXT FILE/);
assert.equal(await line('R(COPYO(FIRST+SECOND/.NULL))'),'');
assert.equal(await line('R(COPYO(FIRST+SECOND/TT))'),'Ab\nCd\n \n');
await line('R(COPYO(TT/TYPED))','DATA:');
await line('Ef','DATA:');
assert.equal(await line('Gh'),'');
assert.equal(await line('LIST(TYPED)'),'Ef\nGh\n');
for(const pair of ['8/51','9/52','9/53','9/19'])
  assert.ok(selections.has(pair),'Missing physical stream '+pair);
await compile('DEC',`%REAL X
%INTEGER C
READ(X)
READSYMBOL(C)
PRINT(X,3,2)
PRINTSYMBOL(C)
NEWLINE`);
for(const [input,value] of [['-12.25',' -12.25'],['.5','   0.50'],
    ['1.25@1','  12.50'],['25@-1','   2.50'],['1@-99','   0.00']]) {
  await line('R(DECO)','DATA:');
  assert.equal(await line(input+'!'),value+'!\n \n');
}
assert.equal(await line('ECHO(AFTER)'),'[AFTER]\n');
// Restart from a checkpoint with no previous Director or open windows.
assert.equal(tty.interrupt('M'),'');
assert.ok(tty.saved);
const recovered=new DiscMachine(tty.saved);
const guest=await recovered.login('GUEST1');
assert.equal(guest.enter('LIST(OUT)').message,'Ab\nCd\n');
assert.equal(guest.enter('LIST(TYPED)').message,'Ef\nGh\n');
console.log('Resident IOCP passed ECCE, numeric I/O, stream selection, chaining and redirection.');
