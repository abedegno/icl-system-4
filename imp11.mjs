import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { assemble } from './docs/usercode.js';
import { compileArchive, compile918, start } from './docs/imp-self.js';
import { base, gla, origin, linkObject } from './docs/imp-object.js';
import { installResolution } from './docs/imp-resolution.js';
const read = (file) => readFileSync(new URL(file, import.meta.url), 'latin1');
const digests = {
  sk11v: '98ced489e8ae8c560dcd5d955b9e68abb0232e5eccf3b6c23cff19e82bda23bd',
  rune: '91bda6902afad5902a55048a9d0d80368060e3e1759411eb23c17bae0dfac5f0',
  dbin6: 'a7d1f66bc275d30132f9c4b33444b958e98101100afe66e29f2df6d9a6603b1f',
  creadf6: '2dc77deb065fb8966d17802270a4e7f01f2dbfb78ed287994d6838ef1ffc4836',
  writer: 'da72d8e3aa653528fb8be6809d141fb72405e2de1a620c48a9fec0e7768d4eb2',
};

// Keep both repairs visible here. No host code edits the emitted tape.
function source(id) {
  const file = id === 'writer' ? 'archive/late-emas/dumpbin.imp' : 'archive/imp11/' + id + '.imp';
  const raw = read(file);
  assert.equal(createHash('sha256').update(raw, 'latin1').digest('hex'), digests[id], file);
  let s = raw.replaceAll('\r', '').replace(/\x1a$/, '').replaceAll('HALFINTEGER', 'SHORTINTEGER');
  if (id === 'writer') return s.replace('%ROUTINE DUMP BIN', '%EXTERNALROUTINE DUMP BIN') + '%ENDOFFILE\n';
  if (id === 'sk11v') {
    // At L914 CA counts bytes in BIN. K already uses the relocated address
    // at L709. Apply the same calculation to the final CT0 record only.
    s = s.replace(
      `CT0=CA
        REL(J)_LINK=CA
        REL(J)_RADDR=CA`,
      `CT0=CA-LASTCAREL+LASTRELADDR
        REL(J)_LINK=CA
        REL(J)_RADDR=CT0`,
    );
    // The compiler aliases 32-bit COT(-1:) with 16-bit SCONST(0:).
    // Compact towards lower addresses after the last use of the listing.
    s = s.replace(
      'SCONST(0)=CT0',
      `SCONST(0)=CT0
           %CYCLE N=0,1,CTN
            SCONST(N+1)<-COT(N)
           %REPEAT`,
    );
  }
  return s;
}
const stack = 400000;
function build() {
  let pc = origin,
    g = gla;
  const defs = new Map(),
    modules = [];
  for (const id of ['rune', 'sk11v', 'dbin6', 'creadf6', 'writer', 'port']) {
    const obj =
      id === 'port'
        ? compile918(read('examples/imp11/driver.imp'))
        : compileArchive(Buffer.from(source(id), 'latin1'), 0x810000);
    modules.push({ ...obj, pc, g, id });
    for (const { kind, name, offset, extra } of obj.links)
      if (kind === 11 || kind === 14) {
        assert.ok(!defs.has(name));
        defs.set(name, { pc, g, at: (kind === 11 ? pc : g) + offset, kind, extra });
      }
    const [code, data, , shared, local] = obj.sections;
    pc += code.length + shared.length;
    g += data.length + local.length;
  }
  assert.ok(pc < 3000000 && g < stack);
  return { modules, defs };
}
const port = assemble(read('examples/imp11/streams.uc')),
  support = 3500000;
