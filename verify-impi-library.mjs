// Offline evidence only. No 1980 code is installed on the March terminal.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {buildMarch, digest} from './imp85.mjs';
import {compileArchive, start} from './docs/imp-self.js';
import {impiRuntime} from './docs/impi-runtime.js';
import {imp8Session} from './docs/imp8.js';
import {linkObject, gla, origin, frame, base} from './docs/imp-object.js';

const build = buildMarch();
const launcher = build.objects.find(u=>u.name==='intsys').object;
function source(name,hash) {
  const bytes = readFileSync('archive/ecsc98-1980/'+name+'.imp');
  assert.equal(digest(bytes),hash);
  return bytes;
}
const sources = {
  servb:source('servb','de4a410df5f4463be4153967e5138fa389135b4927be6cff292fcd5a5662c2c8'),
  io:source('io','eb3ff685ab162d8d8c1a54ec3c0bc35f6d55741f5e5ef857277ce4b42def1de4'),
};
const servb = compileArchive(sources.servb,0x810000);
const io = compileArchive(sources.io,0x810000);
function offset(o,kind,name) {
  const links = o.links.filter(l=>l.kind===kind && l.name===name);
  assert.equal(links.length,1,name);
  return links[0].offset;
}
const pub = Buffer.from(io.sections[1]).readUInt32BE(offset(io,14,'PUBADDR'));
assert.equal(pub,0x1220);

// The small offline linker handles static references and relocation records.
// Bind only the data actually used here. Stop at the dynamic RUN boundary.
function local(o) {
  return {...o,links:o.links.filter(l=>![11,14,15].includes(l.kind))
    .map(l=>l.kind===13 ? {...l,kind:12} : l)};
}
function bindings(o) {
  const map = new Map();
  for (const {kind,name} of o.links)
    if ([12,13].includes(kind) && name!=='I#PERM') map.set(name,1500);
  return map;
}
function exercise(entry,letter,weight) {
  const services = bindings(servb);
  services.set('SSINFO',1504);
  services.set('S#SIGNAL',1508);
  const {cpu,v} = start(local(servb),8388608,services);
  const put = (at,s)=>cpu.memory.set([s.length,...Buffer.from(s)],at);
  const get = at=>Buffer.from(cpu.memory.subarray(at+1,at+1+cpu.memory[at])).toString('ascii');
  const field = name=>gla+offset(servb,14,name);
  // Synthetic records, with PUBF and INFOFORM offsets from SERVB.
  v.setUint32(gla+offset(servb,15,'PUBADDR'),8000);
  v.setUint32(8000,pub);
  put(pub+64,' 810'+letter);
  put(9000,'ABCD1234');
  put(9019,'MYLOAD');
  put(9035,'MYMOD');
  put(9051,'DELIVERY');
  let target = origin;
  if (entry==='IMPI') {
    const gp=28000;
    target=2100000;
    const map=bindings(launcher);
    map.set('RUN',1510);
    map.set('S#IOCP',1512);
    linkObject(cpu,local(launcher),map,frame,target,gp);
    const slot=gp+offset(launcher,12,'GETINFO');
    v.setUint32(slot,origin);
    v.setUint32(slot+4,gla);
    v.setUint32(slot+8,origin+offset(servb,11,'GETINFO'));
    const ref=gp+offset(launcher,15,'MACHINE');
    v.setUint32(ref,v.getUint32(ref)+field('MACHINE'));
    put(frame+64,'1');
    cpu.regs[13]=gp;
  } else {
    cpu.regs[0]=weight;
    v.setUint32(frame+64,weight);
  }
  cpu.regs[10]=target;
  cpu.pc=cpu.regs[14]=target+offset(entry==='IMPI'?launcher:servb,11,entry);
  cpu.regs[15]=40;
  let calls=0;
  while (cpu.steps<1000) {
    assert.notEqual(cpu.pc,base+1500,'unexpected library call');
    if (cpu.pc===base+1504) {
      assert.equal(++calls,1);
      cpu.regs[1]=9000;
      cpu.pc=cpu.regs[15]&0xffffff;
    } else if (cpu.pc===base+1510) {
      assert.equal(entry,'IMPI');
      assert.equal(calls,1);
      assert.deepEqual(['MACHINE','OWNER','LOADLIB','MODLIB','DELIVER'].map(n=>get(field(n))),
        [letter,'ABCD12','MYLOAD','MYMOD','DELIVERY']);
      return get(cpu.regs[11]+64);
    } else if (cpu.pc===base+1508) {
      assert.equal(entry,'MONITOR');
      return Array.from(cpu.regs.slice(0,4));
    } else cpu.step();
  }
  assert.fail('service boundary never reached');
}
assert.equal(exercise('IMPI','A'),'ECSC98.PUBIMPIO');
assert.equal(exercise('IMPI','B'),'ECSC03.PUBIMPIO');
for (const [w,expected] of [[9,140],[29,136],[35,35]])
  assert.deepEqual(exercise('MONITOR','A',w),[2,expected,0,frame+64]);
