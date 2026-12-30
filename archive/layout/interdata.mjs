// Optional execution check with SIMH id16. No Interdata loader or OS is supplied.
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {dir} from './decks.mjs';

const file=readFileSync(dir+'/ICODE.bin');
assert.equal(file.readUInt32BE(),56);
assert.equal(file.readUInt16BE(18),36);
const code=file.subarray(20);
assert.equal(code.length,36);
const commands=['set cpu 716'];
for(let i=0;i<code.length;i+=2)
  commands.push('dep '+i.toString(16)+' '+code.readUInt16BE(i).toString(16));
// BAL enters the BFCR instruction just deposited at zero by the prologue.
commands.push('ex -m 0-22','dep pc 0','step 10','ex 0','ex pc','ex r13','ex 38',
  'step 2','ex psw','ex pc','exit');
const ini=dir+'/iskimp.ini';
writeFileSync(ini,commands.join('\n')+'\n');
const log=execFileSync(process.argv[2]||'id16',['-q',ini],{encoding:'utf8',timeout:20000});
console.log(log);
assert.doesNotMatch(log,/SIM-ERROR/);
assert.match(log,/^0:\s+030E\s+PC:\s+001E\s+R13:\s+0024\s+38:\s+0003/im);
assert.match(log,/^PSW:\s+8000\s+PC:\s+0024/im);
