// Two ordinary guest programs, different relocation-adjusted segments.
// This fixture is a data area. It has no command subsystem file header.
import {fixture} from './fixture.mjs';
import {Session,clock} from './target.mjs';
import assert from 'node:assert/strict';
const {disc,blocks}=fixture(33,4);
const m=new Session(disc,clock);
m.lines('GUEST1','GUEST4');m.lines('DEMO','DEMO');
function program(name,segment,offset,value){
 return ['EDIT(S)','%BEGIN','%INTEGER I,P,N,J','P='+segment+'<<16',
  'INTEGER(7000000)=28','STRING(7000016)="'+name+'"',
  'INTEGER(7000040)='+(segment-128)*16,'*SVC_5',
  '%IF INTEGER(7000004)=0 %START',
  'N=INTEGER(7000008)','%CYCLE I=0,4096,N-4096',
  'INTEGER(P+I+'+offset+')='+value+'+I','%IF I=0 %START','%CYCLE J=1,1,50000','%REPEAT','%FINISH','%REPEAT',
  'INTEGER(7000000)=15','*SVC_5','%FINISH','%ENDOFPROGRAM','.','IMP(S,O)','RUN(O)'];
}
const a=program('F',128,4,123),b=program('GUEST1.F',160,8,456);
const before=m.get(62904);
const io=m.io.bind(m);let peak=0;m.io=()=>{io();peak=Math.max(peak,disc.files.get(2)[128+70*24+12])};
for(let i=0;i<a.length;i++){
 const result=m.lines(a[i],b[i]);
 if(i>=a.length-2)console.log(a[i],result);
 if(a[i]==='RUN(O)')assert.deepEqual(result,Array(2).fill('\nCOMMAND:'));
}
const hits=m.get(62904)-before;
console.log('shared frames',hits);
console.log('Peak connections',peak);
assert.ok(hits>0);assert.equal(peak,2);
m.lines('LOGOUT','LOGOUT');
assert.equal(m.operator('CLOSE'),'SYSTEM CLOSED');
for(const [i,page] of blocks.entries()){
 const data=disc.files.get(page),v=new DataView(data.buffer,data.byteOffset);
 assert.equal(v.getUint32(4),123+4096*i);
 assert.equal(v.getUint32(8),456+4096*i);
}
console.log('Both updates preserved on all',blocks.length,'pages');
