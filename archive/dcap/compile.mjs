import {compileArchive} from '../../docs/imp-self.js';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {residentTerminal} from '../../docs/shared-run.js';
import {StudentMachine} from '../toal78/machine.mjs';
import {mathsSource} from '../../make-maths.mjs';
import assert from 'node:assert/strict';
import {single} from './sources.mjs';
const dir='build/toal78/dcap';
mkdirSync(dir,{recursive:true});
const get=name=>single('ECSC04.'+name);
const doc=get('DCAPDOC');
writeFileSync(dir+'/IMCS',get('IMCS'));writeFileSync(dir+'/DOCTEST',doc);
const circuit=doc.slice(doc.lastIndexOf('%ELEMENTDEF INV'),doc.lastIndexOf('%ENDDEF\n%END\n')+13);
const board=doc.slice(doc.lastIndexOf('%EXTERNALREALFN DISTANCE'),doc.lastIndexOf('%ENDOFFILE')+11);
assert.ok(circuit.endsWith('%END\n')&&board.endsWith('%ENDOFFILE\n'));
writeFileSync(dir+'/DEMULT',circuit);
writeFileSync(dir+'/BOARD',board);
const {bci}=JSON.parse(readFileSync('docs/shared475.json'));
const t=residentTerminal(new StudentMachine(16,'GUEST1.TOALBASE'),bci,'GUEST1',[]);
await t.line('GUEST1');
await t.line('DEMO');
const station=process.argv.includes('--station');
for(const [id,source] of Object.entries(station?{SDVSLINK:readFileSync('archive/sdvs/service.imp','ascii')}:{PPSPOOL:readFileSync('archive/dcap/punch.imp','ascii'),DCAPA:get('DCAPAS'),GEOM:board,MATH:mathsSource(),IMCAS:get('IMCASSS'),IMCF:get('IMCFORMS'),MYLAYY:get('LAY'),LAYCOM:get('LAYCOM')})){

 if(process.argv.includes("--punch-only")&&id!=="PPSPOOL")continue;
 const result=compileArchive(Buffer.from(source,'latin1'),0x810000);
 console.log(id,result.count);
 t.director.saveObject(id,result);
 const obj=t.director.read(id,true);
 writeFileSync(dir+'/'+id,obj);
}
await t.line('LOGOFF');
