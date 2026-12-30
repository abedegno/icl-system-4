import {tables,body} from './archive/toal78/jiocp.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {DiscMachine,Console78} from './archive/toal78/disc.mjs';

const html=readFileSync('docs/toal-disc.html','utf8');
const pack=gunzipSync(Buffer.from(html.match(/atob\('(H4sI[^']+)'/)[1],'base64'));
async function login(bytes) {
  const machine=new DiscMachine(bytes);
  const {director,first}=await machine.login('GUEST1');
  let out='';
  const tty=new Console78(machine,director,chunk=>out+=chunk);
  tty.notice=message=>assert.fail(message);
  async function enter(line,prompt=first.prompt) {
    out='';
    const reply=await tty.enter(line);
    assert.equal(reply.prompt,prompt,line+' '+out+reply.message+' '+reply.prompt);
    return out+reply.message;
  }
  return {tty,enter};
}
const {tty,enter}=await login(pack);
async function edit(name,text,close='%C') {
  await enter('E(.N/'+name+')','EDIT\r\n>');
  await enter('G*',':');
  for(const line of text.split('\n')) await enter(line,':');
  await enter(':','>');
  return enter(close);
}
const small='%BEGIN\n%INTEGER I\nI=3\n%ENDOFPROGRAM';
assert.match(await edit('SMALL',small,'%CHECK'),/ NO FAULTS/);
await enter('E(SMALL)','EDIT\r\n>');
await enter('I/!TEST/B','>');
await enter('%C');
const revised='!TEST\n'+small+'\n';
assert.equal(await enter('LIST(SMALL)'),revised);
await enter('E(SMALL/TOALLIB)','EDIT\r\n>');
assert.match(await enter('%C'),/REFUSED/);
assert.equal(await enter('ECHO(OK)'),'[OK]\n');
await edit('KEYS',`%BEGIN
%EXTERNALROUTINESPEC PROMPT(%STRING(15) P)
%INTEGER C
PROMPT("LETTER?")
READSYMBOL(C)
PRINTSYMBOL(C)
NEWLINE
%ENDOFPROGRAM`);
assert.match(await enter('IMP(KEYS,KEYO)'),/Compiled KEYO/);
await enter('R(KEYO)','LETTER?');
assert.equal(await enter('Z'),'Z\n \n');
await edit('TXT','XYZ');
await edit('TEST',`%BEGIN
%SYSTEMROUTINESPEC SIM2(%INTEGER E,A,B,%INTEGERNAME F)
%EXTERNALROUTINESPEC DEFINE(%STRING(63) S)
%EXTERNALROUTINESPEC INPUT MARGINS(%INTEGER L,R)
%EXTERNALSTRINGFNSPEC OBEYINT
%BYTEINTEGERARRAY B(0:161)
%INTEGER F,A
A=ADDR(B(0))
DEFINE("STREAM02,TXT")
DEFINE("STREAM03,OUT")
SIM2(15,0,2,F)
SIM2(16,0,259,F)
INPUT MARGINS(1,3)
SIM2(0,A,0,F)
WRITE(F,2)
F=3
SIM2(3,A,3,F)
F=2
SIM2(2,A,0,F)
WRITE(F,2)
WRITE(B(0),2)
PRINTSTRING(OBEYINT)
SIM2(15,0,0,F)
SIM2(17,2,0,F)
SIM2(17,3,0,F)
NEWLINE
%ENDOFPROGRAM`);
assert.match(await enter('IMP(TEST,OBJ)'),/Compiled OBJ/);
assert.equal(await enter('R(OBJ)'),'  4  2 25CONTINUE\n \n');
assert.equal(await enter('LIST(OUT)'),'YZ\n');
// Same all-IMP alternatives as verify-jiocp, now using the guest SIM2 vector.
const src=`%BEGIN
%INTEGER V
%INTEGERFNSPEC IOCP(%INTEGER EP,N)
%SYSTEMROUTINESPEC SIM2(%INTEGER EP,A,B,%INTEGERNAME F)
%EXTERNALROUTINESPEC DEFINE(%STRING(63) S)
%ROUTINE SIGNAL(%INTEGER EP,WT,EXTRA,%INTEGERNAME FLAG)
 WRITE(WT,3)
 %STOP
%END
%ROUTINE JTIDY
 %STOP
%END
`+tables+`
 DEFINE("STREAM02,TXT")
 V=IOCP(8,2)
 V=IOCP(1,0)
 V=IOCP(3,V)
 V=IOCP(3,10)
`+body;
await edit('JTEST',src.replace(/;!.*/g,'').replace(/^!.+$/gm,'')
  .split('\n').map(line=>line.trim()).filter(Boolean).join('\n'));
assert.match(await enter('IMP(JTEST,JOBJ)'),/Compiled JOBJ/);
assert.equal(await enter('R(JOBJ)'),'X\n \n');
assert.equal(tty.interrupt('M'),'');
assert.ok(tty.saved);
await edit('LATER','uncommitted');
await enter('E(SMALL)','EDIT\r\n>');
await enter('I/LOST/B','>');
// Discard the live machine in mid-edit. No QUIT or DiscMachine.close.
const next=await login(tty.saved);
assert.equal(await next.enter('LIST(SMALL)'),revised);
assert.match(await next.enter('LIST(LATER)'),/not found/);
assert.equal(await next.enter('R(JOBJ)'),'X\n \n');
console.log('Disc ECCE, CHECK, SIM2, JIOCP excerpt and restart passed.');
