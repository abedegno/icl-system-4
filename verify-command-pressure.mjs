import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {boot,command,save,source} from './archive/newcli/test-disc.mjs';
import {indexPage,descriptor} from './archive/toal78/index78.mjs';
import {timePage} from './docs/core.js';

async function retention() {
  const publisher=boot(),owner=await publisher.login('GUEST1');
  command(owner,'USERLIB(MATH)','USERLIB MATH\n');
  source(owner,'FLS',readFileSync('archive/newcli/flist.imp','ascii').trim().split('\n'));
  command(owner,'IMP(FLS,FLO)','Compiled FLO\n');
  command(owner,'LIBANAL','TESTO MYTEST\nFLO FLIST\n');
  const raw=save(publisher,owner);
  const page=indexPage(raw,0),p=descriptor(page,'FLO');
  assert.ok(p);
  const block=new DataView(page.buffer,page.byteOffset).getUint16(p+22)*4096;
  const s=boot(raw),a=await s.login('GUEST1'),b=await s.login('GUEST2');
  const view=new DataView(s.cpu.memory.buffer);
  const readers=()=>s.cpu.memory[s.indexFrames+p+12];
  for(const u of [a,b]){
    command(u,'USERLIB(LOCAL)','USERLIB LOCAL\n');
    if(u===a)command(u,'APPENDLIB(GUEST1.MATH)');
  }
  // Count only transfers of FLO page zero, independently of the MATH
  // directory and of the compiler pages using the same frame allocator.
  const backing=s.store.segments[block>>>16];
  const transfer=s.cpu.store.transfer.bind(s.cpu.store);
  let fetches=0;
  s.cpu.store.transfer=request=>{
    const {data,direction}=request;
    const result=transfer(request);
    if(data.buffer===backing.buffer && data.byteOffset===backing.byteOffset
        && data.byteLength===4096) {
      assert.equal(direction,'in');
      assert.ok(!result.error);
      fetches++;
    }
    return result;
  };

  function list(u,expectedFetches) {
    const before=s.store.frame(block),reads=s.store.reads,prior=fetches;
    const job=u.director.process;
    let code,segment;
    job.trace=pc=>{
      if(code || (pc>>>16)<222 || (pc>>>16)>228 || readers()!==1)return;
      const frame=(view.getUint32(timePage(pc>>>12))&4095)<<12;
      if(frame===s.store.frame(block)){code=frame;segment=pc>>>16;}
    };
    const names=command(u,'FLIST',/HELLO\n/).trimEnd().split('\n');
    job.trace=undefined;
    assert.deepEqual(names,[...names].sort());
    assert.equal(names.includes('FLO'),u===a);
    assert.ok(code);
    assert.equal(segment,u===a?223:222);
    assert.equal(readers(),0);
    assert.equal(fetches-prior,expectedFetches);
    assert.equal(before,expectedFetches?undefined:code);
    assert.equal(s.store.frame(block),code);
    console.log({user:u===a?1:2,segment,code,reads:s.store.reads-reads,floReads:fetches-prior});
    return names;
  }

  // INSERTFILE must inspect FLO to index its exports. That first read
  // can populate the common frame before either user runs the command.
  assert.equal(s.store.frame(block),undefined);
  command(b,'INSERTFILE(GUEST1.FLO)');
  assert.equal(fetches,1);
  assert.equal(readers(),0);
  const original=list(a,0);
  list(b,0);
  assert.deepEqual(list(a,0),original);
  list(b,0);
  // Make the guest create pressure with a real compiler run. No frame
  // is invalidated or reassigned by this driver.
  const {reads,evictions}=s.store;
  command(b,'IMP(HELLO,LOADTEST)','Compiled LOADTEST\n');
  assert.ok(s.store.evictions>evictions);
  assert.equal(s.store.frame(block),undefined);
  assert.equal(readers(),0);
  console.log({compilerReads:s.store.reads-reads,evictions:s.store.evictions-evictions});
  assert.deepEqual(list(a,1),original);
  assert.ok(list(b,0).includes('LOADTEST'));
  assert.equal(fetches,2);
  for(const [u,id] of [[a,'GUEST1'],[b,'GUEST2']]) {
    command(u,'QUIT');
    s.close(id);
  }
}
await retention();
