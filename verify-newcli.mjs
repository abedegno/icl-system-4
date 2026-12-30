import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {DiscMachine,Console78} from './archive/toal78/disc.mjs';
import {compileArchive} from './docs/imp-self.js';
import {original,cards,modules} from './archive/newcli/trial.mjs';

// First measure the unported modules. Do not treat an unresolved object
// as a runnable program, or silently discard the 2900 instructions in BCI.
for(const [name,size] of Object.entries({CALLS:288,CLIS:960,GETCOMNDS:1280})){
  const o=compileArchive(Buffer.from(cards(original[name])),0x810000);
  assert.equal(o.sections[0].length,size,name);
  console.log(name,size,'bytes of code');
}
assert.throws(()=>compileArchive(Buffer.from(cards(original.BCI)),0x810000),error=>{
  assert.match(error.log,/SYNTAX.*STLN/);
  assert.match(error.log,/NAME NOT SET.*SSREASON/);
  console.log('BCI remains a fragment.',error.log.split('\n').filter(l=>l.startsWith('*')).length,'compiler faults.');
  return true;
});

async function login(bytes){
  const site=new DiscMachine(bytes);
  const {director,first}=await site.login('GUEST1');
  let text='';
  const tty=new Console78(site,director,chunk=>text+=chunk);
  async function line(input,prompt=first.prompt){
    text='';
    const r=await tty.enter(input);
    const out=text+r.message;
    assert.equal(r.prompt,prompt,input+' '+out);
    return out;
  }
  return {tty,line};
}

const html=readFileSync('docs/toal-disc.html','utf8');
const pack=gunzipSync(Buffer.from(html.match(/atob\('(H4sI[^']+)'/)[1],'base64'));
const {tty,line}=await login(pack);
const files=[];
for(const [name,source] of Object.entries(modules())){
  const obj='O'+files.length;
  await line('NEW('+name+')','Source:');
  for(const l of source.trimEnd().split('\n'))await line(l,'Source:');
  await line('.END');
  assert.equal(await line('IMP('+name+','+obj+')'),'Compiled '+obj+'\n');
  files.push(obj);
}
for(const s of ['LINK',...files])await line(s,'LINK:');
await line('.END','OBJECT:');
assert.equal(await line('NEWCLI'),'Linked NEWCLI\n');
assert.equal(tty.interrupt('M'),'');
assert.ok(tty.saved);

// Cold login proves that the five objects and linked CLI are guest files.
const {line:enter}=await login(tty.saved);
const prompt='\r\n$ ';
const command=async (s,result='')=>assert.equal(await enter(s,prompt),result,s);
await command('R(NEWCLI)');
await command('echo TEST','[TEST]\n');
await command('missing','COMMAND UNAVAILABLE\n');
await command('echo again','[AGAIN]\n');
await command('$B');
await command('ECHO(FRED)','[FRED]\n');
assert.match(await enter('#LISTSFI',prompt),/BASE FILE: TOALBASE/);
await command('.ECHO(DOT)','[DOT]\n');
await command('!ECHO(BANG)','[BANG]\n');
await command('$NOSHIFT');
await command('ECHO(Mixed)','[Mixed]\n');
await command('$NOSKIP');
await command('ECHO(A B)','[A B]\n');
assert.equal(await enter('$PROMPT(Toal>)','\r\nToal>'),'');
assert.equal(await enter('ECHO(First','Param:'),'');
assert.equal(await enter('Part)','\r\nToal>'),'[FirstPart]\n');
await enter('#RETURN');
assert.equal(await enter('ECHO(BACK)'),'[BACK]\n');
console.log('NEWCLI compiled, linked and ran from the rebooted disc. BCIS resumed.');
if(process.argv[2]==='--pack') writeFileSync(process.argv[3],tty.saved,{flag:'wx'});
