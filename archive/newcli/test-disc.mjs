// Exercise the actual disc embedded in the two-terminal page.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {DiscMachine} from '../toal78/disc.mjs';
const html=readFileSync('docs/libraries.html','utf8');
const encoded=html.match(/atob\('([A-Za-z0-9+/=]+)'\)/);
assert.ok(encoded,'No compressed disc in libraries.html');
const disc=gunzipSync(Buffer.from(encoded[1],'base64'));
const boot=(raw=disc)=>new DiscMachine(raw.slice(),{libraries:true});
function command(u,line,expected='') {
  const r=u.enter(line);
  assert.equal(r.waiting,line!=='QUIT',line);
  if(expected instanceof RegExp)assert.match(r.message,expected,line);
  else assert.equal(r.message,expected,line);
  return r.message;
}
function save(s,u) {
  command(u,'QUIT');
  s.close('GUEST1');
  return s.image();
}
function source(u,file,lines) {
  command(u,'NEW('+file+')');
  for(const line of lines)command(u,line);
  command(u,'.END',file+' saved\n');
}

export {boot,command,save,source};
