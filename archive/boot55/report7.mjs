// Report 7, scan 11, Table 4. Categories are numbered from 1.
// Columns are core grant in pages and percentage transitions.
import {categories} from '../mps74/table.mjs';
import assert from 'node:assert/strict';
export const core=[50,20,30,50,20,20,20,30,30,30,40,40,40,50,50,50,60,60,60,62];
export const transitions=[.8,8.1,7.4,1.7,23.3,.1,.2,15,.2,.3,16.5,.3,.5,12.8,1,.9,5.1,0,.8,5.2];
export function grants(media){
 // Overlay only the field that can be compared directly. Keep Report 4's
 // successor table and hexadecimal timer values, including category 1.
 const v=new DataView(media.rdu.buffer,media.rdu.byteOffset);
 for(const row of categories){
  const base=41216+48*row[0];
  row.forEach((value,k)=>assert.equal(v.getUint32(base+4*k),value));
  v.setUint32(base+8,core[row[0]-1]);
 }
}
export function queues(m){
 const waiting=[0,0,0,0,0];
 for(let i=0;i<59;i++){
  const p=65536+128*i;
  if(m.get(p)!==1)continue;
  const priority=m.get(41216+48*m.get(p+4)+4);
  assert.ok(priority>=1&&priority<=5);
  waiting[priority-1]++;
 }
 return waiting;
}
