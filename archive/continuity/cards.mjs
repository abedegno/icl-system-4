import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {Cold} from '../../docs/781a/cold.js';
import {request,panel} from '../../docs/781a/unit-record.js';
import {fresh} from '../fidelity/disc.mjs';
const fragment=readFileSync('archive/continuity/mixed.cards','ascii');
assert.ok(readFileSync('archive/781a/day/CARDS.md','ascii').includes(fragment));
const rows=fragment.trimEnd().split('\n');
assert.equal(rows.length,7);
assert.ok(rows.every(r=>r.startsWith('//')&&r.length<=71));
const cards=rows.map(r=>r.padEnd(80)).join('\n')+'\n';
const [step,,,forte,input,link,end]=rows;
const [,label,proc,dd]=link.match(/DSN=\*\.(\w+)\.(\w+)\.(\w+),DISP=\(OLD,DELETE\)$/);
assert.ok(step.startsWith('//'+label+' EXEC IMP,'));
assert.equal(proc,'ONE');
assert.equal(rows[1],'//'+dd+' DD DISP=(NEW,PASS)');
assert.equal(end,'//');
assert.ok(input.startsWith('//C.SYSIN ')&&link.startsWith('//G.LINKIN '));
const m=new Cold({...fresh(),tariff:1972},()=>Date.UTC(1974,2,5,12));
function run(action,text){
 request(m,{action,text});m.run();return panel(m,action);
}
run('hold');
const dirs=()=>[2,12290,24578,40962,53250,65538].map(p=>m.media.files.get(p));
const saved=structuredClone(dirs());
const job='//GUEST6XY JOB (L=5,T=5,PA=BATCH)\n';
for(const [name,text] of [['fragment',cards],['with test JOB',job+cards],['unlabelled',job+cards.replace('//A EXEC','// EXEC')],['isolated EXEC',job+forte+'\n//SYSIN DD *\n//\n']]){
 const answer=run('read',text);
 assert.equal(answer.reply,'INVALID JOB');
 assert.equal(answer.jobs.length,0);
 assert.deepEqual(dirs(),saved);
 assert.equal(m.get(164680),name==='fragment'?1:name==='unlabelled'?3:2);
 console.log(name,answer.reply,m.get(164680));
}
