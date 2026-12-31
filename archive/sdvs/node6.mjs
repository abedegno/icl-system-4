// Offline reference for the IMP listings in NODE6.md, independent of SIMH.
// Frames are the octets passed to the line driver, before FCS and flags.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

const SARM = 0x0f, UA = 0x63, RR = 1, RNR = 5, REJ = 9;

export class Circuit {
  // Addresses are fixture inputs. The two releases source SECAD differently.
  constructor(version, address, secondary) {
    this.window = {9: 6, 12: 5}[version];
    if (!this.window || !Number.isInteger(address) || address < 0 || address > 255)
      throw RangeError('Unknown PRT release or invalid SECAD');
    this.address = address;
    this.secondary = secondary;
    this.state = secondary ? 'listen' : 'start';
    this.base = this.next = this.expected = this.badAck = 0;
    this.queue = [];
    this.busy = false;
  }

  enqueue(bytes) {
    if (this.state !== 'up' || this.queue.length >= 56) throw Error('Cannot queue output');
    this.queue.push(Buffer.from(bytes));
  }

  // One call per idle transmitter opportunity. Each return models completed TX.
  transmit() {
    const short = type => Buffer.from([this.address, type]);
    if (this.state === 'start') {
      this.state = 'waiting';
      return short(SARM);
    }
    if (this.state === 'answer') {
      this.state = 'up';
      return short(UA);
    }
    if (this.state !== 'up') return;
    const ack = this.expected << 5;
    if (this.pending === REJ || this.pending === RNR) {
      const type = this.pending;
      this.pending = type === REJ ? 'rejected' : 'delayed';
      return short(ack | type);
    }
    // Unwrapped indices keep all queued descriptors distinct across wire wraps.
    const offset = this.next - this.base;
    if (!this.busy && offset < this.window && offset < this.queue.length) {
      const control = ack | ((this.next++ & 7) << 1);
      return Buffer.concat([short(control), this.queue[offset]]);
    }
    if (this.pending === RR) {
      this.pending = undefined;
      return short(ack | RR);
    }
  }

  // Supply the result of the input buffer threshold test at the call site.
  receive(frame, scarce = false) {
    if (frame.length < 2) throw Error('Missing address or control');
    const control = frame[1] & 0xef;
    if (this.state !== 'up') {
      if (control === SARM && (this.secondary || this.address > frame[0]))
        this.state = 'answer';
      else if (control === UA && !this.secondary) this.state = 'up';
      else return;
      this.pending = RR;
      return;
    }
    if (control === SARM) return; // late SARM abort timer outside this subset
    const type = control & 15;
    let delivered;
    if (!(type & 1)) {
      if ((type >> 1) !== this.expected) {
        if (this.pending !== 'rejected') this.pending = REJ;
      } else {
        delivered = frame.subarray(2);
        this.expected = (this.expected + 1) & 7;
        this.pending = scarce ? RNR : this.pending === 'delayed' ? RR : 'delayed';
      }
    } else if (type === RR || type === RNR) this.busy = type === RNR;
    else if (type !== REJ) return;

    const count = ((control >> 5) - this.base) & 7;
    if (count > this.next - this.base) this.badAck++;
    else {
      this.queue.splice(0, count);
      this.base += count;
      if (type === REJ) this.next = this.base;
    }
    return delivered;
  }

  // Only the readiness decision when the idle RR timer expires.
  idle(scarce = false) {
    if (scarce) this.pending = RNR;
    else if (!this.pending || this.pending === 'delayed') this.pending = RR;
  }
}

// DOWN4M lines 322–362. The caller resumes after each output completion.
// Limit input to the short records we can substantiate from DVDUPY.
export function* down4m(tape) {
  let pos = 0, seq = 0;
  for (;;) {
    while (tape[pos] === 0) pos++;
    if (tape[pos] !== 1 || tape[pos+1] !== 0) throw Error('Missing DEC record');
    const size = tape.readUInt16LE(pos+2);
    if (size < 6 || size > 246 || pos+size >= tape.length) throw Error('Unsupported DEC record');
    const body = tape.subarray(pos+4,pos+size);
    yield Buffer.concat([Buffer.from([0,0,255,seq++ & 255]),body]);
    let sum = 0;
    for (let i = 0; i <= size; i++) sum += tape[pos++];
    if (sum & 255) throw Error('DEC checksum');
    if (size === 6) return;
  }
}

function verifyCircuit(version, limit) {
  const a = new Circuit(version, 9, false), b = new Circuit(version, 12, true);
  function pass(from, to, control, scarce = false) {
    const frame = from.transmit();
    assert.deepEqual([...frame.subarray(0,2)], [from.address, control]);
    return to.receive(frame, scarce);
  }
  pass(a,b,0x0f);
  pass(b,a,0x63);
  pass(a,b,1);
  pass(b,a,1);
  for (let i = 0; i < 80; i++) {
    if (i % 40 === 0) for (let j = i; j < i+40; j++) a.enqueue([j]);
    assert.deepEqual([...pass(a,b,(i & 7) << 1)], [i]);
    if (i % 2) pass(b,a,(((i+1) & 7) << 5) | 1);
    else assert.equal(b.transmit(), undefined);
  }
  assert.equal(a.queue.length, 0);
  for (let i = 0; i <= limit; i++) a.enqueue([i]);
  assert.equal(a.transmit()[1], 0); // drop frame 0
  for (let i = 1; i < limit; i++) assert.equal(pass(a,b,i<<1), undefined);
  assert.equal(a.transmit(), undefined);
  a.receive(Buffer.from([12,0xe1])); // N(R)=7 beyond sent window
  assert.equal(a.badAck, 1);
  pass(b,a,9);
  assert.deepEqual([...pass(a,b,0,true)], [0]);
  pass(b,a,0x25);
  assert.equal(a.transmit(), undefined);
  b.idle();
  const rr = b.transmit();
  assert.equal(rr[1],0x21);
  rr[1] |= 0x10; // poll bit ignored
  a.receive(rr);
  assert.deepEqual([...pass(a,b,2)], [1]);
  b.enqueue([42]);
  assert.deepEqual([...pass(b,a,0x40)], [42]); // reverse data carries N(R)=2
  assert.equal(a.queue.length, limit-1);
}

function verifyDownload() {
  const record = Buffer.from([1,0,7,0,0x34,0x12,0xab,7]);
  const end = Buffer.from([1,0,6,0,1,0,248]);
  const blocks = [...down4m(Buffer.concat([...Array(256).fill(record),end]))];
  assert.equal(blocks.length,257);
  assert.equal(blocks[255].toString('hex'),'0000ffff3412ab');
  assert.equal(blocks[256].toString('hex'),'0000ff000100');
  record[7] ^= 1;
  const broken = down4m(record);
  assert.equal(broken.next().value.toString('hex'),'0000ff003412ab');
  assert.throws(() => broken.next(), /DEC checksum/);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  verifyCircuit(9,6);
  verifyCircuit(12,5);
  verifyDownload();
  console.log('PRT9 and PRT12 startup, windows, wrap, REJ, RNR, RR and DOWN4M framing passed');
  if (process.argv[2]) {
    const frames = [...down4m(readFileSync(process.argv[2]))];
    assert.equal(frames.length,26);
    assert.equal(frames.reduce((sum,f) => sum+f.length-6,0),1290);
    assert.equal(frames.at(-1).toString('hex'),'0000ff190100');
    console.log('DVDUPY: 25 data frames, 1290 bytes, end address 1');
  }
}