console.log('SERVB GET INFO selected both owners. MONITOR forwarded three weights to SIGNAL.');

// Inspect the record passed by compiled IMP, before the guest agency reads
// it. The name field is undefined for SIGNAL. Do not interpret those bytes.
{
  const s=imp8Session(build);
  const {job,system:{cpu}}=s;
  const trace=job.trace;
  const agency=393216+impiRuntime.symbols.get('AGENCY');
  const loads=[], signals=[];
  job.trace=pc=>{
    trace(pc);
    if (pc!==agency) return;
    const [kind,at]=cpu.regs;
    const record=Buffer.from(Array.from({length:36},(_,i)=>cpu.paging.read(at+i)));
    const ep=record.readUInt32BE(0), p1=record.readUInt32BE(24), p2=record.readUInt32BE(28);
    if (kind===1 && ep===28)
      loads.push([record.toString('ascii',5,5+record[4]),String.fromCharCode(p1)]);
    if (kind===2) signals.push([ep,p1,p2]);
  };
  s.run('');
  assert.equal(s.run('%EXTRINSICINTEGER INTSIZE\nWRITE(INTSIZE,1)\n').output,' 16');
  assert.equal(s.run('%EXTERNALROUTINESPEC HEX(%INTEGER N)\nHEX(45)\n').output,'0000002D');
  assert.deepEqual(loads,[['S#I8PERM','E'],['INTSIZE','X'],['HEX','E']]);
  assert.deepEqual(signals.map(a=>a[0]),[1,0,0]);
  assert.match(s.run('$RESTART\n').output,/version 8\.5/);
  assert.deepEqual(signals[3],[2,240,0]);
  assert.equal(s.run('%ENDOFPROGRAM\n').done,true);
  console.log('Verified March FDP 28 E/X and SIGNAL recovery records at AGENCY.');
}

// Observe entry before the reconstructed MDIAG executes its first instruction.
const session=imp8Session(build);
const {job,system:{cpu}}=session;
const originalTrace=job.trace;
const serviceIndex=build.objects.findIndex(u=>u.name==='services');
const diag=2097152+serviceIndex*131072+offset(build.objects[serviceIndex].object,11,'S#MDIAG');
const calls=[];
job.trace=pc=>{
  originalTrace(pc);
  if (cpu.pc===diag) calls.push({pc,args:Array.from(cpu.regs.slice(0,3)),sp:cpu.regs[11]});
};
session.run('');
const intsysGLA=327680+8192;
const word=address=>new DataView(session.read(address,4).buffer).getUint32(0);
const userGLA=word(intsysGLA+offset(launcher,14,'INTGLA'));
assert.equal(word(userGLA+4)>>>24,0x60);
assert.equal(word(intsysGLA+4)>>>24,0x66);
const info=word(userGLA+4)&0xffffff;
assert.equal(word(info+4),word(intsysGLA+offset(launcher,14,'REG9')));
assert.ok(word(info)>0 && word(info+8)>0);
console.log('Verified GLA tags 60 and 66 and the saved REG9 field.');

for (const line of ['%MONITOR','%INTEGER N','WRITE(N,1)','N=0','WRITE(42//N,1)',
  '%INTEGERARRAY A(1:2)','A(3)=4']) session.run(line+'\n');
