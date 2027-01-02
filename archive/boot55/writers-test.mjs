import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {format} from '../../docs/781a/cold.js';
import {Boot55} from '../../docs/781a/boot55.js';
import {start,finish,replay} from '../../docs/781a/boot55-backup.js';
const fresh=()=>new Boot55(format(readFileSync('build/boot55/system.bin')));
function login(m){
 m.lines('USER01','USER02');m.lines('DEMO','DEMO');
}
const m=fresh();
login(m);
for(const s of ['EDIT(S)','OLD','.','PERMIT(S,USER02)','CHERISH(S)','EDIT(S)','CHANGED'])m.lines(s);
assert.match(m.lines(null,'LIST(USER01.S)')[1],/NOT FOUND/);
start(m,true);
m.run();
const tapes=finish(m);
const first=fresh();
replay(first,tapes);
login(first);
assert.match(first.lines('LIST(S)')[0],/NOT FOUND/);
assert.match(m.lines('.')[0],/SAVED/);
start(m,false);
m.run();
const recovered=fresh();
replay(recovered,finish(m));
login(recovered);
assert.equal(recovered.lines(null,'LIST(USER01.S)')[1],'CHANGED\nCOMMAND:');
console.log('Weekly skipped open writer, daily recovered replacement and permission');
