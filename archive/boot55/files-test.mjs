import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Boot55} from '../../docs/781a/boot55.js';
import {format} from '../../docs/781a/cold.js';
const media=format(readFileSync('build/boot55/system.bin'));
function boot(){
 const m=new Boot55(media);
 m.lines('USER01','USER02','USER03');
 m.lines('DEMO','DEMO','DEMO');
 return m;
}
let m=boot();
const rows=Array.from({length:35},(_,i)=>String(i).padStart(3,'0')+'A'.repeat(120));
const result=rows.join('\n')+'\nCOMMAND:';
const denied='FILE NOT FOUND OR WRONG TYPE\nCOMMAND:';
const read='LIST(USER01.S)';
m.lines('EDIT(S)');
for(const line of rows)m.lines(line);
assert.equal(m.lines('.')[0],'SAVED\nCOMMAND:');
assert.equal(m.lines('LIST(S)')[0],result);
assert.equal(m.lines(null,read)[1],denied);
assert.equal(m.lines('PERMIT(S,USER02)')[0],'COMMAND:');
m=boot();
assert.deepEqual(m.lines('LIST(S)',read,read).slice(0,3),[result,result,denied]);
assert.equal(m.lines('REVOKE(S,USER02)')[0],'COMMAND:');
assert.equal(m.lines(null,read)[1],denied);
assert.equal(m.get(63348)>0,true);
console.log('Two pages, competing catalogue reads, grant, reboot, revoke');
