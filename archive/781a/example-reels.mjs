// Produce two demonstration reels from a clean installation, never personal discs.
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {Cold,format} from '../../docs/781a/cold.js';
import {checkpoint,recover,rescueReel} from '../../docs/781a/recovery.js';

const out=new URL('../../build/781a/example-reels/',import.meta.url);
const media=format(readFileSync(new URL('../../docs/781a/system.bin',import.meta.url)));
const m=new Cold(media);
m.lines('GUEST1','GUEST2');
m.lines('DEMO','DEMO');
for(const line of ['EDIT(S)','%BEGIN','WRITE(42,1)','%ENDOFPROGRAM','.','IMP(S,O)'])
  m.lines(line,line.replace('42','55'));
const boot=rescueReel(media),dump=checkpoint(m);
const result=recover(boot,dump);
assert.deepEqual(result.media.rdu,media.rdu);
assert.deepEqual(result.media.files,media.files);
const restored=new Cold(result.media);
restored.lines('GUEST1','GUEST2');
restored.lines('DEMO','DEMO');
assert.deepEqual(restored.lines('RUN(O)','RUN(O)'),[' 42\nCOMMAND:',' 55\nCOMMAND:']);
mkdirSync(out,{recursive:true});
for(const [name,bytes] of [['210-IPL',boot],['211-DUMP',dump]]){
  const dest=new URL(name+'.tap',out);
  writeFileSync(dest,bytes);
  console.log(dest.pathname,bytes.length);
}
console.log(result.count,'pages restored and checked');
