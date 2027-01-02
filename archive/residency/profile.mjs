import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const read=name=>readFileSync(new URL(name,import.meta.url),'ascii');
export function adapt(d){
 function change(a,b){
  assert.equal(d.p2.split(a).length,2,a);
  d.p2=d.p2.replace(a,()=>b);
 }
 function span(a,b,text){
  const i=d.p2.indexOf(a),j=d.p2.indexOf(b,i+1);
  assert.ok(i>=0&&j>i,a);
  change(d.p2.slice(i,j),text);
 }
 change(' integer(frames+4*((f-buffer)>>12))=0',` integer(2020)=f
 integer(2028)=32
 *BAL_15,2500(12)
 integer(frames+4*((f-buffer)>>12))=0`);
 change('limit=176','limit=169');
 change('%routine out(%integer proc,slot)',read('tables.imp')+'%routine out(%integer proc,slot)');
 change(' integer(slot+8)=0\n integer(proc+20)', ' integer(root(proc)+960)=0\n integer(slot+8)=0\n integer(proc+20)');
 change('  fetch(proc,slot,n)\n  queue(proc,2)',`  fetch(proc,slot,n)
  integer(root(proc)+968)=slot
  queue(proc,2)`);
 change('reason,kport,left','reason,kport,left,t');
 span(' %if integer(proc+120)=1 %start\n  integer(204800',' %if proc<daemon %start','');
 span(' integer(2012)=grant',' now=integer(2016)',' integer(2012)=grant\n'+read('load.imp'));
 change(' integer(proc+140)=7\n integer(2028)=32',' integer(proc+140)=7\n integer(2028)=0');
 change('   integer(integer(60000+4*(n>>4))+4*(n&15))=0\n','');
 change(' integer(proc+140)=7\n integer(2028)=0',' integer(proc+140)=7\n ->checked %if integer(1976)&40#0\n integer(2028)=0');
 change(' used=grant-integer(2012)','checked:\n used=grant-integer(2012)');
 span(' %cycle r=0,1,159',' %cycle\n  ! Each owner',' integer(1980)=240\n');
}
