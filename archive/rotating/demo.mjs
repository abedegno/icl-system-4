import {mkdtempSync,mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {DiscMachine} from './storage.mjs';
import {clock} from './machine.mjs';
import {live} from './live.mjs';
import {tapeBytes} from '../../docs/tape.js';

export async function demonstrate(replacement,{Machine=DiscMachine,media}={}){
 mkdirSync('build/rotating',{recursive:true});
 const dir=mkdtempSync('build/rotating/system-');
 console.log('Pack',dir);
 const m=new Machine(dir,clock,replacement);
 assert.match(m.operator('STATUS'),/RDU B/);
 const drives=await live(m,media,Machine!==DiscMachine);
 for(const drive of drives)writeFileSync(dir+'/'+drive.name+'.tap',tapeBytes(drive.records),{flag:'wx'});
 m.lines('LOGOUT','LOGOUT');
 assert.equal(m.operator('CLOSE'),'SYSTEM CLOSED');
 m.close();
 // Open a new processor and controller with only the on-disc payloads.
 const next=new Machine(dir,clock);
 assert.match(next.operator('STATUS'),/RDU B/);
 next.lines('GUEST1','GUEST4');
 next.lines('DEMO','DEMO');
 assert.deepEqual(next.lines('RUN(O)','RUN(O)'),[' 37\nCOMMAND:',' 61\nCOMMAND:']);
 next.lines('LOGOUT','LOGOUT');
 assert.equal(next.operator('CLOSE'),'SYSTEM CLOSED');
 next.close();
 console.log('Fresh IPL from RDU B, both stored objects ran again');
}
