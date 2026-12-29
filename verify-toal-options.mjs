import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {bootStudent,nextLogin} from './archive/toal78/machine.mjs';

const html=readFileSync('docs/toal78.html','utf8');
const image=JSON.parse(html.split('id="volume">')[1].split('</script>')[0]);
// Supply nonzero answers in the missing OPT body only. Leave every
// photographed instruction and both TRACE failure paths intact.
const source=image.files.find(([name])=>name==='BCIS');
const stub='%BYTEINTEGERFN OPT(%BYTEINTEGER SH)\n %RESULT=0';
assert.ok(source[1].includes(stub));
source[1]=source[1].replace(stub,stub.replace('%RESULT=0',
  '%RESULT=1 %IF SH=18 %OR SH=22\n %RESULT=0'));
const s=await bootStudent(image);
assert.equal(s.enter('IMP(BCIS,BCIO)').message,'Compiled BCIO\n');
assert.equal(s.enter('LINK(RELINK)').message,'Linked NEXTBASE\n');
assert.equal(s.enter('#SETBASE(NEXTBASE)').message,'BASEFILE SET TO NEXTBASE\n');
assert.equal(s.enter('QUIT').waiting,false);
const t=await nextLogin(s);
// QUICK skips implicit DOTCO. An explicit dot still dispatches DOTCO.
assert.equal(t.enter('PROMPT TEST:').message,'Cannot load\n');
assert.equal(t.enter('.PROMPT TEST:').prompt,'TEST:');
assert.equal(t.enter('IMP HELLO,OBJ').message,'Compiled OBJ\n');
assert.equal(t.enter('R OBJ').message,' 55\n');
assert.equal(t.enter('QUIT').waiting,false);
console.log('OPT(18) quick dispatch and OPT(22) space syntax passed.');
