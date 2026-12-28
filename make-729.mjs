import { installResolution } from './docs/imp-resolution.js';
import { systemCode } from './docs/system-code.js';
import { compilerExit } from './docs/compiler-port.js';
import { skimpai918 } from './docs/skimp-mk2.js';
import { installAssembler } from './729-assembly.mjs';
import { writeCategories } from './729-categories.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
import { assemble } from './docs/usercode.js';
import { compile918, compilerTask, sourceBytes } from './docs/imp-self.js';
import { placeIMP } from './docs/resident.js';

// Table 2 (hex bytes). Enforce the published budgets independently of
// the local link addresses. Missing modules contribute no executable code.
const sizes = {
  SPAM: [0xa370, 0x19c0],
  CEDRIC: [0x23c8, 0x1c18],
  PART: [0x3f88, 0x3510],
  FAST: [0x26e0, 0x1c68],
  TAPE: [0x32a8, 0xa98],
  SLOW: [0x1520, 0x8d0],
  PERM: [0x618, 0x140],
  DIRECTOR: [0x9600, 0x1c98],
  DEMONS: [0xc978, 0x1089],
};
const resident = Object.values(sizes).slice(0, 7);
const budget = resident.reduce((n, [code, data]) => n + code + data, 0);
if (budget > 224 * 1024) throw Error('Resident budget');
const page = 4096,
  offset = 0x21000,
  disk = new Uint8Array(offset + 1504 * page);
const memory = new Uint8Array(0x220000),
  words = new DataView(memory.buffer);
const source = (name) => readFileSync('docs/729' + name, 'utf8');
const put = (addr, code) => memory.set(assemble(code).bytes, addr);
const boot = new DataView(disk.buffer);
disk.set(assemble(source('ipl.uc')).bytes);
put(0x4000, source('control.uc'));
put(0x4600, source('dump.uc'));
function compile(name) {
  const obj = compile918(source(name + 's.txt'));
  const [code, gla, , shared, data] = obj.sections;
  if (code.length + shared.length > page) throw Error(name + ' exceeds one code page');
  const limit = sizes[name.toUpperCase()];
  if (limit && (code.length + shared.length > limit[0] || gla.length + data.length > limit[1]))
    throw Error(name + ' extent');
  return obj;
}
placeIMP(memory, compile('main'), 0x6000);
const gate = (address, name) => {
  const code = assemble(source(name + '.uc')).bytes;
  memory.fill(0, address + 2300, address + page);
  memory.set(code.subarray(2300), address + 2300);
};
gate(0x9000, 'main');
writeCategories(words);
for (const [name, code] of [
  ['schedule', 0x20000],
  ['storage', 0x10000],
  ['pager', 0x24000],
  ['result', 0x28000],
  ['console', 0x2c000],
  ['link', 0x33000],
]) {
  const obj = compile(name);
  // Build the resident overlays separately from the P1 virtual image.
  const temp = new Uint8Array(0x37000);
  placeIMP(temp, obj, code);
  const tail = assemble(source('dispatch.uc')).bytes;
  temp.fill(0, code + 12288 + 2300, code + 16384);
  temp.set(tail.subarray(2300), code + 12288 + 2300);
  disk.set(
    temp.subarray(code, code + 16384),
    code === 0x33000 ? offset + 166 * page : code >= 0x24000 ? offset + 150 * page + code - 0x24000 : 280 + code - 0x4000,
  );
}
for (let seg = 1; seg <= 191; seg++) words.setUint32(0x1c000 + 4 * seg, 0x19000 + 64 * seg);
words.setUint32(0x19040, 0x80000038);
words.setUint32(0x19044, 0x80001061);
words.setUint32(0x19048, 0x80002062);
const data = (site) => disk.subarray(offset + site * page, offset + (site + 1) * page);
installAssembler(data);
// The existing reconstructed SKIMP batch streams. P1 resolves the entries
// from a small export table and links both compiler objects itself.
const streams = systemCode('skimpIO');
if (streams.bytes.length > 3900) throw Error('SKIMP services overlap exports');
data(188).set(streams.bytes);
for (const [i, key] of ['DEFINE','IOCP','READ','DECKEND','DATAEND','FAIL'].entries()) {
  const entry = streams.symbols.get(key);
  if (entry === undefined) throw Error('Missing stream entry ' + key);
  boot.setUint32(offset + 188*page + 3900 + 4*i, 0x80000 + entry);
}
const grammar = readFileSync('docs/skimp/skimpps.txt');
data(189).set(grammar);
boot.setUint32(offset + 188*page + 3924,grammar.length);
// Reconstructed fixed stream job for the later Mk II compiler.
// Store the unlinked service entries and input decks. The guest binds them.
const mk = systemCode('mk2Library');
const mkAt = key => {
  const value=mk.symbols.get(key);
  if(value === undefined) throw Error('Mk II export '+key);
  return value;
};
const mkWord = (at,value) => new DataView(data(190).buffer,data(190).byteOffset).setUint32(at,value);
const counted = (at,s) => data(190).set([s.length,...Buffer.from(s)],at);
data(190).set(mk.bytes);
for(const [i,name] of ['HANOI','OUT','SKIMPPS','SKIMPPSL'].entries())
  counted(mkAt('NAME'+(i+1)),'STREAM0'+(i+1)+','+name);
