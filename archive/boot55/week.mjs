// Seven model days on one CPU. Preserve verified reels only when the
// installation is lost. Fresh media gets no pages from the failed machine.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Boot55} from '../../docs/781a/boot55.js';
import {format} from '../../docs/781a/cold.js';
import {start,finish,replay} from '../../docs/781a/boot55-backup.js';
const image=readFileSync('build/boot55/system.bin');
const boot=()=>new Boot55(format(image));
const m=boot(),epoch=m.drums.now;
m.lines('USER01','USER02');m.lines('DEMO','DEMO');
for(const line of ['EDIT(T)','CONTROL','.','CHERISH(T)'])m.lines(null,line);
for(let day=1;day<=7;day++){
 for(const line of ['EDIT(S)','%BEGIN','WRITE('+day+',1)','%ENDOFPROGRAM','.'])m.lines(line);
 if(day===1)m.lines('CHERISH(S)');
 m.waitUntil(epoch+(day*86400-3600)*1e9);
 start(m,day===1);
 assert.equal(m.lines('IMP(S,O)', 'LIST(T)')[1],'CONTROL\nCOMMAND:');
 const pair=finish(m).at(-1);
 assert.equal(m.lines('RUN(O)')[0],' '+day+'\nCOMMAND:');
 console.log(day,pair.map(t=>t.length),m.cpu.steps);
 m.waitUntil(epoch+day*86400e9);
}
const reels=structuredClone(m.series);
m.input(['IMP(S,O)']);
const interrupted=m.slices(100000);
assert.equal(interrupted.next().done,false);
assert.ok(m.get(65536+80)>0);
const fresh=boot();
replay(fresh,reels);
fresh.lines('USER01','USER02');fresh.lines('DEMO','DEMO');
assert.match(fresh.lines('RUN(O)')[0],/NOT FOUND/);
assert.equal(fresh.lines('IMP(S,O)','LIST(T)')[1],'CONTROL\nCOMMAND:');
assert.equal(fresh.lines('RUN(O)')[0],' 7\nCOMMAND:');
console.log('Seven days, full and six daily pairs, new IPL and restored compile verified');
