import {Rotating,media,clock} from './machine.mjs';
import {startBackup,finishBackup} from '../../docs/781a/online.js';
import {request,panel} from '../../docs/781a/unit-record.js';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
if(import.meta.url===pathToFileURL(process.argv[1]).href)await live(new Rotating(media(),clock));
export async function live(m,blank=media,installed=false){
 m.lines('GUEST1','GUEST4');
 m.lines('DEMO','DEMO');
 for(const line of ['EDIT(S)','%BEGIN','WRITE(37,1)','%ENDOFPROGRAM','.','CHERISH(S)'])
  m.lines(line,line.replace('37','61'));
 for(const line of ['PERMIT(S,GUEST4)','PERMIT(S,GUEST6)'])m.lines(line);
 assert.match(m.lines(null,'LIST(GUEST1.S)')[1],/WRITE\(37,1\)/);
 request(m,{action:'hold'});
 m.run();
 request(m,{action:'read',text:"//GUEST6 JOB 'EDINBURGH'\n// EXEC IMP\n//SYSIN DD *\n%BEGIN\nWRITE(89,1)\n%ENDOFPROGRAM\n//\n"});
 m.run();
 assert.equal(panel(m,'read').jobs.length,1);
 startBackup(m,true,1,['IMP(S,O)','IMP(S,O)'],0);
 request(m,{action:'start'});
 m.run();
 const ids=new Set(m.trace.map(t=>t.id));
 console.log('Dispatches',Array.from(ids),'tape interrupts',m.channel.interrupts);
 for(const id of [1,4,7,8,9,11])assert.ok(ids.has(id),'missing '+id);
 assert.ok(m.channel.interrupts);
 assert.equal(panel(m,'start').jobs[0].rc,0);
 const drives=finishBackup(m);
 console.log('Tape records',drives.map(d=>d.records.length));
 request(m,{action:'print'});
 m.run();
 assert.match(panel(m,'print').listing,/\n 89\n/);
 assert.deepEqual(m.lines('RUN(O)','RUN(O)'),[' 37\nCOMMAND:',' 61\nCOMMAND:']);
 m.lines(null,'LOGOUT');
 m.lines(null,'GUEST6');
 m.lines(null,'DEMO');
 assert.match(m.lines(null,'LIST(GUEST1.S)')[1],/WRITE\(37,1\)/);
 console.log('Terminals 37 and 61, printed 89, both read grants verified');
 // Recover the real weekly records on blank indexes and check both grantees.
 const {recoverFiles}=await import('../../docs/781a/volumes.js');
 const Target=installed?(await import('../installation/machine.mjs')).Rotating:Rotating;
 const recovered=recoverFiles(blank(),drives.map(d=>[d.records]),1,0,Target);
 recovered.lines('GUEST4','GUEST6');
 recovered.lines('DEMO','DEMO');
 for(const text of recovered.lines('LIST(GUEST1.S)','LIST(GUEST1.S)'))assert.match(text,/WRITE\(37,1\)/);
 console.log('Weekly tape restored the source and both individual permissions');
 return drives;
}
