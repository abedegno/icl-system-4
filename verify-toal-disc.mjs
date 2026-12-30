// Only the formatter sees the distribution. Subsequent processes get raw sectors.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,unlinkSync,rmdirSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {DiscMachine} from './archive/toal78/disc.mjs';
import {descriptor,indexPage,string,checkDisc} from './archive/toal78/index78.mjs';
import {timePage} from './docs/core.js';
import {baseGLA} from './docs/shared-program.js';

const [phase,path]=process.argv.slice(2);
if(!phase) {
  const dir=mkdtempSync(tmpdir()+'/toal-');
  const file=dir+'/pack';
  try {
    for(const stage of ['format','install','restart','verify']) {
      const run=spawnSync(process.execPath,[fileURLToPath(import.meta.url),stage,file],{stdio:'inherit'});
      assert.equal(run.status,0,stage);
    }
  } finally {
    try { unlinkSync(file); } catch(e) { if(e.code!=='ENOENT') throw e; }
    rmdirSync(dir);
  }
} else if(phase==='format') {
  const image=JSON.parse(readFileSync('docs/toal78.html','utf8').split('id="volume">')[1].split('</script>')[0]);
  // Edit the working source after the factory rebuild of TOALBASE.
  const source=image.files.find(([name])=>name==='ENTRY').slice();
  source[1]=source[1].replace('MAIN DS 0D'," DS 0D\n DC X'1122334455667788'\nMAIN DS 0D");
  const {formatDisc}=await import('./archive/toal78/format.mjs');
  writeFileSync(path,await formatDisc(image,[source]));
  console.log('Formatted test pack. Only the source contains the extra doubleword.');
} else {
  const pack=readFileSync(path);
  const site=new DiscMachine(pack);
  assert.equal(site.systemReads.length,9);
  assert.deepEqual(Buffer.from(site.systemPages),pack.subarray(4096,16384));
  const a=await site.login('GUEST1');
  assert.deepEqual(site.entry,{pc:0x200010,r0:baseGLA});
  assert.equal(site.caller,190);
  assert.throws(()=>site.close('GUEST1'),/Log off/);
  const b=await site.login('GUEST2');
  assert.equal(site.readersOf('BASEFILE'),2);
  const view=new DataView(site.cpu.memory.buffer);
  const connection=i=>view.getUint32(0x31000+3840+4*i);
  const page=indexPage(pack,0);
  const address=id=>page.readUInt16BE(descriptor(page,id)+22)*4096;
  assert.equal(connection(1),address('TOALBASE'));
  const readers=()=>site.cpu.memory[site.indexFrames+descriptor(page,'TOALBASE')+12];
  assert.equal(readers(),phase==='install'?2:1);
  assert.match(b.enter('#LISTSFI').message,/GUEST1.TOALBASE/);
  for(const [i,t] of [a,b].entries()) {
    const byte=Uint8Array.of(70+i);
    if(phase==='install') site.transfer(t.director.process,baseGLA+50000,byte,true);
    byte.fill(0);
    site.transfer(t.director.process,baseGLA+50000,byte);
    assert.equal(byte[0],70+i);
  }
  if(phase==='install') {
    assert.equal(connection(0),connection(1));
    const frames=[a,b].map(t=>{
      const pages=new Map();
      t.director.process.trace=pc=>{
        if(pc>>>16===32) pages.set(pc>>>12,view.getUint32(timePage(pc>>>12))&4095);
      };
      assert.equal(t.enter('ECHO(TEST)').message,'[TEST]\n');
      t.director.process.trace=undefined;
      return pages;
    });
    assert.ok([...frames[0]].some(([p,f])=>f && frames[1].get(p)===f));
    console.log('Two active users executed a common physical BASEFILE page.');
    assert.equal(a.enter('IMP(BCIS,BCIO)').message,'Compiled BCIO\n');
    assert.equal(a.enter('LINK(RELINK)').message,'Linked NEXTBASE\n');
    assert.equal(a.enter('#SETBASE(NEXTBASE)').message,'BASEFILE SET TO NEXTBASE\n');
    assert.equal(connection(0),connection(1));
  } else {
    assert.equal(connection(0),address('NEXTBASE'));
    assert.notEqual(connection(0),connection(1));
    assert.equal(pack.readUInt32BE(connection(0)+8),pack.readUInt32BE(connection(1)+8)+8);
    assert.match(a.enter('#LISTSFI').message,/BASE FILE: NEXTBASE/);
    if(phase==='restart') assert.equal(a.enter('IMP(HELLO,OBJ)').message,'Compiled OBJ\n');
    assert.equal(a.enter('R(OBJ)').message,' 55\n \n');
    console.log(phase,'distinct interpreters, private data and HELLO passed.');
  }
  assert.equal(a.enter('QUIT').waiting,false);
  site.close('GUEST1');
  assert.equal(readers(),1);
  assert.equal(b.enter('ECHO(TEST)').message,'[TEST]\n');
  assert.equal(b.enter('QUIT').waiting,false);
  assert.equal(site.basefile.writes,0);
  site.close('GUEST2');
  assert.equal(readers(),0);
  writeFileSync(path,site.image());
  if(phase==='verify') {
    for(const at of [8,192]) {
      const corrupt=Buffer.from(pack);
      assert.equal(corrupt[at],0xa5);
      corrupt[at]=255;
      assert.throws(()=>new DiscMachine(corrupt),/Unsupported disc command/);
    }
    console.log('IPL and SDV command damage stopped both boots.');
    const bad=Buffer.from(pack);
    const idx=indexPage(bad,0);
    idx.writeUInt16BE(idx.readUInt16BE(descriptor(idx,'TOALBASE')+22),descriptor(idx,'NEXTBASE')+22);
    assert.throws(()=>checkDisc(bad),/Bad file descriptor/);
    string(indexPage(pack,0),16,'MISSING');
    await assert.rejects(new DiscMachine(pack).login('GUEST1'),/boot|failed/i);
    string(indexPage(pack,1),16,'GUEST1.NEXTBASE');
    await assert.rejects(new DiscMachine(pack).login('GUEST2'),/boot|failed/i);
    console.log('Duplicate claims, missing file and unauthorised selection rejected.');
  }
}