for(const [i,[name,label]] of [
  ['OPENINPU','OPEN'],['S#READ','NUMBER'],['S#IOCP','IOCP'],
  ['DEFINE','DEFINE'],['SETMARGI','MARGINS'],['CLOSESTR','CLOSE']
].entries()) {
  counted(3900+16*i,name);
  mkWord(3912+16*i,524288+mkAt(label));
}
for(const [i,key] of ['ENTRY','AIREGS','EXIT'].entries()) mkWord(3996+4*i,524288+mkAt(key));
data(190)[mkAt('PHASE')]=1;
for(const [site,path,at,end] of [
  [191,'HANOI.in',3000000,'SRCEND'],[196,'grammar.txt',3100000,'GRAMEND'],
]) {
  const bytes=readFileSync('docs/skimp/mk2/'+path);
  disk.set(bytes,offset+site*page+at%page);
  mkWord(mkAt(end),at+bytes.length);
}
data(193).set(Buffer.from('3 1 3 0\n'),3200000%page);
mkWord(mkAt('ENDIN'),3200008);
let slots = 0;
function backing(site, writable = false) {
  const slot = ++slots;
  if (slot > 43) throw Error('Core capacity');
  words.setUint32(86016 + 4 * slot, site);
  words.setUint32(88064 + 4 * slot, +writable);
  return slot;
}
function map(addr, site, proc = -1, writable = false) {
  const slot = backing(site, writable);
  const index = addr >>> 10;
  if (proc < 1) words.setUint32(98304 + index, slot);
  if (addr === 0x20000) words.setUint32(98304 + 128 + proc * 4, slot);
  if (addr < 0x200000)
    for (const n of [0, 1, 2]) {
      if (proc < 0 || proc === n) boot.setUint32(offset + (100 + n * 10) * page + index, site);
    }
  data(site).set(memory.subarray(addr, addr + page));
}
const registers = [
  0x140000,
  0x600,
  0x319c4,
  ...Array(10).fill(0),
  0x200000,
  0x211000,
  0x31000,
  0x210000,
];
registers.forEach((x, i) => words.setUint32(57728 + i * 4, x));
// Two non-nested Director entries use the same private stack.
const catalogue = compile('index');
const director = compile('director');
for (const part of [director,catalogue])
  if (part.sections[1].length + part.sections[4].length > 2048) throw Error('Director GLA overlap');
