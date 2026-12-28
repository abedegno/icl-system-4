import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {System729} from './docs/emas729.js';

const disc = readFileSync('docs/emas729.rdu');
function start(image=Uint8Array.from(disc)) {
  const m = new System729(image);
  for (const id of [1,2]) m.console(id,'','GUEST'+id,'EMAS');
  return m;
}
function check(m,id,cmd,...expected) {
  assert.deepEqual(m.console(id,'D '+cmd),[...expected,':'],cmd);
}
test('729 Z3 names, accounts, file growth, multi-segment maps, rename and transfer',()=>{
  const m=start();
  const a=(...x)=>check(m,1,...x);
  a('160 0','FLAG 0 GUEST1');
  a('161 0 INVALID','FLAG 1');
  a('161 4 TRIAL','FLAG 0');
  a('160 4','FLAG 0 TRIAL');
  a('162 MATRIX 7','FLAG 0');
  a('162 MATRIX 7','FLAG 3');
  a('169 MATRIX 58 3','FLAG 0 1');
  a('PUT 58 7 NO','INVALID REQUEST');
  a('165 MATRIX 11','FLAG 0 18');
  a('PUT 59 1 LAST','LAST');
  a('174','32 SYSTEM.COMMAND 6','33 USERDATA 3','58 MATRIX 3','59 MATRIX 3','FLAG 0');
  a('163 MATRIX','FLAG 3');
  a('170 MATRIX','FLAG 0 58 2');
  a('164 MATRIX OTHER','FLAG 0');
  a('166 OTHER GUEST2','FLAG 0');
  const cold=start(m.disc);
  check(cold,1,'172 GUEST2.OTHER','FLAG 3');
  check(cold,2,'169 OTHER 60 2','FLAG 0 2');
  check(cold,2,'GET 61 1','LAST');
  check(cold,2,'170 OTHER','FLAG 0 60 2');
  check(cold,2,'163 OTHER','FLAG 0');
  check(cold,2,'172 OTHER','FLAG 3');
});

test('729 SRM access modes and October 1972 FILEINFO example with two users',()=>{
  const m=start();
  const a=(...x)=>check(m,1,...x), b=(...x)=>check(m,2,...x);
  a('162 MATRIX 7','FLAG 0');
  assert.ok(m.run('D 173').includes('MATRIX 7'));
  b('169 GUEST1.MATRIX 58 6','FLAG 3');
  a('168 MATRIX GUEST2 8','FLAG 0');
  a('167 MATRIX GUEST2','FLAG 0 8');
  a('169 MATRIX 58 3','FLAG 0 1');
  a('PUT 58 0 SAMPLE','SAMPLE');
  a('171 MATRIX 2','FLAG 0 58 1');
  a('PUT 58 0 WRONG','INVALID REQUEST');
  b('169 GUEST1.MATRIX 59 6','FLAG 4');
  a('170 MATRIX','FLAG 0 58 1');
  a('169 MATRIX 58 6','FLAG 0 1');
  b('169 GUEST1.MATRIX 59 6','FLAG 0 1');
  b('GET 59 0','SAMPLE');
  a('172 MATRIX','FLAG 0 58 7 6 2');
  a('171 MATRIX 3','FLAG 3');
  m.console(2,'STOP');
  a('172 MATRIX','FLAG 0 58 7 6 1');
});

const edit=(name,...lines)=>['EDIT('+name+')',...lines,'.END'];
test('729 external data definitions, references and size checks',()=>{
  const m=start();
  const source=['%BEGIN','%EXTRINSICINTEGER COUNT','PRINTSTRING("BOUND") %IF COUNT=42','NEWLINE','%ENDOFPROGRAM'];
  m.run(...edit('LIB','%EXTERNALINTEGER COUNT=42','%ENDOFFILE'),'IMP(LIB,LIBOBJ)',
    ...edit('TEST',...source),'IMP(TEST,TESTOBJ)');
  assert.ok(m.run('RUN(TESTOBJ)').includes('UNRESOLVED COUNT'));
  assert.ok(m.run('INSERTFILE(LIBOBJ)','RUN(TESTOBJ)').includes('BOUND'));
  m.run(...edit('LIB','%EXTERNALLONGREAL COUNT=42','%ENDOFFILE'),'IMP(LIB,LIBOBJ)');
  assert.ok(m.run('RUN(TESTOBJ)').includes('PROGRAM ERROR'));
});

