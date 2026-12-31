import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {DiscMachine} from './archive/toal78/disc.mjs';
import {volume} from './docs/terminal-volume.js';
import {timePage,frameMap} from './docs/core.js';
import {indexPage,descriptor,name} from './archive/toal78/index78.mjs';
import {distribution,libraryPack} from './archive/newcli/build-share.mjs';

const root='build/toal78';
mkdirSync(root,{recursive:true});
const pack=await libraryPack(await distribution(undefined,{options:true}));
const machine=bytes=>new DiscMachine(bytes,{libraries:true});
function command(u,line,expected='') {
  const response=u.enter(line);
  assert.equal(response.message,expected,line);
  assert.equal(response.waiting,line!=='QUIT',line);
}
function close(site,id,u) {
  command(u,'QUIT');
  site.close(id);
}
function extent(raw,n,id) {
  const page=indexPage(raw,n);
  const p=descriptor(page,id);
  assert.ok(p,id);
  return new DataView(page.buffer,page.byteOffset).getUint16(p+22)*4096;
}
function readers(site,raw,id) {
  return site.cpu.memory[site.indexFrames+descriptor(indexPage(raw,0),id)+12];
}
const publisher=machine(pack);
const owner=await publisher.login('GUEST1');
command(owner,'ECHO(TEST)','[TEST]\n');
command(owner,'USERLIB(MATH)','USERLIB MATH\n');
command(owner,'PERMITLIB(MATH,GUEST2,RS)');
command(owner,'IMP(DEMOX,TESTO)','Compiled TESTO\n');
command(owner,'LIBANAL','TESTO MYTEST\n');
close(publisher,'GUEST1',owner);
const raw=publisher.image();
writeFileSync(root+'/libraries.disc',raw);
console.log('GUEST1 published TESTO after permitting MATH');
const site=machine(raw);
const a=await site.login('GUEST1'),b=await site.login('GUEST2');
command(b,'USERLIB(LOCAL)','USERLIB LOCAL\n');
command(b,'APPENDLIB(GUEST1.TOALLIB)','Cannot read GUEST1.TOALLIB\n');
command(b,'INSERTFILE(GUEST1.PROBEO)','Cannot read GUEST1.PROBEO\n');
command(b,'LIBANAL(GUEST1.MATH)','TESTO MYTEST\n');
command(b,'INSERTFILE(GUEST1.TESTO)');
command(b,'INSERTFILE(GUEST1.TESTO)','Library update failed\n');
command(b,'LIBANAL','GUEST1.TESTO MYTEST\n');
command(b,'MYTEST(B)','B 10000\n');
command(b,'REMOVEFILE(GUEST1.TESTO)');
command(b,'LIBANAL');
command(a,'USERLIB(LOCAL)','USERLIB LOCAL\n');
for(const u of [a,b]) {
  command(u,'APPENDLIB(GUEST1.MATH)');
  command(u,'LIBANAL','APPEND GUEST1.MATH\n');
}
console.log('Both users have appended GUEST1.MATH');

