// Independent flat-compiler control. No data is written into the guest.
import assert from 'node:assert/strict';
import {compilerSeed,start} from './docs/imp-self.js';
import {base,gla,file} from './docs/imp-object.js';
import {listingCall} from './docs/imp-debug.js';

export function coverageGaps(bytes,codeLength,tableLength,limit=80000000,observe=undefined) {
  const {cpu,v}=start(compilerSeed(),8388608);
  v.setUint32(3404,8000000);
  v.setUint32(gla+3072+46*4,file);
  v.setUint32(gla+3072+27*4,0x81007e);
  v.setUint32(file,bytes.length+24);
  v.setUint32(file+4,24);
  cpu.memory.set(bytes,file+24);
  const writes=[];
  while(!cpu.done && cpu.pc!==base+1500 && cpu.steps<limit) {
    if(cpu.pc===base+1512 && listingCall(cpu,v)) continue;
    if(cpu.pc===base+1400) {
      const p=cpu.regs[11]+64;
      if(v.getUint32(p)===4){
        const at=v.getUint32(p+8),len=v.getUint32(p+4);
        writes.push([at,len]);
        observe?.(at,len,v.getUint32(p+12));
      }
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