test('one CPU alternates between two paged compiler workspaces and two application jobs',()=>{
  const m=start();
  const word=p=>new DataView(m.cpu.memory.buffer).getUint32(p);
  for (const port of [1,2]) m.console(port,...edit('TEST','%BEGIN','%INTEGER X',
    '%CYCLE X=1,1,20000','%REPEAT','PRINTSTRING("USER'+port+'")','NEWLINE','%ENDOFPROGRAM'));
  for (const line of ['IMP(TEST,RESULT)','RUN(RESULT)']) {
    let overlap=false;
    const pt=new Set();
    for (const _ of m.advance(1,{port:1,line},{port:2,line})) {
      const user=word(2140);
      if (user && word(2316)) {
        pt.add(word(114944));
        if(word(59000+160*(3-user))) overlap=true;
      }
    }
    assert.deepEqual([...pt].sort(),[106496,770048]);
    assert.ok(overlap,line);
  }
  assert.deepEqual(m.output.slice(-2),['USER1',':']);
  assert.deepEqual(m.second.slice(-2),['USER2',':']);
});

test('729 guest compiles, links and runs Mk II HANOI with the later interpreter',()=>{
  const m=start();
  assert.deepEqual(m.run('HANOI'),[
    ' 1 3',' 1 2',' 3 2',' 1 3',' 2 1',' 2 3',' 1 3','',
    'STOPPED AT 50$, 395 INSTRUCTIONS EXECUTED',':'
  ]);
  for(let i=1056;i<1104;i+=8) {
    assert.ok(m.transfers.includes(-i));
    assert.ok(m.transfers.includes(i));
  }
});

test('729 dynamic call links the routine and data from separate inserted files',()=>{
  const m=start();
  const log=m.run(...edit('DATA','%EXTERNALINTEGER COUNT=42','%ENDOFFILE'),
    'IMP(DATA,DATAOBJ)','INSERTFILE(DATAOBJ)',
    ...edit('ROUTINE','%EXTERNALROUTINE TALK','%EXTRINSICINTEGER COUNT',
      'PRINTSTRING("SHARED") %IF COUNT=42','NEWLINE','%END','%ENDOFFILE'),
    'IMP(ROUTINE,TALKOBJ)','INSERTFILE(TALKOBJ)',
    ...edit('TEST','%BEGIN','%DYNAMICROUTINESPEC TALK','TALK','%ENDOFPROGRAM'),
    'IMP(TEST,TESTOBJ)','RUN(TESTOBJ)');
  assert.ok(log.includes('SHARED'),log.join('\n'));
  assert.deepEqual(start(m.disc).run('RUN(TESTOBJ)'),['SHARED',':']);
});

test('adjacent 17-page files retain independent secondary chains after restart',()=>{
  const m=start();
  for(const name of ['FIRST','SECOND']) check(m,1,'162 '+name+' 17','FLAG 0');
  const cold=start(m.disc);
  const index=Buffer.from(cold.disc.subarray(0x21000+3*4096,0x21000+4*4096));
  for(const [name,site] of [['FIRST',1376],['SECOND',1393]]) {
    const descriptor=index.indexOf(name)-1;
    assert.ok(descriptor>=128);
    const link=index.readUInt16BE(descriptor+22);
    assert.equal(index.readUInt16BE(link),site);
    const next=index.readUInt16BE(link+2);
    assert.equal(index.readUInt16BE(next),site+16);
    assert.equal(index.readUInt16BE(next+2),0);
  }
});

test('729 shared writers see changes through different virtual segments',()=>{
  const m=start();
  check(m,1,'162 MATRIX 7','FLAG 0');
  check(m,1,'168 MATRIX * 4','FLAG 0');
  check(m,1,'169 MATRIX 58 7','FLAG 0 1');
  check(m,2,'172 GUEST1.MATRIX','FLAG 0 0 7 7 1');
  check(m,2,'169 GUEST1.MATRIX 59 7','FLAG 0 1');
  check(m,2,'PUT 59 0 LATER','LATER');
  check(m,1,'GET 58 0','LATER');
  check(m,1,'PUT 58 6 LAST','LAST');
  check(m,2,'GET 59 6','LAST');
});
