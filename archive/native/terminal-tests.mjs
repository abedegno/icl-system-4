import test from 'node:test';
import assert from 'node:assert/strict';
import {Native as Cold} from './machine.mjs';
import {format} from '../../docs/781a/cold.js';
import {migrate,mountVolumes} from '../../docs/781a/volumes.js';
import {readFileSync} from 'node:fs';
function login(){
 const m=new Cold(format(readFileSync('build/781a/native.bin')));
 m.lines('GUEST3','GUEST6');
 for(const result of m.lines('DEMO','DEMO'))assert.match(result,/COMMAND:$/);
 return m;
}
test('P2 separates partial transfers, typeahead, EM and ETX at wrap',()=>{
 const m=login(),b=53248;
 function send(text){
  m.receive(Buffer.from(text));
  return m.run()[0];
 }
 m.set(b+4,126);
 assert.equal(send('FLI'),'');
 assert.equal(m.get(b+4),126);
 assert.equal(send('ST\nFLIST\nF'),'');
 assert.equal(m.get(b+280),1);
 assert.equal(m.get(b+4),10);
 assert.equal(send('LIST\x19'),'COMMAND:');
 assert.equal(send('FLIST\x03'),'COMMAND:');
 assert.equal(m.get(b+284),1);
 assert.equal(send('FLIST\x03FLIST\x03FLIST\n'),'COMMAND:');
 assert.equal(m.get(b+284),3);
 assert.equal(send('FLIST\nFLIST\n'),'COMMAND:');
 assert.equal(send('FLIST'+' '.repeat(122)+'\n'),'COMMAND:');
 assert.equal(m.get(b+280),0);
});
test('Two archive completions through the same cyclic device as normal output',()=>{
 const m=login(),step=m.cpu.step.bind(m.cpu);
 const calls=[];
 m.cpu.step=()=>{
  if(m.cpu.state===2&&[2320,2380].includes(m.cpu.pc-36864))calls.push(m.cpu.pc-36864);
  step();
 };
 m.lines('EDIT(F)','EDIT(F)');
 m.lines('THREE','SIX');
 m.lines('.','.');
 m.lines('ARCHIVE(F)','ARCHIVE(F)');
 mountVolumes(m,migrate(m,2));
 calls.length=0;
 assert.deepEqual(m.lines('RESTORE(F)','RESTORE(F)'),Array(2).fill('COMMAND:\nF RESTORED\n'));
 assert.deepEqual(calls,[2320,2320,2320,2320]);
 assert.deepEqual(m.lines('LIST(F)','LIST(F)'),['THREE\nCOMMAND:','SIX\nCOMMAND:']);
});

test('Login records arrive in one transfer, with independent delimiters',()=>{
 const m=new Cold(format(readFileSync('build/781a/native.bin')));
 m.receive(Buffer.from('GUEST3\x19DEMO\n'),Buffer.from('GUEST6\nDEMO\n'));
 for(const out of m.run())assert.match(out,/PASSWORD:[\s\S]*COMMAND:$/);
 assert.throws(()=>m.receive(Buffer.of(65),new Uint8Array(129)),RangeError);
 assert.equal(m.get(53248+280),0);
});
test('Cross-account read permission, disconnect and revocation',()=>{
 const m=login();
 for(const command of ['EDIT(T)','PRIVATE','.'])m.lines(command);
 const absent=m.lines(null,'LIST(GUEST3.MISSING)')[1];
 assert.match(absent,/NOT FOUND/);
 assert.equal(m.lines(null,'LIST(GUEST3.T)')[1],absent);
 m.lines('PERMIT(T,GUEST6)');
 assert.equal(m.lines(null,'LIST(GUEST3.T)')[1],'PRIVATE\nCOMMAND:');
 assert.match(m.lines(null,'EDIT(GUEST3.T)')[1],/INVALID/);
 m.lines('PERMIT(T,RW)');
 assert.equal(m.lines(null,'LIST(GUEST3.T)')[1],absent);
 assert.equal(m.lines('LIST(T)')[0],'PRIVATE\nCOMMAND:');
});
