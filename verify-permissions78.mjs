// Test the published browser pack itself, changing one right at a time.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {DiscMachine} from './archive/toal78/disc.mjs';
import {descriptor,indexPage} from './archive/toal78/index78.mjs';

const html=readFileSync('docs/toal-disc.html','utf8');
const raw=gunzipSync(Buffer.from(html.match(/atob\('(H4sI[^']+)'/)[1],'base64'));
async function login(account,owner,publicMask,dataOwner,dataPublic,allowed) {
  const pack=Buffer.from(raw);
  const code=indexPage(pack,0), data=indexPage(pack,account);
  code.set([owner,publicMask],descriptor(code,'TOALBASE')+9);
  data.set([dataOwner,dataPublic],descriptor(data,'SS#BGLA')+9);
  const site=new DiscMachine(pack);
  const user='GUEST'+(account+1);
  if(!allowed) {
    await assert.rejects(site.login(user),/Terminal system volume failed to boot/);
    return;
  }
  const t=await site.login(user);
  assert.equal(t.enter('ECHO(OK)').message,'[OK]\n');
  t.enter('QUIT');
  site.close(user);
  const saved=indexPage(site.image(),0);
  const p=descriptor(saved,'TOALBASE');
  assert.deepEqual([...saved.subarray(p+9,p+11)],[owner,publicMask]);
}
await login(1,15,8,1,0,true);
await login(1,15,1,15,0,false);
await login(1,15,7,15,0,false);
await login(0,8,0,2,0,false);
await login(0,1,0,15,0,false);
await login(0,0,8,0,1,true);
await login(0,8,0,1,0,true);
const page=indexPage(raw,0);
assert.equal(page[descriptor(page,'TOALBASE')+10],8);
console.log('Shared read, private read-write, public union and retained permissions passed.');
