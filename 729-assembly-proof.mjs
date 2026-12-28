// Exercise each guest assembly separately so every SYSOBJ can be inspected.
// This scratch volume never gets written back to the repository.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { System729 } from './docs/emas729.js';
import { assemble } from './docs/usercode.js';
import { installAssembler, decks } from './729-assembly.mjs';

const disc = readFileSync(new URL('./docs/emas729.rdu', import.meta.url));
const data = n => disc.subarray(0x21000 + n * 4096, 0x21000 + (n + 1) * 4096);
installAssembler(data,true);
// Give the ordinary IMP command the ASSS image instead of IMP 9/18.
// The two jobs have identical entry conventions. MAINS is our scratch input.
for (let i = 0; i < 7; i++) data(740 + i).set(data(170 + i));
const m = new System729(disc);
m.run('', 'GUEST1', 'EMAS');

function submit() {
  m.transfers.length = 0;
  const out = m.run('IMP(MAINS,SYSOBJ)');
  assert.ok(m.transfers.includes(740) && m.transfers.includes(964));
  assert.ok(m.transfers.includes(-770));
  assert.match(data(770).toString('ascii'), /EMAS ASSEMBLER  RELEASE  2  VERSION 1/);
  return out;
}

for (const [i, name] of decks.entries()) {
  data(964).set(data(180 + i));
  const out = submit();
  assert.ok(out.includes('COMPILATION SUCCESSFUL'), out.join('\n'));
  assert.ok(m.transfers.includes(-1030));
  const result = data(1030);
  const ref = assemble(readFileSync(new URL('./docs/729' + name + '.uc', import.meta.url), 'utf8')).bytes;
  const size = Math.ceil(ref.length / 8) * 8;
  assert.equal(result.readUInt32BE(12), size + 48);
  assert.equal(result.readUInt32BE(16), size);
  const padded = Buffer.alloc(size);
  padded.set(ref);
  assert.deepEqual(result.subarray(48, 48 + size), padded, name);
  console.log(name, size, 'bytes match');
}

// One invalid mnemonic must leave both sites of the previous object untouched.
const before = Buffer.concat([data(1030), data(1031)]);
data(964).set(data(180));
const at = data(964).indexOf('BALR', 1752);
assert.ok(at >= 1752);
data(964).write('BADX', at);
assert.match(submit().join('\n'), /\*ASSEMBLY FAILS/);
assert.ok(!m.transfers.includes(-1030) && !m.transfers.includes(-1031));
assert.deepEqual(Buffer.concat([data(1030), data(1031)]), before);
console.log('Invalid mnemonic rejected, previous object preserved');

// Stop a separate, untouched generation after loading ASSS. IMP 9/18
// initialises SW(0:33) from low memory before writing the defined labels.
// SW(20) and SW(21) retain bytes 42 and 43 of the compiler exit branch.
const boot = readFileSync(new URL('./docs/emas729.rdu', import.meta.url));
const guest = new System729(boot);
guest.run('', 'GUEST1', 'EMAS');
for (const step of guest.advance(1, {port:1, line:'GENERATE'})) {
  if (guest.output.includes('MAINS')) break;
}
assert.ok(guest.output.includes('MAINS'));
const site = n => 0x21000 + n * 4096;
const low = boot.subarray(site(740), site(741));
const delta = [];
for (let i = 0; i < 6 * 4096; i++) {
  const address = site(171) + i;
  if (guest.spare[address] !== disc[address]) delta.push(address - site(176));
}
assert.deepEqual(delta, [3189,3190]);
for (const offset of delta) {
  assert.equal(guest.spare[site(176)+offset],low[42+offset-3189]);
}
console.log('ASSS matches across six pages except for low-page bytes in SW(20:21)');
