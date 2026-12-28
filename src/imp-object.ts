import { Machine } from './machine.js';
import { assemble } from './usercode.js';
export const origin = 2000000,
  gla = 24576,
  frame = 32768,
  base = 1750000,
  file = 3000000;
export type ImpObject = {
  sections: Uint8Array[];
  links: { kind: number; offset: number; name: string; extra?: number }[];
};
export const unpack = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
function check(ok: boolean, name = 'object layout') {
  if (!ok) throw Error('Unsupported IMP ' + name);
}
// Load the sections written by IMP itself. Each generation receives a new
// address space. Only the EMAS entry conventions and runtime services are shared.
export function loadObject(
  m: Machine,
  overlay: { relocatedPerm20: string },
  object: ImpObject,
  services: ReadonlyMap<string, number> = new Map(),
  stack = frame,
) {
  linkObject(m, object, services, stack, origin, gla);
  const v = new DataView(m.memory.buffer);
  // Original IMP uses the PERM vectors directly. Move P20 clear of P30.
  for (const [slot, target] of [
    [16, 3032],
    [56, 3000],
    [120, 3064],
    [24, 40],
  ])
    v.setUint32(base + slot, 0x47f00000 + target);
  v.setUint32(base + 80, 0x47f0c640);
  m.memory.set(unpack(overlay.relocatedPerm20), base + 1600);
  v.setUint32(base + 20, 0x47f0c700);
  m.memory.set(assemble(' STM 11,13,3300\n BC 15,3100').bytes, base + 1792);
  // MINPERM constants D1, FLTA, UNASSGN, SIGNBIT, ONE through MINUS8.
  const constants = [
    0x41100000, 0, 0x4e000000, 0, 0x80808080, 0x80808080, 0x80000000, 1, 2, 3, 0xff000000, 255, -4,
    -8,
  ];
  constants.forEach((x, i) => v.setUint32(base + 200 + 4 * i, x));
  // Generated backward calls subtract a multiple of 4096 from R10.
  for (let i = 0; i < 64; i++) v.setUint32(base + 256 + 4 * i, i * 4096);
  // COMREG returns an address in R1. LPUT must preserve the caller's
  // live registers even when the generated STM starts above R4.
  m.memory.set(
    assemble(` ST 15,60(11)
 LR 1,0
 SLL 1,2
 LA 1,3072(1,13)
 LM 9,15,36(11)
 BCR 15,15`).bytes,
    base + 1320,
  );
  m.memory.set(
    assemble(` ST 15,60(11)
 STM 4,6,16(11)
 LM 1,4,64(11)
 BAL 15,2048(12)
 LM 4,15,16(11)
 BCR 15,15`).bytes,
    base + 1400,
  );
  v.setUint32(base + 1500, 0x80000000);
  // IOCP(5,symbol) appends one character to the same bounded listing.
  const print = assemble(` ST 15,60(11)
 LA 2,5
 CR 0,2
 BC 7,1500(12)
 L 2,3400
 C 2,3404
 BC 10,1500(12)
 STC 1,0(2)
 LA 2,1(2)
 ST 2,3400
 LM 7,15,28(11)
 BCR 15,15`);
  check(print.bytes.length <= 88);
  m.memory.set(print.bytes, base + 1512);
}

// Place another IMP object without reinstalling the common PERM vectors.
export function linkObject(
  m: Machine, object: ImpObject, services: ReadonlyMap<string, number>,
  stack: number, origin: number, gla: number,
) {
  const v = new DataView(m.memory.buffer);
  const [code, globals, , shared, privateData] = object.sections;
  check(code.length + shared.length < file - origin);
  // The compiler's built-in COMREG table occupies the next 1 KiB.
  // A caller supplying its own COMREG may place the stack above a larger GLAP.
  const localMap = !services.has('S#COMREG') && object.links.some(l => l.name === 'S#COMREG');
  check(stack >= frame && stack < base && stack % 8 === 0);
  check(globals.length + privateData.length <= (localMap ? 3072 : stack - gla));
  m.memory.set(code, origin);
  m.memory.set(shared, origin + code.length);
  m.memory.set(globals, gla);
  m.memory.set(privateData, gla + globals.length);
  const areas = new Map([
    [18, origin + code.length],
    [19, gla + globals.length],
    [20, origin],
    [21, gla],
  ]);
  const entry = new Map([
    ['S#COMREG', 1320],
    ['S#LPUT', 1400],
    ['S#IOCP', 1512],
    ['S#RECODE', 1500],
    ['I#PERM', 0],
    ...services,
  ]);
  for (const { kind, offset, name } of object.links) {
    check(offset >= 0 && offset + 4 <= globals.length);
    const at = gla + offset;
    if (kind === 12) {
      check(entry.has(name), name);
      v.setUint32(at, base);
      v.setUint32(at + 4, gla);
      v.setUint32(at + 8, base + entry.get(name)!);
    } else if (kind === 16) {
      v.setUint32(at, 1);
      v.setUint32(at + 4, 950000);
    } else {
      check(areas.has(kind));
      v.setUint32(at, v.getUint32(at) + areas.get(kind)!);
    }
  }
}
