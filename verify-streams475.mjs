import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {SharedProgram} from './docs/shared-program.js';
import {residentTerminal} from './docs/shared-run.js';

const {bci}=JSON.parse(readFileSync('docs/shared475.json'));
const site=new SharedProgram(16);
const t=residentTerminal(site,bci,'GUEST1');
await t.line(t.user);
await t.line('DEMO');
const initial=t.director.process.record;
async function probe(body,key='OUTPUT') {
  const source=`%BEGIN
%EXTERNALROUTINESPEC DEFINE(%STRING(63) S)
%INTEGER I
DEFINE("STREAM01,INPUT")
DEFINE("STREAM02,${key}")
SELECT INPUT(1)
SELECT OUTPUT(2)
${body}
%ENDOFPROGRAM
`;
  t.director.saveSource('TEST',source);
  assert.match(await t.line('IMP TEST,OBJ'),/COMPILED SUCCESSFULLY/);
  return t.line('RUN OBJ');
}
t.director.saveSource('INPUT','ABCDE  \nXYZ\n');
assert.equal(await probe(`SET MARGINS(1,2,4)
SET MARGINS(2,3,4)
PRINT SYMBOL(NEXT SYMBOL)
READ SYMBOL(I)
PRINT SYMBOL(I)
READ SYMBOL(I)
PRINT SYMBOL(I)
SELECT OUTPUT(0)
PRINT SYMBOL('T')
SELECT OUTPUT(2)
PRINT SYMBOL('Z')`),'T\n');
assert.equal(await t.line('LIST OUTPUT'),'  BB\n  C\n  Z');
assert.equal(await probe(`READ SYMBOL(I)
PRINT SYMBOL(I)
SELECT INPUT(0)
SELECT INPUT(1)
READ SYMBOL(I)
PRINT SYMBOL(I)
SELECT INPUT(0)
CLOSE STREAM(1)
SELECT INPUT(1)
READ SYMBOL(I)
PRINT SYMBOL(I)`,'REWIND'),'');
assert.equal(await t.line('LIST REWIND'),'AXA');
assert.equal(await probe('PRINT SYMBOL(88)'),'Stream error');
assert.equal(await t.line('LIST OUTPUT'),'  BB\n  C\n  Z');
for(const body of ['CLOSE STREAM(1)','CLOSE STREAM(2)','SET MARGINS(2,4,1)','SELECT INPUT(7)']) {
  assert.equal(await probe(body,'UNSAVED'),'Stream error');
  assert.ok(!t.director.files().includes('UNSAVED'));
}
t.director.write('INPUT','SA\0B  \n');
assert.equal(await probe(`READ SYMBOL(I)
PRINT SYMBOL(I)
READ SYMBOL(I)
PRINT SYMBOL(I)
READ SYMBOL(I)
PRINT SYMBOL(I)`,'TRIM'),'');
assert.equal(await t.line('LIST TRIM'),'AB\n');
assert.equal(t.director.process.record,initial);
console.log('Resident input selection, rewind, margins, NUL padding, output protection and error returns passed.');
