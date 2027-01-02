import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {DiscMachine,Console78} from '../toal78/disc.mjs';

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
// A later editor control only. Both versions must remain accessible.
const original='%BEGIN\nWRITE(11,1)\nWRITE(11,1)\n%ENDOFPROGRAM';
await edit('OLD',original);
await enter('E(OLD/NEWER)','EDIT\r\n>');
for(const cmd of ['I/!TEMP/B','(F/11/S/37/)2']) await enter(cmd,'>');
await enter('%C');
assert.equal(await enter('LIST(OLD)'),original+'\n');
const revised=await enter('LIST(NEWER)');
assert.equal(revised,'!TEMP\n'+original.replaceAll('11','37')+'\n');
assert.match(await enter('IMP(NEWER,OBJ)'),/Compiled OBJ/);
const output=await enter('R(OBJ)');
assert.equal(output,' 37 37\n \n');
console.log(JSON.stringify({revised,output}));
