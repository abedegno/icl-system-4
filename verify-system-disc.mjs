// An independent check of SYSGEN's local record boundaries and the two
// channel chains. Exercise the same IPL entry that a saved terminal uses.
import assert from 'node:assert/strict';

export function checkDisc(Terminal, snapshot) {
  const files = JSON.parse(snapshot);
  const pack = files.find(([name]) => name === '#SYS');
  const bytes = Buffer.from(pack[1].slice(1), 'base64');
  assert.equal(bytes.length, 376000);
  assert.equal(bytes.readUInt32BE(0), 0x2400);
  const boot = data => new Terminal(JSON.stringify([['#SYS', 'V'+data.toString('base64')]]));
  const candidate = boot(bytes);
  assert.equal(candidate.system.systemReads.length,9);
  assert.match(candidate.system.systemReads[7], /003300/);
  assert.match(candidate.system.systemReads[8], /009000/);
  assert.ok(Buffer.from(candidate.system.systemPages).equals(bytes.subarray(4096,16384)));
  // Disable the first read data command, and then the last SDV read.
  // A fallback to the packaged Supervisor would hide either failure.
  for (const offset of [8, 24+120+48]) {
    const broken = Buffer.from(bytes);
    assert.equal(broken[offset], 0xa5);
    broken[offset] = 0xff;
    assert.throws(() => boot(broken), /Unsupported disc command/);
  }
  // The startup routine runs once, then skips the scatter on INSTALL.
  const seen = Buffer.alloc(1);
  candidate.system.transfer(candidate.director.process,4024,seen);
  assert.equal(seen[0],1);
  const extent = Buffer.alloc(211968);
  candidate.system.transfer(candidate.director.process,1754112,extent);
  assert.ok(extent.equals(bytes.subarray(-extent.length)));
  // Older images lack the RDU and keep the packaged startup path.
  assert.equal(boot(bytes.subarray(16384)).system.systemPages, undefined);
  console.log('IPL and SDV both required. Guest mounted the system extent. Version 3 still boots.');
}
