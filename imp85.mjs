// Offline build of the seven March 1978 IMPIS members. No listing reconstruction.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { start, compileArchive, compilerTask } from './docs/imp-self.js';
import { file, base, gla } from './docs/imp-object.js';
import { buildImp8 } from './docs/imp8.js';
import { assemble, emasOperations } from './docs/usercode.js';

const read = name => readFileSync(new URL(name, import.meta.url));
export const digest = bytes => createHash('sha256').update(bytes).digest('hex');

export function marchSources() {
  const files = new Map();
  for (const line of read('impi85.sha256').toString().trimEnd().split('\n')) {
    const [hash, path] = line.split('  ');
    const bytes = read(path);
    assert.equal(digest(bytes), hash, path);
    files.set(path.split('/').pop().replace(/^impis_|\.(txt|imp)$/g, ''), bytes);
  }
  return files;
}

// Port only the later IMP dialect. Keep the original IPUT path and its
// single output record, which includes header and storage past PEND.
export function adaptAsss(bytes) {
  return Buffer.from('%TRUSTEDPROGRAM\n' + bytes.toString('latin1')
    .replaceAll('\r', '').replace(/ %alias "[^"]+"/g, '')
    .replaceAll('HALFINTEGER', 'SHORTINTEGER')
    .replace('%MONITOR %AND %STOP %UNLESS SSP=STPTR',
      '%IF SSP#STPTR %THEN %START; %MONITOR; %STOP; %FINISH'), 'latin1');
}

export function assemblePerm(src, assembler, iput = false) {
  const object = compileArchive(assembler);
  const {cpu,v} = start(object, 8388608, new Map([[iput ? 'S#IPUT' : 'S#LPUT', 1432]]));
  const listing = 6000000;
  cpu.memory.set(compilerTask().memory.subarray(base+1512,base+2048),base+1512);
  v.setUint32(gla+3072+46*4, file);
  v.setUint32(file, src.length+32);
  v.setUint32(file+4, 32);
  cpu.memory.set(src,file+32);
  v.setUint32(3404,listing+1000000);
  while (!cpu.done && cpu.steps < 9000000) {
    if (cpu.pc === base+1432) {
      const sp = cpu.regs[11], kind = v.getUint32(sp+64);
      if (kind === 1) {
        const p = v.getUint32(sp+76) - (iput ? 0 : 16);
        const length = v.getUint32(sp+68);
        assert.deepEqual([0,4,8,12].map(i=>v.getUint32(p+i)),[1528,16,1376,1464]);
        assert.equal(length,iput ? 1648 : 1360);
        const log = Buffer.from(cpu.memory.slice(listing,v.getUint32(3400))).toString('latin1');
        assert.match(log,/ASSEMBLY SUCCESSFUL/);
        return { bytes: cpu.memory.slice(p,p+1528), log, steps: cpu.steps };
      }
      assert.equal(kind,0);
      cpu.pc = base+1400; // normal OPEN
    }
    cpu.step();
  }
  throw Error('ASSS did not reach the code record');
}

// Each option follows the corresponding IMPIL listing, including
// the default options used for the October 1977 launcher.
export const options = {sint:0x810000, intsys:0x800000, intext:0x810040,
  utilit:0x810040, layout:0x810000, soap:0x810040};
export function buildMarch() {
  const files = marchSources();
  const asss = read('docs/asss.txt');
  const perm = assemblePerm(files.get('intperm'), asss);
  const reference = assemble(files.get('intperm').toString('latin1'), emasOperations(asss.toString('latin1')));
  assert.deepEqual(perm.bytes,reference.bytes.slice(0,1528));
  const objects = Object.entries(options).map(([name, flags]) => {
    const object = compileArchive(files.get(name), flags);
    return { name, object, statements: object.count, steps: object.steps };
  });
  // SOAP and LAYOUT are separate commands. They do not supply interpreter entries.
  const resident = objects.slice(0,4);
  const object = compileArchive(read('src/impi85.imp'));
  resident.push({ name:'services', object, statements:object.count, steps:object.steps });
  const build = buildImp8(files, asss.toString('latin1'), read('docs/minperms.txt').toString('latin1'),
    { objects:resident, image:{...reference, bytes:perm.bytes} });
  return {...build, commands:objects.slice(4), perm};
}
