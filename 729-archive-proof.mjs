// Compare paged compilation against an independent run of the same compiler.
// No instruction patches or substitutions on the machine under test.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { System729 } from './docs/emas729.js';
import { compileArchive } from './docs/imp-self.js';
import { skimpai918 } from './docs/skimp-mk2.js';

const read = path => readFileSync(new URL('./docs/' + path, import.meta.url));
const m = new System729(read('emas729.rdu'));
m.run('', 'GUEST1', 'EMAS');
for (const [name,path] of [
  ['SKIMPS','skimp/skimps.txt'],
  ['SKIMPAIS','skimp/skimpais.txt'],
  ['POP2V11S','ecmi05/pop2v11s.txt'],
  ['AI2LOG72','ecmi05/ai2log72.txt'],
  ['SINTS','sints-8e.txt'],
  ...Array.from('abcde', c => ['SKIMP'+c.toUpperCase()+'S','skimp/skimp'+c+'s.txt']),
  ['AI918','skimp/mk2/skimpai.imp'],
]) {
  const source = read(path);
  const wanted = compileArchive(name === 'AI918' ? Buffer.from(skimpai918(source.toString())) : source);
  const output = m.run('IMP('+name+',ARCHOBJ)');
  assert.deepEqual(output,['COMPILATION SUCCESSFUL',':'],name);
  const obj = m.disc.subarray(0x21000 + 1056*4096,0x21000 + 1104*4096);
  let pos = 48;
  for (const [i,part] of wanted.sections.entries()) {
    assert.equal(obj.readUInt32BE(16+4*i),part.length);
    assert.equal(obj.compare(part,0,part.length,pos,pos+part.length),0,name+' section '+i);
    pos += part.length;
  }
  assert.equal(obj.readUInt32BE(36),wanted.links.length);
  assert.equal(obj.compare(wanted.linkRecords,0,wanted.linkRecords.length,pos,
    pos+wanted.linkRecords.length),0,name+' linkage');
  assert.equal(obj.readUInt32BE(12),pos+wanted.linkRecords.length);
  console.log(name,obj.readUInt32BE(12),'bytes,',wanted.links.length,'links');
}
