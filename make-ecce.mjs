import { installResolution } from './docs/imp-resolution.js';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { compile918, compileArchive } from './docs/imp-self.js';
import { assemble } from './docs/usercode.js';
import { base, origin } from './docs/imp-object.js';

// Private P1 command in the space between RECODE and #BCI. Keep the
// archive intact, including the outer E, unused specs and RECAP.
export function editorBlock(at) {
  assert.equal(at, 1985024);
  const source = readFileSync('docs/edsrc21.txt');
  assert.equal(createHash('sha256').update(source).digest('hex'),
    '00931e15beb0c1856808de85ca174b301a199a3c864e8dff363b9d72bdc4fbcd');
  const modules = [compileArchive(source), compile918(readFileSync('examples/ecce-services.imp','ascii'))];
  const port = assemble(readFileSync('examples/ecce-port.uc','ascii'));
  const image = Buffer.alloc(origin-at);
  image.set(port.bytes);
  const high = new Uint8Array(4096);
  installResolution(high,readFileSync('docs/asss.txt','latin1'),readFileSync('docs/minperms.txt','latin1'));
  image.set(high.slice(112,120),48);
  image.set(high.slice(944,1320),56);
  const iocp = at + port.symbols.get('IOCP');
  image.writeUInt32BE(at + port.symbols.get('P5'),440);
  // NRES1 loads the PERM GLA from I#PERM+4. Its TRT table must be
  // private, zero-filled and disjoint from the terminal low page.
  assert.equal(port.symbols.get('P5'),892);
  assert.equal(port.symbols.get('NPT1'),456);
  const names = new Map([['S#IOCP',[base,0,iocp]],['I#PERM',[base,origin-256,base]]]);
  let next = (port.bytes.length + 7) & ~7;
  const imports = [];
  function words(pos, values) {
    assert.ok(values, 'Missing ECCE service');
    values.forEach((value,i)=>image.writeUInt32BE(value,pos+i*4));
  }
  for (const {sections:[code,data,,shared,local],links} of modules) {
    const pc = at + next;
    for (const bytes of [code,shared,data,local]) {
      image.set(bytes,next);
      next += bytes.length;
    }
    const gla = pc + code.length + shared.length;
    const areas = [pc+code.length,gla+data.length,pc,gla];
    for (const {kind,offset,name} of links) {
      const pos = gla-at+offset;
      if (kind===11) names.set(name,[pc,gla,pc+offset]);
      else if (kind===12) imports.push([pos,name]);
      else if (kind===16) words(pos,[1,32768]);
      else {
        assert.ok(areas[kind-18]);
        words(pos,[areas[kind-18]+image.readUInt32BE(pos)]);
      }
    }
  }
  for (const [pos,name] of imports) words(pos,names.get(name));
  words(32,names.get('E'));
  assert.ok(next <= image.length-256);
  return image.subarray(0,next);
}
