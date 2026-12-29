// Cold start with an empty private directory. The only program supplied
// by the account is the selected BASEFILE, with no source or prefix.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {assemble,emasOperations} from './docs/usercode.js';
import {bootStudent,nextLogin} from './archive/toal78/machine.mjs';

const read=path=>readFileSync(path,'utf8');
const html=read('docs/toal78.html');
const image=JSON.parse(html.split('id="volume">')[1].split('</script>')[0]);
assert.equal('p1' in image,false);
assert.deepEqual(image.catalogue.map(([name])=>name),['TOALBASE']);
const file=Buffer.from(image.catalogue[0][1].slice(1),'base64').subarray(8);
const deck=read('archive/toal78/entry.uc')+read('archive/toal78/links.uc');
assert.equal(new Map(image.files).get('ENTRY'),'S'+deck);
// Independent byte comparison. Only ASSS built the installed code.
const text=deck.replace(' PRINT OFF\n','').replace('HERE START','HERE EQU *');
const entry=assemble(text,emasOperations(read('docs/asss.txt')));
assert.equal(entry.symbols.get('MAIN'),entry.bytes.length);
assert.deepEqual(file.subarray(16,16+entry.bytes.length),Buffer.from(entry.bytes));
const session=await bootStudent({...image,files:[]});
assert.deepEqual(session.site.entry,{pc:0x200010,r0:131<<16});
assert.equal(session.site.caller,190); // BCR 15,10 in the low-page gate
assert.equal(session.site.readersOf('BASEFILE'),1);
assert.equal(session.site.basefile.writes,0);
assert.match(session.enter('#LISTSFI').message,/BASE FILE: TOALBASE/);
assert.equal(session.enter('QUIT').waiting,false);
console.log(entry.bytes.length,'ASSS bytes verified. Direct login with an empty private directory passed.');

// Change only the source in a temporary volume. One extra doubleword
// before MAIN must move every IMP code origin and preserve execution.
const marker='1122334455667788';
const source=image.files.find(([name])=>name==='ENTRY');
source[1]=source[1].replace('MAIN DS 0D'," DS 0D\n DC X'"+marker+"'\nMAIN DS 0D");
const build=await bootStudent(image);
assert.equal(build.enter('IMP(BCIS,BCIO)').message,'Compiled BCIO\n');
assert.equal(build.enter('LINK(RELINK)').message,'Linked NEXTBASE\n');
assert.equal(build.enter('#SETBASE(NEXTBASE)').message,'BASEFILE SET TO NEXTBASE\n');
assert.equal(build.enter('QUIT').waiting,false);
const changed=Buffer.from(build.director.read('NEXTBASE',true).slice(1),'base64').subarray(8);
assert.equal(changed.length,file.length+8);
const pattern=file.readUInt32BE(8);
assert.equal(changed.readUInt32BE(8),pattern+8);
assert.equal(changed.indexOf(Buffer.from(marker,'hex')),16+entry.bytes.length);
assert.deepEqual(changed.subarray(24+entry.bytes.length,pattern+8),file.subarray(16+entry.bytes.length,pattern));
const login=await nextLogin(build);
assert.deepEqual(login.site.entry,{pc:0x200010,r0:131<<16});
assert.equal(login.enter('IMP(HELLO,OBJ)').message,'Compiled OBJ\n');
assert.equal(login.enter('R(OBJ)').message,' 55\n');
console.log('Guest reassembled a longer ENTRY, relocated the subsystem and ran HELLO.');
