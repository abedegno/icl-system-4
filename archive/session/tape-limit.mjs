import {fixture} from './fixture.mjs';
import {Session,clock,media} from './target.mjs';
import {startBackup,finishBackup} from '../../docs/781a/online.js';
import {recoverFiles} from '../../docs/781a/volumes.js';
import assert from 'node:assert/strict';
for(const size of [256,255]){
 const {disc,expected}=fixture(size);
 const m=new Session(disc,clock);
 startBackup(m,true,1,[null,null],0);m.run();
 if(size===256){
  assert.throws(()=>finishBackup(m),/Tape check on MANAGR/);
  console.log('256 pages rejected before the one-byte count could wrap');
  continue;
 }
 const drives=finishBackup(m);
 console.log('Records',drives.map(d=>d.records.length));
 const next=recoverFiles(media(),drives.map(d=>[d.records]),1,0,Session);
 next.lines('GUEST1');next.lines('DEMO');
 const got=next.lines('PAGECHECK(F)')[0];
 assert.equal(got,expected);
 console.log(size,'pages recovered',got);
}