assert.equal(session.run('%ENDOFPROGRAM\n').done,true);
assert.deepEqual(calls.map(c=>c.args[1]),[0,31,35,32]);
for (const i of [0,1,3]) {
  assert.equal(calls[i].args[0],calls[i].sp-4);
  assert.equal(calls[i].pc,0x180000+build.image.symbols.get('CIOCP')-2);
}
assert.equal(calls[1].args[2]>>>0,0x80808080);
assert.equal(calls[2].args[2],104);
assert.equal(calls[3].args[2],3);
console.log('MDIAG entries',calls);

// Optional evidence pass over the untouched archive wrappers.
const root=process.argv[2];
function unpack(name,hash) {
  const raw=readFileSync(join(root,name));
  assert.equal(digest(raw),hash,name);
  const data=raw.subarray(4096);
  const word=p=>data.readUInt32BE(p);
  assert.equal(word(4),32);
  if (name==='pubsysl') {
    assert.equal(word(12),3);
    return data.subarray(32,word(0));
  }
  assert.equal(word(12),6);
  assert.equal(word(28),6);
  const members={};
  for (let p=word(24);p<word(0);p+=32) {
    const key=data.toString('ascii',p+5,p+5+data[p+4]).toLowerCase();
    const at=word(p);
    assert.equal(word(at+12),3);
    members[key]=data.subarray(at+word(at+4),at+word(at));
  }
  return members;
}
// Compare descriptors, not entry addresses. A spec alone can generate an import.
function checkRefs(unit,object,expected) {
  const refs=object.links.filter(l=>['S#LOAD','S#MDIAG','S#SIGNAL'].includes(l.name))
    .map(l=>[l.name,l.kind,l.offset]).sort();
  assert.deepEqual(refs,Object.entries(expected).map(([key,value])=>['S#'+key,12,value]).sort(),unit);
}
const marchRefs={sint:{SIGNAL:588,LOAD:828,MDIAG:1716},intsys:{SIGNAL:280},
  intext:{},utilit:{},soap:{},layout:{}};
for (const {name,object} of [...build.objects,...build.commands])
  if (Object.hasOwn(marchRefs,name)) checkRefs(name,object,marchRefs[name]);

// INTPERM is Usercode. Follow its GLAP-relative static chain separately.
const perm=Buffer.from(build.perm.bytes);
const globals=perm.readUInt32BE(8), linkage=perm.readUInt32BE(12);
const chain=[];
for (let r=perm.readUInt32BE(linkage+8); r; r=perm.readUInt32BE(globals+r)) {
  assert.ok(chain.length<2,'unexpected or circular INTPERM reference');
  const at=globals+r+20;
  chain.push([perm.toString('ascii',at+1,at+1+perm[at]),r+4,at]);
}
assert.deepEqual(chain,[['S#I8IOCP',28,0x58c],['S#MDIAG',60,0x5ac]]);
console.log('March static references verified, including INTPERM',chain);

