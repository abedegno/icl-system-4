// Run the machine-language sections of IMP 9/18 READ LINE on its own source.
// Host glue supplies the file bounds and frame. Stop before the listing logic.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { Machine } from './docs/machine.js';
import { assemble, emasOperations } from './docs/usercode.js';
export function reader(dir) {
  const read = (file) => readFileSync(join(dir, file), 'latin1');
  const source = read('imp918s.txt');
  assert.equal(
    createHash('sha256').update(source, 'latin1').digest('hex'),
    '4492a04ff9f372087fd9ed6ee7280bc7b078442cfff5adbd2eb44c08982237ce',
  );
  const lines = source.split('\n');
  const ops = emasOperations(read('asss.txt'));
  function table(first, last) {
    const values = lines
      .slice(first - 1, last)
      .join('')
      .split('=')[1]
      .replace(';', '')
      .split(',');
    return Uint8Array.from(
      values.flatMap((entry) => {
        const [, value, count] = /^(\d+)(?:\((\d+)\))?$/.exec(entry.trim());
        return Array(Number(count ?? 1)).fill(Number(value));
      }),
    );
  }
  const trtabs = table(71, 83),
    tr = table(8661, 8661);
  assert.equal(trtabs.length, 1284);
  assert.equal(tr.length, 128);
  const listing = [];
  function inline(first, last) {
    for (const raw of lines.slice(first - 1, last)) {
      const [body] = raw.split('!');
      let label = /^(\w+):/.exec(body)?.[1] ?? '';
      for (const instruction of body.replace(/^\w+:/, '').split(';')) {
        if (!instruction.trim()) continue;
        const [, op, arg] = /^\*([A-Z]+)_(.+)$/.exec(instruction.trim());
        listing.push(label + ' ' + op + ' ' + arg.replaceAll('<2>', 'REFILL').replace(/[<>]/g, ''));
        label = '';
      }
      if (label) listing.push(label + ' EQU *');
    }
  }
  inline(8671, 8680);
  inline(8682, 8785);
  const end = listing.filter((s) => !s.includes(' EQU ')).length;
  listing.push('RETURN EQU *', ' B RETURN', 'REFILL B REFILL');
  for (const name of ['LL', 'FILEPTR', 'TR', 'TLINE', 'L73', 'PAD', 'CC', 'LENGTH'])
    listing.push(name + ' DS F');
  listing.push("M127 DC F'127'", 'NP DS B', 'CHAR DS B');
  const image = assemble(listing.join('\n'), ops);
  const cpu = new Machine(image, 1024 * 1024);
  const view = new DataView(cpu.memory.buffer);
  const sym = (n) => {
    assert.ok(image.symbols.has(n), n);
    return image.symbols.get(n);
  };
  const put = (n, value) => view.setInt32(sym(n), value),
    get = (n) => view.getInt32(sym(n));
  const file = 65536,
    ptr = file + 32,
    raw = 8192,
    cc = 12288;
  cpu.memory.set(trtabs, 4096);
  cpu.memory.set(tr, 6144);
  put('TR', 6144);
  put('TLINE', raw);
  put('CC', cc);

  function readLine(line, quote = 0) {
    cpu.memory.fill(0, raw, raw + 512);
    cpu.memory.fill(0, cc, cc + 512);
    cpu.memory.set(Buffer.from(line + '\n', 'latin1'), ptr);
    put('FILEPTR', ptr);
    put('LL', line.length);
    put('LENGTH', 0);
    cpu.memory[sym('NP')] = quote ? 1 : 0;
    cpu.memory[sym('CHAR')] = quote;
    cpu.regs[5] = 4096;
    cpu.regs[6] = 0;
    cpu.pc = 0;
    const before = cpu.steps;
    while (cpu.pc !== sym('RETURN')) {
      if (cpu.pc === sym('REFILL') || cpu.steps - before > 5000) throw Error('READ LINE failed');
      cpu.step();
    }
    return cpu.memory.slice(cc + 1, cc + 1 + get('LENGTH'));
  }
  return {
    source,
    lines,
    ops,
    table,
    trtabs,
    cpu,
    view,
    sym,
    put,
    get,
    file,
    ptr,
    raw,
    cc,
    end,
    readLine,
    listing,
    tr,
  };
}
