// Independent IMP 9/18 experiment. No changes to the guest volume.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

import {compilerSeed,start} from './docs/imp-self.js';
import {base,gla,file} from './docs/imp-object.js';
import {listingCall} from './docs/imp-debug.js';

const html=readFileSync('docs/toal78.html','utf8');
const image=JSON.parse(html.split('id="volume">')[1].split('</script>')[0]);
function unwritten(source,codeLength,tableLength) {
  const bytes=Buffer.from(new Map(image.files).get(source).slice(1),'ascii');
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
  assert.equal(code,codeLength);
  assert.equal(length,tableLength);
  const written=Buffer.alloc(length);
  for(const [at,n] of writes) {
    assert.ok(at+n<=length);
    written.fill(1,at,at+n);
  }
  return Array.from(written.keys()).filter(i=>!written[i]).map(i=>i+16+code);
}

const gaps=unwritten('SRC6',29704,688);
const bcisGaps=unwritten('BCIS',6464,776);
assert.deepEqual(bcisGaps,[7193,7194,7195,7205,7206,7207,7252,7253,7254,7255]);
assert.deepEqual(gaps,[30012,30013,30014,30015,30262,30263,30401,30402,30403]);
console.log('LPUT leaves exactly nine unwritten MOD6 and ten unwritten BCIS symbol table bytes.');
export {gaps,bcisGaps};
