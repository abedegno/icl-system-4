import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { assemble, emasOperations } from './docs/usercode.js';
import { Tape4, supervisorRecords } from './docs/tape.js';
import { System729 } from './docs/emas729.js';

const source = name => readFileSync(new URL('./docs/' + name + '.txt', import.meta.url), 'utf8');
const mag = source('magipls');
if (createHash('sha256').update(mag).digest('hex') !==
    '66f7f9ffb59324a0a652c207dab64178a8e0c0c04d9b76bdef55ddc34f214010')
  throw Error('Unexpected MAGIPLS listing');
const ops = emasOperations(source('asss'));
export const loader = assemble(mag, ops);
const page = 4096;
function pageCount(length) {
  const n = length / page;
  if (!Number.isInteger(n) || n < 2 || n > 4096)
    throw Error('Expected 2 to 4096 whole RDU pages');
  return n;
}

// Experimental P2 payload. R12 is the entry and R13 the second page.
// Get the tape device from the IPL switches. The selector pair 305/296
// belongs to the local 729 emulator's removable volume.
function recovery(old, pages) {
  return assemble(` USING ENTRY,12
ENTRY LH 8,2
 LA 7,READ
 ST 7,72
 BAL 10,GET
 CLC 0(24,13),IPL
 BC 7,FAIL
 ST 13,2052
 L 6,SIZE
 ST 6,2580
 LR 1,13
 LR 2,13
 AR 2,6
 ST 2,SAVED
 LA 5,16
KEEP MVC 0(256,2),0(1)
 LA 1,256(1)
 LA 2,256(2)
 BCT 5,KEEP
 LA 5,${pages - 1}
 LR 4,6
COPY BAL 10,GET
 BAL 10,PUT
 AR 4,6
 BCT 5,COPY
 MVC 2052(4),SAVED
 SR 4,4
 BAL 10,PUT
 MVI 0(13),32
 LA 7,UNLOAD
 ST 7,72
 SDV 0(8)
 BC 7,FAIL
DONE IDL 0,0
GET SDV 0(8)
 BC 7,FAIL
POLL TDV 0(8)
 BC 7,POLL
 L 3,92
 N 3,MASK
 BC 7,FAIL
 BCR 15,10
PUT ST 4,2048
 SDV 305,0
 BC 7,FAIL
WAIT SDV 296,0
 BC 2,WAIT
 BCR 8,10
FAIL IDL 0,0
 DS 0D
READ ${old ? "DC X'0500400080000018'\n DC X'0500400000001000'" : "DC X'0500400000001000'"}
UNLOAD DC X'0700400000000001'
SAVED DC F'0'
SIZE DC F'4096'
MASK DC X'067CFFFF'
IPL DC X'0000240000000000A5002400000001000000000000000000'`, ops);
}

export function recoveryRecords(volume, old = false) {
  const pages = pageCount(volume.length);
  const first = new Uint8Array(page);
  const v = new DataView(first.buffer);
  v.setUint32(0, 0x1800);
  v.setUint32(4, 64);
  v.setUint32(8, page);
  first.set(recovery(old, pages).bytes, 64);
  const records = supervisorRecords(loader, old, [first, new Uint8Array(page)]);
  for (let at = 0; at < volume.length; at += page) {
    const block = new Uint8Array(old ? 4120 : page);
    block.set(volume.subarray(at, at + page), block.length - page);
    records.push(block);
  }
  return records;
}

export function recover(records, capacity) {
  // System729 normally starts by reading disc records. Supply just an
  // empty initial chain and replace it by a hardware tape load before
  // executing any instruction. Neither drive contains the input RDU.
  const blank = new Uint8Array(pageCount(capacity) * page);
  blank.set([0xa5, 0, 0x24, 0, 0, 0, 1, 0], 8);
  const m = new System729(blank);
  const cpu = m.cpu;
  const discDevice = cpu.startDevice;
  const tape = new Tape4(cpu, records);
  tape.load();
  const tapeDevice = cpu.startDevice;
  cpu.startDevice = selector =>
    selector === tape.selector ? tapeDevice(selector) : discDevice(selector);
  for (let i = 0; i < 6000000; i++) {
    const { pc, state } = cpu;
    tape.step();
    if (cpu.pc === pc && cpu.state === state && cpu.memory[pc] === 0x80 && !tape.pending)
      return { cpu, tape, volume: m.spare };
  }
  throw Error('Tape recovery instruction limit at ' + cpu.pc.toString(16));
}
