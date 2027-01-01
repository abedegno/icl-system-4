import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {format} from './docs/781a/cold.js';

// Inspect the IMP shipped in the generation kit, after profile composition.
function supervisor(pack){
  const {files}=format(readFileSync(new URL('./docs/781a/'+pack+'.bin',import.meta.url)));
  const bytes=Buffer.concat(Array.from({length:32},(_,i)=>files.get(91064+i)??Buffer.alloc(4096)));
  return bytes.subarray(4,4+bytes.readUInt32BE(0)).toString('ascii');
}
function numbers(code,pattern){
  const found=code.match(pattern);
  assert.ok(found,'Recheck layout evidence for '+pattern);
  return found.slice(1).map(Number);
}
function layout(code,owners,extra=0){
  const six=code.includes('PORTOF(');
  const [start,stride,buffer]=numbers(code,/START=(\d+),STRIDE=(\d+),BUFFER=(\d+)/);
  const [last]=numbers(code,/TOP=START\+(\d+)\*STRIDE/);
  const [limit]=numbers(code,/^LIMIT=(\d+)/m);
  const [base,step]=numbers(code,/INTEGER\((\d+)\+(\d+)\*SLOT\)=0/);
  const ranges=[];
  function add(name,at,length){
    assert(at>=0&&length>0&&at+length<=1048576,name);
    ranges.push({name,at,end:at+length});
  }
  add('descriptors',start,(last+1+extra)*stride);
  add('scratch and pageable frames',buffer,(limit+1)*4096);
  for(let u=1;u<=owners;u++)add('owner '+u,base+step*u,8);
  if(!six){
    const [channel]=numbers(code,/WAITING=(\d+)\+4\*\(INTEGER\(R\+124\)-4\)/);
    const [gen]=numbers(code,/FAIL\(37\)[^\n]*\n +N=INTEGER\((\d+)\)/);
    add('tape replies',channel,12);
    add('generation port',gen,4096);
  }
  const [first,size]=numbers(code,six?/%RESULT=(\d+)\+(\d+)\*\(ID-1\)/:/KPORT=(\d+)\+(\d+)\*\(SLOT-1\)/);
  add('first two buffers',first,size*2);
  if(six){
    const [more]=numbers(code,/%RESULT=(\d+)\+20480\*\(ID-3\)/);
    add('next four buffers',more,size*4);
  }
  return ranges;
}
function collisions(ranges){
  return ranges.flatMap((a,i)=>ranges.slice(i+1).flatMap(b=>{
    const start=Math.max(a.at,b.at),end=Math.min(a.end,b.end);
    return start<end?[[a.name,b.name,start,end]]:[];
  }));
}
test('Selected P2 and owner ranges fit independently in both 1 MiB control packs',()=>{
  for(const [name,n] of [['system',2],['six',6]]){
    const ranges=layout(supervisor(name),n);
    assert.deepEqual(collisions(ranges),[]);
    assert.equal(Math.max(...ranges.map(r=>r.end)),1048576);
  }
});
test('Expanding the regular table in place overwrites generation and tape state',()=>{
  const regular=supervisor('system');
  assert.deepEqual(collisions(layout(regular,6,1)),[
    ['descriptors','generation port',81920,82944],
    ['owner 4','tape replies',55464,55472],
  ]);
});