function compare(src,listing,ioLoad) {
  const refs={io:{LOAD:ioLoad},servb:{SIGNAL:764,LOAD:984},servc:{SIGNAL:804},
    ecce:{},conv:{},serva:{}};
  assert.deepEqual(Object.keys(src).sort(),Object.keys(refs).sort());
  assert.equal(src.servc.toString('latin1').match(/SIGNAL/gi)?.length,1);
  assert.match(src.servc.toString('latin1'),/%SYSTEMROUTINESPEC SIGNAL/);
  const definitions=new Map(),imports=new Set();
  for (const [name,bytes] of Object.entries(src)) {
    const unit=compileArchive(bytes,0x810000);
    checkRefs(name,unit,refs[name]);
    const log=listing[name].toString('latin1');
    assert.match(log,/PARM\(OPT\)/);
    const summary=log.match(/CODE\s+(\d+) BYTES\s+GLAP\s+(\d+)\+\s*(\d+) BYTES\s+DIAG TABLES\s+(\d+) BYTES/);
    const [code,globals,priv,tables]=summary.slice(1).map(Number);
    assert.deepEqual(unit.sections.map(s=>s.length),[code-(name==='conv'?16:0),globals,0,tables,priv],name);
    assert.equal(unit.count,Number(log.match(/(\d+) STATEMENTS COMPILED/)[1]));
    for (const l of unit.links) {
      if ([11,14].includes(l.kind)) definitions.set(l.name,{unit:name,kind:l.kind});
      if ([12,13,15].includes(l.kind)) imports.add(l.name);
    }
  }
  const hits=new Map();
  const internal=new Set(build.objects.slice(0,4).flatMap(u=>u.object.links.filter(l=>[11,14].includes(l.kind)).map(l=>l.name)));
  for (const {object} of [...build.objects.slice(0,4),...build.commands])
    for (const l of object.links)
      if ([12,13,15].includes(l.kind) && !internal.has(l.name) && definitions.has(l.name)) {
        const def=definitions.get(l.name);
        assert.equal(def.kind,l.kind===15 ? 14 : 11);
        hits.set(l.name,def.unit);
      }
  assert.deepEqual(Object.fromEntries(hits),{EDINNER:'ecce',GETINFO:'servb',MACHINE:'servb',DISCONNE:'serva'});
  for (const name of ['S#COMREG','S#IOCP','S#LOAD','S#OUTFIL','S#DESTRO','S#SIGNAL','SSINFO']) {
    assert.ok(imports.has(name),name);
    assert.ok(!definitions.has(name),name);
  }
  assert.ok(!definitions.has('S#MDIAG'));
  console.log('Public subsystem matches',Object.fromEntries(hits));
}
if (root) {
  const march=unpack('syss2','19b3bb8c5e9cbd1b4cd707afa77ea849d45550f76c47db7d923e177ca3b3b443');
  const print=unpack('sysl2','c9b8ce254c95014a0e5c28845e866cc1fb5e62f8781e241e647c8982fd340f55');
  const combined=unpack('pubsysl','a7174a28c22ea4ee6b529d222369b4f861ac404bc81b08f8d843507b110a780c');
  const order=['conv','ecce','io','serva','servb','servc'];
  assert.ok(combined.equals(Buffer.concat(order.map(n=>print[n]))));
  for (const [k,v] of Object.entries(sources)) assert.ok(march[k].equals(v));
  const june=unpack('syss','19fad7deb6eb69a8de8ced3efc10e55771144abb537f2447f5d660696cfe9083');
  const later=unpack('sysl','d3efc612fdfb0459b0bef1749c3d842d89055a4b369826b5939b0c585faca2ea');
  assert.deepEqual(order.filter(n=>march[n].equals(june[n])),['conv','servb']);
  compare(march,print,1324);
  compare(june,later,1308);
}

// Optional independent witnesses from ERCC07 and ECSC98.
if (process.argv[3]) {
  const read=name=>readFileSync(join(process.argv[3],name+'.txt'));
  const nproc=read('nproc19s'), listing=read('pubimpil');
  assert.equal(digest(nproc),'4c24f5c28773bb6a8d19c088b238692bcbc516022a7af5f9181a4623715b4caf');
  assert.equal(digest(listing),'0c3256eb1da5b302cf0226fd0a1b4e654f014a0407fcdf25ce4c85dabc8ed799');
  checkRefs('nproc19s',compileArchive(nproc,0x810000),{MDIAG:160,SIGNAL:352});
  const log=listing.toString('latin1');
  const address=pattern=>parseInt(log.match(pattern)[1],16);
  const origin=address(/([0-9A-F]+) +IMP +START/);
  assert.equal(address(/([0-9A-F]+) +PERMGLA +DS/),origin+globals);
  assert.equal(address(/([0-9A-F]+) +MONAD +DC/),origin+globals+chain[1][1]);
  const nameAt=chain[1][2];
  const encoded=perm.subarray(nameAt,nameAt+1+perm[nameAt]).toString('hex').toUpperCase();
  assert.equal(address(new RegExp("([0-9A-F]+) +DC +X'"+encoded+"' +'S#MDIAG'")),origin+nameAt);
  console.log('NPROC19S imports and PUBIMPIL MONAD and S#MDIAG addresses verified.');
}
