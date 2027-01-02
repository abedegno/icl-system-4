// Local workload. Seven model days from one IPL. Keep terminal, batch,
// recovery and archive checks on the same installation until final replay.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Boot55} from '../../docs/781a/boot55.js';
import {format} from '../../docs/781a/cold.js';
import {start,finish,replay,mountArchive} from '../../docs/781a/boot55-backup.js';
const image=readFileSync('build/boot55/system.bin');
const boot=()=>new Boot55(format(image));
const m=boot(),epoch=m.drums.now,shelf=new Map();
const names=Array.from({length:55},(_,i)=>'USER'+String(i+1).padStart(2,'0'));
function send(n,text,expected){
 const replies=m.lines(...names.slice(0,n).map((name,i)=>typeof text==='function'?text(name,i):text));
 replies.slice(0,n).forEach((s,i)=>assert.match(s,expected,names[i]+' '+text+' '+s));
 return replies;
}
function login(n){
 send(n,name=>name,/PASSWORD:$/);
 send(n,'DEMO',/COMMAND:$/);
}
function shift(hour){
 const due=epoch+hour*3600e9;
 assert.ok(m.drums.now<due);
 m.waitUntil(due);
}
function last(line){return m.lines(...Array(54),line)[54]}
login(55);
for(const line of ['EDIT(T)','CONTROL','.','CHERISH(T)'])last(line);
for(const line of ['EDIT(J)','LIST(S)','IMP(S,O)','RUN(O)','.'])send(7,line,/>$|COMMAND:$/);
for(let day=1;day<=7;day++){
 const h=(day-1)*24;
 shift(h+1);
 send(55,'SPACE',/FREE PAGES\nCOMMAND:$/);
 for(const line of ['EDIT(S)','%BEGIN','WRITE('+day+',1)','%ENDOFPROGRAM','.'])send(7,line,/>$|COMMAND:$/);
 if(day===1)send(7,'CHERISH(S)',/COMMAND:$/);
 shift(h+9);
 start(m,day===1);
 assert.equal(last('LIST(T)'),'CONTROL\nCOMMAND:');
 const series=finish(m);
 assert.equal(series.length,day);
 shift(h+14);
 send(7,'DETACH(J)',/01\nCOMMAND:$/);
 send(7,'LOGOUT',/DETACHED/);
 shift(h+15);
 const t=m.drums.now;
 let peak=0;
 m.observe=()=>{peak=Math.max(peak,m.get(63364))};
 m.operator('NIGHT');
 m.observe=null;
 assert.equal(peak,6);
 assert.equal(m.get(63364),0);
 const elapsed=(m.drums.now-t)/1e9;
 shift(h+22);
 login(7);
 for(const s of send(7,'LIST(JOBOUT)',/COMMAND:$/).slice(0,7)){
  assert.ok(s.includes('WRITE('+day+',1)')&&s.endsWith(' '+day+'\nCOMMAND:'),s);
 }
 if(day===7){
  assert.match(last('ARCHIVE(T)'),/COMMAND:$/);
  const done=mountArchive(m,shelf,null);
  m.run();
  console.log(done());
  assert.match(last('FINDFILE(T)'),/TAPE/);
  assert.match(last('RESTORE(T)'),/TAPE/);
  const finishRestore=mountArchive(m,shelf,1);
  assert.match(m.lines('LIST(S)')[0],/WRITE\(7,1\)/);
  assert.match(finishRestore(),/Restored/);
  assert.equal(last('LIST(T)'),'CONTROL\nCOMMAND:');
 }
 shift(h+24);
 console.log(JSON.stringify({day,stations:55,jobs:7,peak,elapsed,steps:m.cpu.steps,pairs:series.length,archives:shelf.size}));
}
const fresh=boot();
replay(fresh,structuredClone(m.series));
fresh.lines(...names);
fresh.lines(...names.map(()=>'DEMO'));
for(const s of fresh.lines(...Array(7).fill('LIST(S)')).slice(0,7))assert.match(s,/WRITE\(7,1\)/);
assert.equal(fresh.lines(...Array(54),'LIST(T)')[54],'CONTROL\nCOMMAND:');
console.log('Seven days and 49 job outputs checked. Seven tape pairs restored on a fresh installation.');