// Queue both lines before the next CPU slice. Observe the actual common
// descriptor in the running machine and sample PTEs after retirement.
const ds=[a.director,b.director];
const view=new DataView(site.cpu.memory.buffer);
function together(lines,compiler=false,direct=false) {
  let turns=0,last=-1,privateFrames;
  const rows=ds.map((d,i)=>{
    const r={overlap:0};
    d.process.trace=pc=>{
      const seg=pc>>>16;
      if(compiler ? seg<44 || seg>45 : seg<222 || seg>228) return;
      if(compiler ? site.readersOf('#IMP918')!==2 : readers(site,raw,'TESTO')!==2) return;
      if(last!==i) { turns++; last=i; }
      r.overlap++;
      if(!compiler && r.overlap===5000) {
        assert.equal(readers(site,raw,'MATH'),direct?1:2);
        r.segment=seg;
        r.code=(view.getUint32(timePage(pc>>>12))&4095)<<12;
        r.gla=site.cpu.regs[13];
      }
    };
    d.put(volume.symbols.LINE,Buffer.from(lines[i]+'\n'));
    site.resumeTerminal(d.process);
    return r;
  });
  while(ds.some(d=>d.process.status==='ready')) {
    assert.ok(site.runSlice());
    if(!privateFrames && rows.every(r=>r.gla)) {
      const slots=ds.map((d,i)=>site.frames.findIndex(f=>
        f?.job.id===d.process.id && f.page===(rows[i].gla>>>12)));
      if(slots.every(i=>i>=0)) privateFrames=slots.map(i=>view.getUint32(frameMap+32*i+8));
    }
  }
  const output=ds.map(d=>{
    d.process.trace=undefined;
    assert.equal(d.process.status,'input');
    return d.response().message;
  });
  console.log({lines,rows,turns,privateFrames,output});
  assert.ok(turns>=3 && rows.every(r=>r.overlap>0));
  if(!compiler) {
    const [x,y]=rows;
    assert.ok(x.code && x.gla && privateFrames);
    assert.equal(x.code,y.code);
    assert.equal(x.code,site.store.frame(extent(raw,0,'TESTO')));
    assert.deepEqual([x.segment,y.segment],direct?[223,222]:[223,223]);
    if(!direct) assert.equal(x.gla,y.gla);
    assert.notEqual(privateFrames[0],privateFrames[1]);
    for(const id of ['TESTO','MATH']) assert.equal(readers(site,raw,id),0);
  }
  return output;
}
assert.deepEqual(together(['MYTEST(A)','MYTEST(B)']),['A 10000\n','B 10000\n']);
// GUEST2 now needs no foreign index connection. Both loaders allocate
// first-fit windows, so the same TESTO text must move in GUEST2.
command(b,'REMOVELIB(GUEST1.MATH)');
command(b,'INSERTFILE(GUEST1.TESTO)');
assert.deepEqual(together(['MYTEST(C)','MYTEST(D)'],false,true),['C 10000\n','D 10000\n']);
command(b,'REMOVEFILE(GUEST1.TESTO)');
command(b,'APPENDLIB(GUEST1.MATH)');
assert.deepEqual(together(['IMP(HELLO,ONEOBJ)','IMP(MYLIST,TWOOBJ)'],true),
  ['Compiled ONEOBJ\n','Compiled TWOOBJ\n']);
assert.equal(site.store.writes,0);
// Recheck on every new connection, including the owner’s existing exports.
command(a,'PERMITLIB(MATH,GUEST2,CANCEL)');
command(b,'LIBANAL(GUEST1.MATH)','Cannot read library\n');
command(b,'INSERTFILE(GUEST1.TESTO)','Cannot read GUEST1.TESTO\n');
command(a,'PERMITLIB(MATH,GUEST2,8)');
command(b,'REMOVELIB(GUEST1.MATH)');
command(b,'INSERTFILE(GUEST1.TESTO)');
close(site,'GUEST2',b);
close(site,'GUEST1',a);
const saved=site.image();
const object=extent(raw,0,'TESTO');
assert.deepEqual(saved.slice(object,object+65528),raw.slice(object,object+65528));
// Independent checks using the offsets in the SERVAS listing.
const page=extent(saved,1,'LOCAL')-8;
const cells=Array.from({length:238},(_,i)=>page+288+i*16);
const file=cells.find(p=>saved[p]===83 && name(saved,p+1)==='TESTO');
assert.ok(file && file<page+4080);
assert.equal(name(saved,file+17),'GUEST1');
const app=extent(saved,0,'LOCAL')-8;
assert.equal(new DataView(saved.buffer).getUint32(app+24),48);
assert.equal(name(saved,app+32),'GUEST1.MATH');
const reboot=machine(saved);
const guest=await reboot.login('GUEST2');
command(guest,'USERLIB(LOCAL)','USERLIB LOCAL\n');
command(guest,'MYTEST(C)','C 10000\n');
close(reboot,'GUEST2',guest);
console.log('Recovered adjacent foreign cells and ran MYTEST after a second cold boot');
