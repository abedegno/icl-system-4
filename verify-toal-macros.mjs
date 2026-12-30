// Supply just the missing table contents. No claim about DEF syntax.
// A replacement must terminate because the photographed loop rescans PARM.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {bootStudent,nextLogin} from './archive/toal78/machine.mjs';

const html=readFileSync('docs/toal78.html','utf8');
const image=JSON.parse(html.split('id="volume">')[1].split('</script>')[0]);
const source=image.files.find(([name])=>name==='BCIS');
assert.match(source[1],/MACTOT=0/);
source[1]=source[1].replace('MACTOT=0',`MACTOT=5
DEFS(1)="@X"
REPS(1)="@Y"
DEFS(2)="@Y"
REPS(2)="OK"
DEFS(3)="@Z"
REPS(3)="@X"
DEFS(4)="@S"
REPS(4)="HELLO"
DEFS(5)="@L"
REPS(5)="1234567890"`);
const s=await bootStudent(image);
assert.equal(s.enter('IMP(BCIS,BCIO)').message,'Compiled BCIO\n');
assert.equal(s.enter('LINK(RELINK)').message,'Linked NEXTBASE\n');
assert.equal(s.enter('#SETBASE(NEXTBASE)').message,'BASEFILE SET TO NEXTBASE\n');
assert.equal(s.enter('QUIT').waiting,false);
const t=await nextLogin(s);
assert.equal(t.enter('ECHO(@X@X)').message,'[OKOK]\n');
assert.equal(t.enter('ECHO(@Z)').message,'[@X]\n');
assert.equal(t.enter('ECHO(@S)').message,'[HELLO]\n');
assert.equal(t.enter('ECHO(@L@L@L@L@L@L@L)').message,'MACRO TOO LONG\n');
assert.equal(t.enter('ECHO(OK)').message,'[OK]\n');
assert.equal(t.enter('QUIT').waiting,false);
console.log('BCIS guest substitution, table order, repetition and length guard passed.');