for (const [unit,pc,gp,stack] of [
  ['file',0x34000,0x24400,0x25000],
  ['connect',0x35000,0x24c00,0x25000],
  ['shell',0x36000,0x27800,0x28000],
]) {
  const object = compile(unit);
  if (object.sections[1].length+object.sections[4].length > 1024) throw Error('GLA overlap');
  placeIMP(memory,object,pc,gp,stack,0x31000);
}
placeIMP(memory, catalogue, 0x33000, 0x24800, 0x25000, 0x31000);
placeIMP(memory, director, 0x30000, 0x24000, 0x25000, 0x31000);
for (let proc = 0; proc <= 2; proc++) {
  placeIMP(memory, compile(proc ? 'user' : 'demons'), 0x200000, 0x210000, 0x211000, 0x31000);
  for (const i of [0, 4, 5, 6, 7, 8]) map(0x20000 + i * page, 100 + proc * 10 + i, proc);
  if (proc < 2) map(0x200000, 720 + proc * 3, proc);
  map(0x210000, proc === 2 ? 734 : 721 + proc * 3, proc);
  map(0x211000, proc === 2 ? 735 : 722 + proc * 3, proc);
}
placeIMP(memory, compile('bci'), 0x32000, 0x27000, 0x28000, 0x31000);
for (const site of [107, 117, 127]) data(site).set(memory.subarray(0x27000, 0x28000));
map(0x32000, 132);
map(0x33000, 133);
for(let i=0;i<3;i++) map(0x34000+4096*i,134+i);
gate(0x31000, 'perm');
map(0x30000, 726);
map(0x31000, 727);
map(0x42000, 2, -1, true);
map(0x43000, 3, -1, true);
map(0x44000, 4, -1, true);
map(0x48000, 130);
map(0x49000, 131);
for (const n of [0, 1, 2]) boot.setUint32(offset + (100 + n * 10) * page + 3004, 2 + n);
const string = (addr, value) => {
  const bytes = Buffer.from(value);
  disk[addr] = bytes.length;
  disk.set(bytes, addr + 1);
};
function index(uid, name, files) {
  const at = offset + uid * page;
  string(at, name);
  // Second bitmap page, after the cyclic allocation cursors.
  string(offset + 131 * page + 1536 + uid * 16, name);
  boot.setUint16(at + 10, 224);
  boot.setUint16(at + 12, 3200);
  for (let i = 3200; i < 4092; i += 4) boot.setUint16(at + i + 2, i + 4);
  let cell = 3200,
    total = 0;
  const link = (value) => {
    const here = cell;
    cell += 4;
    boot.setUint16(at + here, value);
    boot.setUint16(at + here + 2, 0);
    return here;
  };
  for (const [file, site, length = 1, access = 0] of files) {
    let hash = 0;
    for (const c of file) hash = (hash * 31 + c.charCodeAt(0)) % 128;
    while (disk[at + 128 + hash * 24]) hash = (hash + 1) % 128;
    const d = at + 128 + hash * 24;
    string(d, file);
    disk[d + 9] = 15;
    disk[d + 10] = access;
    if (file === 'NOTICE') boot.setUint16(d + 20, link(0x8003));
    boot.setUint16(d + 18, length);
    total += length;
    if (length <= 16) boot.setUint16(d + 22, site);
    else {
      let prev = d + 22;
      for (let i = 0; i < length; i += 16) {
        const p = link(site + i);
        boot.setUint16(prev, p);
        prev = at + p + 2;
      }
    }
  }
  // Reserve the high cells of each private index for grants and extent chains.
  const end = uid >= 3 ? 3400 : 4096;
  if (cell >= end) throw Error('Secondary index full');
  boot.setUint16(at + end - 2, 0);
  boot.setUint16(at + 10, (end - cell) / 4);
  boot.setUint16(at + 12, cell);
  boot.setUint32(at + 16, total);
  string(at + 24, uid === 2 ? 'DEMONS' : 'COMMAND');
  string(at + 36, uid === 2 ? 'DEMDATA' : 'USERDATA');
}
// Prelink the surviving IMP 9/18 and terminal I/O gates offline.
const linked = compilerTask().memory;
const cv = new DataView(linked.buffer);
// The local exit packs AI2LOG72's 173,304 bytes of sections plus links.
// Raise its section limit within the existing report buffer. P2 enforces
// the actual destination length separately for each command.
cv.setUint32(compilerExit.symbols.get('MAXBODY'), 48 * page);
cv.setUint32(27648 + 46 * 4, 3000000);
cv.setUint32(27648 + 27 * 4, 0x81007c);
linked.set(assemble(' LA 0,2\n SVC 2').bytes, 1750000 + 1500);
for (const [n, p] of [0, 6, ...Array.from({ length: 27 }, (_, i) => 488 + i)].entries())
  data(740 + n).set(linked.subarray(p * page, (p + 1) * page));
for (const p of [427, 428]) data(732 + p - 427).set(linked.subarray(p * page, (p + 1) * page));
const high = linked.slice(1750000,1754096);
installResolution(high,readFileSync('docs/asss.txt','utf8'),readFileSync('docs/minperms.txt','utf8'));
for (const p of [427,428]) data(194+p-427).set(data(732+p-427));
disk.set(high,offset+194*page+1750000%page);
const app = new Uint8Array(0x110000);
placeIMP(app, compile('loader'), 0x100000);
app.fill(0, 0x103000 + 2600, 0x104000);
app.set(assemble(source('loader.uc')).bytes.subarray(2600), 0x103000 + 2600);
for (let i = 0; i < 4; i++)
  data(772 + i).set(app.subarray(0x100000 + page * i, 0x100000 + page * (i + 1)));