const loc = (name) => support + port.symbols.get(name);
function load({ modules, defs }, command) {
  const entry = defs.get(command);
  const local = modules.map((obj) => ({
    ...obj,
    links: obj.links.filter((l) => l.kind >= 16 || l.name === 'I#PERM'),
  }));
  const { cpu, v } = start(local[0], 8388608, new Map(), stack);
  for (const obj of local.slice(1)) linkObject(cpu, obj, new Map(), stack, obj.pc, obj.g);
  for (const obj of modules)
    for (const { kind, name, offset, extra } of obj.links) {
      if (![12, 13, 15].includes(kind) || name === 'I#PERM') continue;
      const pos = obj.g + offset,
        def = defs.get(name);
      if (kind === 15) {
        assert.equal(def.kind, 14);
        // DBIN6 starts at M1-1. Its T(0) must alias SK11V's T(1).
        // Retain both April declarations, limiting source lines below 300.
        if (name === 'T') assert.deepEqual([obj.id, extra, def.extra], ['dbin6', 1204, 1200]);
        else assert.equal(extra, def.extra, name);
        v.setUint32(pos, def.at + v.getInt32(pos));
      } else {
        // Eagerly bind the two dynamic procedure requests in this fixed job.
        if (kind === 13) assert.ok(['DBIN', 'CREADF'].includes(name));
        assert.ok(def?.kind === 11 || name === 'S#IOCP', name);
        v.setUint32(pos, def?.pc ?? support);
        v.setUint32(pos + 4, def?.g ?? gla);
        v.setUint32(pos + 8, def?.at ?? loc('IOCP'));
      }
    }
  installResolution(cpu.memory.subarray(base, base + 4096), read('docs/asss.txt'), read('docs/minperms.txt'));
  cpu.pc = entry.at;
  cpu.regs[10] = entry.pc;
  cpu.regs[13] = entry.g;
  cpu.regs[15] = 40;
  return { cpu, v };
}
let image;
function run11(source, command) {
  const src = source.replaceAll('\r\n', '\n').replace(/\n?$/, '\n');
  if (src.length > 400000 || /[^ -~\n]/.test(src) || src.split('\n').some((l) => l.length > 255))
    throw Error('Use an ASCII deck with lines up to 255 characters');
  const { cpu, v } = load((image ??= build()), command),
    m = cpu.memory;
  const arg = command === 'IMP11' ? 'SOURCE,ASM,LIST' : 'SOURCE,BINARY,LIST';
  m.set([arg.length, ...Buffer.from(arg)], stack + 64);
  m.set(port.bytes, support);
  m.set(Buffer.from(src), 3000000);
  v.setUint32(loc('SRC'), 3000000);
  v.setUint32(loc('ENDSRC'), 3000000 + src.length);
  const buf = (n) => 4000000 + 200000 * n;
  const ptr = (n) => loc('FILES') + 8 * n;
  for (const n of [0, 2, 3, 5, 6, 10]) {
    v.setUint32(ptr(n), buf(n));
    v.setUint32(ptr(n) + 4, buf(n + 1));
  }
  v.setUint32(loc('CURRENT'), ptr(0));
  v.setUint32(3400, buf(0));
  v.setUint32(3404, buf(1));
  while (!cpu.done) {
    if (cpu.pc === loc('EOF')) throw Error('Unexpected EOF');
    if (cpu.pc === loc('FAIL')) throw Error('Unsupported stream request');
    if (cpu.steps > 20000000) throw Error(command + ' instruction limit');
    cpu.step();
  }
  v.setUint32(v.getUint32(loc('CURRENT')), v.getUint32(3400));
  const output = (n) => Buffer.from(m.slice(buf(n), v.getUint32(ptr(n))));
  const listing = output(5).toString('latin1'),
    summary = output(0).toString('latin1');
  const counts = summary.match(/;STMTS FAULTS\n;\s*(\d+)\s+(\d+)/);
  if (!counts || Number(counts[2])) throw Error(command + ' failed\n' + listing + summary);
  return { output, listing, steps: cpu.steps };
}

// The original RUNE entry IMP11 selects SK11V's assembly stream rather
// than the binary writer. Keep the two output formats independent.
export function assembly11(source) {
  const { output, listing, steps } = run11(source, 'IMP11');
  return { assembly: output(2).toString('latin1'), listing, steps };
}

export function compile11(source) {
  const { output, listing, steps } = run11(source, 'IMP11S');
  const tape = output(3);
  const { records, entry } = decodeTape(tape);
  return { tape, records, entry, listing, octal: output(6).toString('latin1'), steps };
}

// Check DEC absolute records separately from the emulated compiler.
// Accept the leaderless, even-addressed word records emitted by ASS11.
export function decodeTape(tape) {
  const records = [];
  for (let at = 0; at < tape.length; ) {
    if (at + 6 > tape.length || tape.readUInt16LE(at) !== 1) throw Error('Bad record header');
    const length = tape.readUInt16LE(at + 2),
      address = tape.readUInt16LE(at + 4);
    const end = at + length;
    if (length < 6 || length % 2 || address % 2 || end >= tape.length || address + length - 6 > 65536)
      throw Error('Invalid record extent');
    let sum = 0;
    for (let i = at; i <= end; i++) sum += tape[i];
    if (sum & 255) throw Error('Record checksum mismatch');
    if (length === 6) {
      if (end + 1 !== tape.length) throw Error('Data after transfer address');
      if (!records.some((r) => address >= r.address && address < r.address + r.data.length))
        throw Error('Transfer address outside loaded code');
      return { records, entry: address };
    }
    if (records.some((r) => address < r.address + r.data.length && address + length - 6 > r.address))
      throw Error('Overlapping absolute records');
    records.push({ address, data: tape.subarray(at + 6, end) });
    at = end + 1;
  }
  throw Error('Missing transfer address');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  if (args[0] === '--assembly') {
    if (args.length !== 2) throw Error('Usage: node imp11.mjs --assembly source.imp');
    process.stdout.write(assembly11(readFileSync(args[1], 'latin1')).assembly, 'latin1');
  } else {
    const [input, output] = args;
    if (!input || !output) throw Error('Usage: node imp11.mjs source.imp output.bin');
    const job = compile11(readFileSync(input, 'latin1'));
    writeFileSync(output, job.tape, { flag: 'wx' });
    process.stdout.write(job.listing + job.octal + '\n');
    console.error(
      job.tape.length +
        ' bytes, entry ' +
        job.entry.toString(8) +
        ' octal, ' +
        job.steps +
        ' System 4 instructions',
    );
  }
}
