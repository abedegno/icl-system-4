import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Boot55} from '../../docs/781a/boot55.js';
import {Lines} from '../../docs/781a/boot55-lines.js';
import {format} from '../../docs/781a/cold.js';
const m=new Boot55(format(readFileSync('build/boot55/system.bin')));
m.lines('USER01','USER02');m.lines('DEMO','DEMO');
let sent=false,replied=false;
const d=new Lines(m,(_,idle)=>{
 if(!sent&&!idle){
  sent=true;
  d.receive(1,'FLIST');
  d.night=true;
 }
 if(!idle&&m.output[1]?.includes('COMMAND:')&&!m.output[0])replied=true;
});
d.receive(0,'SYSGEN');
await d.run();
assert.ok(replied);
assert.equal(m.get(55000),0);
assert.equal(m.output[0],'VERIFIED\nCOMMAND:');
console.log('Second station replied during SYSGEN');