const low = linked.slice(0, page);
low.set(assemble(' LA 0,1\n SVC 2').bytes, 40);
new DataView(low.buffer).setUint32(3404, 6004000);
data(776).set(low);
const compilerRegs = [
  0x140000,
  0x400600,
  2000000,
  ...Array(10).fill(0),
  2000000,
  32768,
  1750000,
  24576,
];
compilerRegs.forEach((x, i) => words.setUint32(58000 + i * 4, x));
const runRegs = [
  0x4940000,
  0x400600,
  0x100000,
  ...Array(10).fill(0),
  0x100000,
  0x102000,
  0x103000,
  0x101000,
];
runRegs.forEach((x, i) => words.setUint32(58500 + i * 4, x));
const archive = readFileSync('docs/imp918s.txt');
const start = offset + 800 * page + 1728;
if (Math.ceil((1752 + archive.length) / page) !== 97) throw Error('IMP918S extent');
boot.setUint32(start, archive.length + 24);
boot.setUint32(start + 4, 24);
disk.set(archive, start + 24);
// Use the same file header and input alignment as IMP918S. Keep the
// cold build source beside the executable on the 729 volume.
const sources = ['main','schedule','storage','pager','result','console',
  'user','demons','director','bci','index','loader','link','file','connect','shell'].map((unit,i) => {
  const name = unit.slice(0,7).toUpperCase() + 'S';
  const bytes = sourceBytes(source(unit + 's.txt'));
  const site = 964 + 3*i;
  const start = offset + site*page + 1728;
  const pages = Math.ceil((1752 + bytes.length)/page);
  if (pages > 3) throw Error('Source extent ' + name);
  boot.setUint32(start, bytes.length+24);
  boot.setUint32(start+4,24);
  disk.set(bytes,start+24);
  return [name,site,pages,8];
});
// Archival inputs. Only AI918 uses the separate dialect transcription. The same file header as IMP918S precedes each.
let nextSite = 1152;
const applications = [
  ['SKIMPS', 'skimp/skimps.txt'],
  ['SKIMPAIS', 'skimp/skimpais.txt'],
  ['POP2V11S', 'ecmi05/pop2v11s.txt'],
  ['AI2LOG72', 'ecmi05/ai2log72.txt'],
  ['SINTS', 'sints-8e.txt'],
  ...Array.from('abcde', c => ['SKIMP'+c.toUpperCase()+'S','skimp/skimp'+c+'s.txt']),
  ['AI918', 'skimp/mk2/skimpai.imp'],
  ['ASSS', 'asss.txt'],
].map(([name, path]) => {
  const input = readFileSync('docs/' + path);
  const bytes = name === 'AI918' ? Buffer.from(skimpai918(input.toString())) : input;
  const pages = Math.ceil((1752 + bytes.length) / page);
  const site = nextSite;
  nextSite += pages;
  if (nextSite > 1376) throw Error('Archive overflow');
  const start = offset + site * page + 1728;
  boot.setUint32(start, bytes.length + 24);
  boot.setUint32(start + 4, 24);
  disk.set(bytes, start + 24);
  return [name, site, pages, 8];
});
index(2, 'SYSTEM', [
  ...applications,
  ...sources,
  ['IMP918S', 800, 97, 8],
  ['LOADER', 772, 5, 8],
  ['DEMONS', 720],
  ['DEMDATA', 721, 2],
  ['COMMAND', 723, 1, 8],
  ['DIRECTOR', 726, 2],
  ['NOTICE', 728],
  ['MINPERM', 732, 2, 8],
  ['IMP918', 740, 29, 8],
]);
index(3, 'GUEST1', [
  ['ARCHOBJ', 1056, 48],
  ['NEWIMP', 900, 32],
  ['USERDATA', 724, 2],
  ['NOTE', 729],
  ['OBJECT', 737],
  ['SS#LIST', 770],
]);
index(4, 'GUEST2', [
  ['ARCHOBJ', 1104, 48],
  ['NEWIMP', 932, 32],
  ['USERDATA', 734, 2],
  ['NOTE', 736],
  ['OBJECT', 738],
  ['SS#LIST', 771],
]);
string(offset + 736 * page, 'EMPTY');
for (const site of [728, 729, 730, 731, 736]) backing(site, site !== 728);
string(offset + 728 * page, 'EDINBURGH');
string(offset + 729 * page, 'EMPTY');
disk.set(Buffer.from(JSON.stringify(sizes)), 0x20400);
for (const [start, end] of [
  [0x4000, 0x10000],
  [0x14000, 0x20000],
])
  disk.set(memory.subarray(start, end), 280 + start - 0x4000);
writeFileSync('docs/emas729.rdu', disk);
