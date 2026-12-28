import { commandStart } from './linkage.js';
// The terminal process virtual address space. One connection at segments 32–38.
// Bytes 0–8 hold the name, 9 marks a reserved slot, 10–11 point to the next
// slot, 12–13 hold the requested page count, 15 holds the type, 16 the page count and 20 the backing address.
// Two read-only backing extents above SYSGEN staging and below MINPERM.
// Late command code above the resident command cache, below SYSGEN staging.
export const interactiveAt = 12 * 65536;
export const lateAt = 15 * 65536;
export const impiAt = 1617920;
// Local read-only command module in the gap before the BCI at 2000000.
export const popAt = 30 * 65536, popSize = 16384, popSlot = 10280;
export const popEnvironment = 913408;
// Counted second export immediately before the embedded P1 loader.
export const analyserOffset = 122624;
export const catalogue = 0x20000,
  editor = 39 * 65536,
  cache = 0x18000,
  slotSize = 1024,
  count = 80,
  index = 8192,
  list = 12288,
  segment = 65536,
  windowAt = 32 * segment,
  objectAt = 46 * segment,
  namesAt = 34 * segment,
  workspaceAt = 35 * segment,
  stubAt = commandStart - 4096;
