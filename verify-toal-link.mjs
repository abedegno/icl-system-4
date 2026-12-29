// Exercise an actual list 3 call from a temporary replacement main.
// The BCIS transcription is never patched to manufacture a reference.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {bootStudent,nextLogin} from './archive/toal78/machine.mjs';

const html=readFileSync('docs/toal78.html','utf8');
const image=JSON.parse(html.split('id="volume">')[1].split('</script>')[0]);
const s=await bootStudent(image);
const program=['%BEGIN','%DYNAMICROUTINESPEC ECHO(%STRING(63) S)',
  '%SYSTEMROUTINESPEC RIM(%INTEGER EP,%STRING(15) S)',
  '%SYSTEMROUTINESPEC SIM2(%INTEGER EP,P,M,%INTEGERNAME F)',
  '%INTEGER F','ECHO("FIRST")','ECHO("NEXT")','RIM(0,"TEST:")',
  'SIM2(0,16384,1,F)','%ENDOFPROGRAM'];
for(const line of ['NEW(CLIENT)',...program]) assert.equal(s.enter(line).prompt,'Source:');
assert.equal(s.enter('.END').message,'CLIENT saved\n');
assert.equal(s.enter('IMP(CLIENT,BCIO)').message,'Compiled BCIO\n');
assert.equal(s.enter('LINK').prompt,'LINK:');
const recipe=readFileSync('archive/toal78/relink.txt','ascii').trim().split('\n');
const output=recipe.pop();
for(const line of recipe) assert.equal(s.enter(line).prompt,line==='.END'?'OBJECT:':'LINK:');
assert.equal(s.enter(output).message,'Linked NEXTBASE\n');
assert.equal(s.enter('#SETBASE(NEXTBASE)').message,'BASEFILE SET TO NEXTBASE\n');
assert.equal(s.enter('QUIT').waiting,false);
const file=Buffer.from(s.director.read(output,true).slice(1),'base64').subarray(8);
const node=file.readUInt32BE(file.readUInt32BE(12)+12);
assert.ok(node>0);
const pattern=file.readUInt32BE(8)+node;
assert.equal(file.toString('ascii',pattern+20,pattern+25),'\x04ECHO');
const login=await nextLogin(s);
assert.equal(login.first.message,'[FIRST]\n[NEXT]\n');
assert.equal(login.first.prompt,'TEST:');
function read(at,n) {
  const bytes=Buffer.alloc(n);
  login.site.transfer(login.director.process,at,bytes);
  return bytes;
}
const address=8593408+node;
const native=read(address+4,12);
assert.notEqual(native.readUInt32BE(),address);
assert.equal(read(address+16,4).readUInt32BE(),address);
const prefix=read(2000000,16384);
let slot=0;
for(let p=prefix.readUInt32BE(208)-2000000;prefix.readUInt32BE(p);p+=24)
  if(prefix.readUInt32BE(p)===1 && prefix.readUInt32BE(p+8)===address+4)
    slot=prefix.readUInt32BE(p+4);
assert.ok(slot);
assert.deepEqual(read(slot,12),native);
// The shared file lives on the read-only channel, outside private process pages.
assert.ok(file.equals(login.site.basefile.segments[0].subarray(0,file.length)));
assert.equal(login.site.basefile.writes,0);
console.log('Interactive LINK, external first call and both private descriptors passed.');
