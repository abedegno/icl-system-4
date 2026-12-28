import { interactiveBlock } from "./make-interactive.mjs";
import { installResolution } from './docs/imp-resolution.js';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { compile918, compileArchive, start } from './docs/imp-self.js';
import { assemble } from './docs/usercode.js';
import { lateAt } from './docs/terminal-layout.js';
import { base, origin } from './docs/imp-object.js';

// Private P1 command in the space between RECODE and #BCI. Keep the
// archive intact, including the outer E, unused specs and RECAP.
export function editorBlock(at) {
  assert.equal(at, 1985024);
  const source = readFileSync('docs/edsrc21.txt');
  assert.equal(createHash('sha256').update(source).digest('hex'),
    '00931e15beb0c1856808de85ca174b301a199a3c864e8dff363b9d72bdc4fbcd');
  const modules = [compileArchive(source), compile918(readFileSync('examples/ecce-services.imp','ascii'))];
  for (const [name,options,digest] of [
    ['soap',0x810040,'9056fd6e5f530aa58b0655969aa52c11b9544dc12dc525e585af3fdbdf42eb29'],
    ['layout',0x810000,'e82be9e33790a9ec2d035af934522785ba650cfcff0eaf4821097de793a69b82'],
  ]) {
    const data = readFileSync('archive/late-emas/'+name+'.imp');
    assert.equal(createHash('sha256').update(data).digest('hex'),digest);
    modules.push(compileArchive(data,options));
  }
  const port = assemble(readFileSync('examples/ecce-port.uc','ascii'));
  const checker = readFileSync('archive/late-emas/check.imp');
  assert.equal(createHash('sha256').update(checker).digest('hex'),
    'dee98e2aee5ee07bbf5cdc8dd90a4f6517aeaee772e6a015caa35a8b0e3dabd7');
  modules.push(compileArchive(checker));
  const tty = readFileSync('archive/late-emas/tty.imp');
  assert.equal(createHash('sha256').update(tty).digest('hex'),
    '6890b661a1da5daf43fe26f00c55aa5904e68b659dadfdc777b4787612039f08');
  modules.push(compileArchive(tty,0x810000));
  const image = Buffer.alloc(65536);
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
  // The login low page contains Director call gates. Keep the original
  // MINPERM P4 and P14 bodies and their literals together at a private base.
  const { cpu } = start({sections:Array.from({length:5},()=>new Uint8Array()),links:[]}, 4000000);
  assert.ok(port.bytes.length < 2048);
  const editor = image.subarray(0,6000);
  editor.set(cpu.memory.slice(16, 1600),4096);
  for (const [offset,entry] of [[0,56],[32,16]]) {
    const low = 3000+offset;
    const gate = assemble(` LTR 2,2
 BCR ${offset===0?13:0},15
 STM 4,13,3272
 L 11,${low+24}
 L 12,${low+28}
 B ${entry}(12)`);
    editor.set(gate.bytes,2048+offset);
    editor.writeUInt32BE(at+6144,2048+offset+24);
    editor.writeUInt32BE(at+4096,2048+offset+28);
  }
  const store = Buffer.alloc(65536);
  store.write('LATE');
  let next = 8;
  // The local LATE envelope records whole pages of code and constants.
  // Pages straddling a GLA boundary must stay private.
  let globals = next + modules.reduce((n,m)=>n+m.sections[0].length+m.sections[3].length,0);
  const mask=(1<<(globals>>>12))-1;
  const imports = [], writable = [];
  function words(pos, values, target = store) {
    assert.ok(values, 'Missing ECCE service');
    values.forEach((value,i)=>target.writeUInt32BE(value >>> 0,pos+i*4));
  }
  for (const {sections:[code,data,,shared,local],links} of modules) {
    const pc = lateAt + next;
    for (const bytes of [code,shared]) {
      store.set(bytes,next);
      next += bytes.length;
    }
    const gla = lateAt + globals;
    for (const bytes of [data,local]) {
      store.set(bytes,globals);
      globals += bytes.length;
    }
    writable.push([gla,data.length+local.length]);
    const areas = [pc+code.length,gla+data.length,pc,gla];
    for (const {kind,offset,name} of links) {
      const pos = gla-lateAt+offset;
      if (kind===11) names.set(name,[pc,gla,pc+offset]);
      else if (kind===12) imports.push([pos,name]);
      else if (kind===13 && name==='CHERISH') continue; // unused declaration
      else if (kind===16) words(pos,[1,32768]);
      else {
        assert.ok(areas[kind-18]);
        words(pos,[areas[kind-18]+store.readUInt32BE(pos)]);
      }
    }
  }
  next=globals;
  store.writeUInt32BE(mask,4);
  const interactive=interactiveBlock(editor,names,cpu);
  for (const [pos,name] of imports) words(pos,names.get(name));
  const [code,gla,entry] = names.get('TOOLS');
  words(32,[code,gla,at + port.symbols.get('ENTER')],editor);
  words(2260,[entry],editor);
  for (const [i,[gla,n]] of writable.slice(2,5).entries()) {
    words(2304+12*i,[n,lateAt+next,gla],editor);
    store.set(store.slice(gla-lateAt,gla-lateAt+n),next);
    next += n;
  }
  assert.ok(next <= store.length);
  return {editor, interactive, supplement:[lateAt, store.subarray(0,next).toString('base64')]};
}
