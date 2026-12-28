// Compile archived sources through the live command path. No prelinked
// application or substitute stream package is installed by this test.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SharedProgram } from './docs/shared-program.js';
import { residentTerminal } from './docs/shared-run.js';
import { hanoiCommands, mk2Files } from './docs/skimp-guest.js';

const {bci}=JSON.parse(readFileSync('docs/shared475.json'));
const site=new SharedProgram(16);
const users=['GUEST1','GUEST2'].map(user=>residentTerminal(site,bci,user));
for(const t of users) {
  await t.line(t.user);
  await t.line('DEMO');
}
const ids=users.map(t=>t.director.process.record);
const jobs=site.jobs.length;
async function compile(t,name,path,count) {
  if(path) t.director.saveSource(name,readFileSync(path,'ascii'));
  const object=name.slice(0,-1)+'O';
  const reply=await t.line('IMP '+name+','+object);
  assert.ok(reply.startsWith(count+' STATEMENTS COMPILED SUCCESSFULLY'),reply);
  console.log(name,reply);
}
const [a,b]=users;
await a.importMk2(Object.fromEntries(Object.entries(mk2Files).map(([key,path])=>[key,readFileSync('docs/skimp/'+path)])));
await Promise.all([
  (async()=>{
    for(const [i,count] of [473,267,99,339,184].entries()) {
      const key='SKIMP'+'ABCDE'[i]+'S';
      await compile(a,key,null,count);
    }
  })(),
  (async()=>{
    b.importPop2({
      POP2V11S:readFileSync('docs/ecmi05/pop2v11s.txt','ascii'),
      POPSET11:readFileSync('docs/ecmi05/popset11-reconstructed.txt','ascii')
    });
    assert.match(await b.line('IMP POP2V11S,POP2OBJ'),/^2210 STATEMENTS COMPILED/);
    for(let pass=0;pass<2;pass++) {
      assert.match(await b.line('POP2'),/EMAS POP2: V1.1/);
      assert.equal(b.last.record,ids[1]);
      assert.equal(b.last.memory,b.director.process.memory);
      assert.equal((await b.line('rev([1 2 3]) =>')).trim(),'** [3 2 1]');
      await b.line('.END');
      assert.equal(b.phase,'command');
      assert.match(await b.line('IMPI'),/version 8\.5/);
      assert.equal(await b.line('WRITE(6*7,1)'),' 42');
      await b.line('%ENDOFPROGRAM');
    }
    console.log('Guest-compiled POP-2 and IMPI 8.5 alternated in the same login.');
    await compile(b,'UTILITS','archive/impi85/impis_utilit.txt',64);
  })()
]);
const diagnostic=await a.line('RR(SKIMP)');
assert.equal(diagnostic.trim(),'*  PARAMETERS ?');
const moves=' 1 3\n 1 2\n 3 2\n 1 3\n 2 1\n 2 3\n 1 3\n\nSTOPPED AT 50$, 395 INSTRUCTIONS EXECUTED\n';
for(const cmd of hanoiCommands.slice(5)) {
  const reply=await a.line(cmd);
  console.log(cmd,reply);
  if(cmd.startsWith('IMP ')) assert.match(reply,/COMPILED SUCCESSFULLY/);
  else assert.equal(reply,cmd==='RUN HDVO' ? moves : '');
}
const listing=await a.line('LIST OUT');
assert.match(listing,/0 FAULTS IN PROGRAM/);
const records=listing.split('\n').filter(s=>/^ *\d+\$/.test(s)).map(s=>s.replaceAll(' ','')).join('\n');
assert.equal(records,readFileSync('docs/skimp/mk2/HANOI.records.txt','ascii').trimEnd());
assert.match(await a.line('LIST SKIMPPSL'),/\S/);
assert.ok(!b.director.files().includes('OUT'));
assert.equal(site.jobs.length,jobs);
assert.deepEqual(users.map(t=>t.director.process.record),ids);
assert.match(await a.line('IMPI'),/version 8\.5/);
assert.equal(await a.line('WRITE(7,1)'),' 7');
await a.line('%ENDOFPROGRAM');
assert.equal(await a.line('RUN HDVO'),moves);
console.log('All 74 listing records matched. Two runs through the guest catalogue gave seven moves.');
// A new boot has none of the first machine's frames or temporary library.
const cold=residentTerminal(new SharedProgram(16),bci,'GUEST1',JSON.parse(a.snapshot(false)));
await cold.line(cold.user);
await cold.line('DEMO');
assert.equal(await cold.line('INSERTFILE(AIO)'),'');
assert.equal(await cold.line('RUN HDVO'),moves);
console.log('Saved compiler listing and interpreter ran again after a cold boot.');
