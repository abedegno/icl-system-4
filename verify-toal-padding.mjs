// Independent IMP 9/18 experiment. No changes to the guest volume.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

import {compilerSeed,start} from './docs/imp-self.js';
import {base,gla,file} from './docs/imp-object.js';
import {listingCall} from './docs/imp-debug.js';

const html=readFileSync('docs/toal78.html','utf8');
const image=JSON.parse(html.split('id="volume">')[1].split('</script>')[0]);
const bytes=Buffer.from(new Map(image.files).get('SRC6').slice(1),'ascii');
const {cpu,v}=start(compilerSeed(),8388608);
v.setUint32(3404,8000000);
v.setUint32(gla+3072+46*4,file);
v.setUint32(gla+3072+27*4,0x81007e);
v.setUint32(file,bytes.length+24);
v.setUint32(file+4,24);
cpu.memory.set(bytes,file+24);
const writes=[];
while(!cpu.done && cpu.pc!==base+1500 && cpu.steps<80000000) {
  if(cpu.pc===base+1512 && listingCall(cpu,v)) continue;
  if(cpu.pc===base+1400) {
    const p=cpu.regs[11]+64;
    if(v.getUint32(p)===4) writes.push([v.getUint32(p+8),v.getUint32(p+4)]);
  }
  cpu.step();
}
// PACKOBJ puts the shared symbol tables after the header and code.
// Mark every LPUT(4,...) range, including overlapping switch patches.
const code=v.getUint32(base+3072);
const length=v.getUint32(base+3084);
assert.ok(cpu.done);
assert.equal(code,29704);
assert.equal(length,688);
const written=Buffer.alloc(length);
for(const [at,n] of writes) {
  assert.ok(at+n<=length);
  written.fill(1,at,at+n);
}
const gaps=Array.from(written.keys()).filter(i=>!written[i]).map(i=>i+16+code);
assert.deepEqual(gaps,[30012,30013,30014,30015,30262,30263,30401,30402,30403]);
console.log('LPUT leaves exactly nine unwritten MOD6 symbol table bytes.');
export {gaps};
