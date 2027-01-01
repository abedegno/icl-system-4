import test from 'node:test';
import assert from 'node:assert/strict';
import {logical,spans,pack,unpack} from './disc.mjs';
import {quadrantPage} from '../fidelity/geometry.mjs';
import {fresh,inspect} from '../fidelity/disc.mjs';
import {Cold} from '../../docs/781a/cold.js';
test('Two published counts, all 32 heads and a segment across a cylinder',()=>{
 for(const c of [1023,1024]){
  const files=new Map();
  for(let q=0;q<4;q++){
   const length=80*Math.floor((c+1-(q&1))/2);
   for(let i=0;i<length;i++){
    const n=q*40960+i;
    assert.equal(logical(quadrantPage(q,i,c),c),n);
    if(i<88||i===length-1){
     const b=new Uint8Array(4096);
     b.fill(i&255,0,2048);b.fill((q+1)*9,2048);
     files.set(n,b);
    }
   }
   const extent=Array.from({length:16},(_,i)=>spans(q*40960+72+i,c)[0].cylinder);
   assert.deepEqual(extent,[...Array(8).fill(q&1),...Array(8).fill((q&1)+2)]);
   assert.equal(spans(q*40960+79,c)[0].head,31);
  }
  assert.deepEqual(unpack(pack(files,c)),files);
  assert.deepEqual(spans(2,c).map(s=>[s.head,s.offset,s.bytes]),[[0,8192,2048],[1,0,2048]]);
 }
});
test('No alias, truncation, half-page loss or implicit extra cylinder',()=>{
 const p=[2,new Uint8Array(4096)],d=pack([p],1024);
 assert.throws(()=>pack([],1025),/geometry/);
 assert.throws(()=>pack([p,p],1024),/Duplicate/);
 assert.throws(()=>pack([[1,new Uint8Array(4095)]],1024),/Incomplete/);
 assert.throws(()=>spans(81919,1023),/Beyond/);
 assert.throws(()=>logical({device:2,cylinder:0,slot:1},1024));
 assert.throws(()=>unpack({...d,tracks:d.tracks.slice(1)}),/Missing/);
 assert.throws(()=>unpack({...d,tracks:d.tracks.concat(d.tracks)}),/Aliased/);
 d.tracks[0][1].data=d.tracks[0][1].data.slice(1);
 assert.throws(()=>unpack(d),/Invalid/);
});
test('Working day installation remounts from sparse tracks with private objects',()=>{
 const source=fresh();
 function remount(m,c){
  const files=unpack(pack(m.files,c));
  assert.deepEqual(files,m.files);
  const media={files,rdu:m.rdu.slice()};
  assert.deepEqual(inspect(media),inspect(m));
  return new Cold(media);
 }
 const first=remount(source,1024);
 first.lines('GUEST1','GUEST2');first.lines('DEMO','DEMO');
 for(const line of ['EDIT(S)','%BEGIN','WRITE(47,1)','%ENDOFPROGRAM','.','CHERISH(S)','IMP(S,O)','CHERISH(O)','LOGOUT'])
  first.lines(line,line.replace('47','83'));
 for(const count of [1023,1024]){
  const m=remount(first.media,count);
  m.lines('GUEST1','GUEST2');m.lines('DEMO','DEMO');
  assert.deepEqual(m.lines('RUN(O)','RUN(O)'),[' 47\nCOMMAND:',' 83\nCOMMAND:']);
 }
});
