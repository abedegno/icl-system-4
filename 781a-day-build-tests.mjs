import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {decks} from './archive/781a/day/profile.mjs';
import {Cold,format} from './docs/781a/cold.js';

test('Reject missing, empty and duplicate IMP components before compilation',()=>{
  const read=p=>readFileSync('archive/781a/cold/'+p,'ascii');
  const marker='! INCLUDE day/map.imp\n';
  for(const text of ['',marker+marker])
    assert.throws(()=>decks(p=>read(p).replace(marker,text)),/component|Incomplete/);
  assert.throws(()=>decks(p=>p.endsWith('/map.imp')?'':read(p)),/Empty component/);
});
test('Failed generation cannot replace the operator’s selected disc',()=>{
  const media=format(readFileSync('build/781a/day.bin'));
  const saved=media.rdu.slice();
  const m=new Cold(media);
  m.lines('GUEST1');
  m.lines('DEMO');
  m.operator('BUILD');
  m.lines('SYSGEN');
  media.spare[37*4096+49]=88;
  assert.match(m.lines('SYSGEN')[0],/UNRESOLVED I#PERM\nGENERATION FAILED/);
  m.lines('LOGOUT');
  assert.equal(m.operator('CHANGE'),'PACK INCOMPLETE');
  m.operator('CANCEL');
  assert.deepEqual(media.rdu,saved);
  const next=new Cold(media);
  assert.match(next.operator('STATUS'),/RDU A/);
  for(const line of ['GUEST6','DEMO','EDIT(S)','%BEGIN','WRITE(73,1)','%ENDOFPROGRAM','.','IMP(S,O)'])next.lines(line);
  assert.equal(next.lines('RUN(O)')[0],' 73\nCOMMAND:');
});
