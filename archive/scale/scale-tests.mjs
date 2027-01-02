import {Scale,name,execute} from '../../docs/781a/scale.js';
import test from 'node:test';
import assert from 'node:assert/strict';
function open(m,ids){
 m.open(ids);m.replies();
 for(const text of [name,()=>'DEMO']){
  const lines=[];
  for(const i of ids)lines[i-1]=text(i);
  m.send(lines);const reply=m.replies();
  for(const i of ids)assert.equal(reply[i-1],text===name?'PASSWORD:':'COMMAND:');
 }
}
function issue(m,...lines){m.send(lines);return m.replies()}
test('Allocate and release console groups independently and reuse the free page list',()=>{
 const m=new Scale(55);open(m,[1,14,15,29,43]);
 assert.equal(m.get(63340),4);
 const list=m.list(1),first=m.port(1)>>12;
 assert.equal(m.port(14)>>12,first);
 assert.throws(()=>m.open([14]),/activation/);
 assert.throws(()=>m.open([2,2]),/activation/);
 issue(m,'LOGOUT');assert.equal(m.get(63340),4);
 open(m,[2]);assert.equal(m.list(2),list);
 assert.equal(m.port(2)>>12,first);
 issue(m,...Array.from({length:55},(_,j)=>m.port(j+1)?'LOGOUT':null));
 assert.equal(m.get(63340),0);assert.equal(m.get(41000),0);
});
test('Wrap both rings, reject the entire oversized batch, then resume',()=>{
 const m=new Scale(2);open(m,[1,2]);
 const head=m.get(m.port(1)+4);
 assert.throws(()=>issue(m,'FLIST','A'.repeat(128)),/Station 2/);
 assert.equal(m.get(m.port(1)+4),head);
 assert.deepEqual(issue(m,'A'.repeat(127),'FLIST'),['UNKNOWN','S COMMAND:']);
 assert.deepEqual(issue(m,'FLIST','B'.repeat(127)),['S COMMAND:','UNKNOWN']);
 for(let i=0;i<14;i++)assert.equal(issue(m,'FLIST')[0],'S COMMAND:');
 assert.equal(m.get(m.port(1)+4),(head+127+75)%128);
});
test('Reject wrong names and passwords without losing an independent station',()=>{
 const m=new Scale(3);m.open([1,2,3]);
 assert.deepEqual(issue(m,'USER02','USER02','USER03'),['','PASSWORD:','PASSWORD:']);
 assert.deepEqual(issue(m,null,'NO','DEMO'),['','','COMMAND:']);
 assert.equal(m.port(1)+m.port(2),0);
 assert.equal(issue(m,null,null,'FLIST')[2],'S COMMAND:');
});
test('Contention for USER01.S, individual read grant, exclusive writer and durable index',()=>{
 const m=new Scale(3);open(m,[1,2,3]);
 for(const s of ['EDIT','%BEGIN','WRITE(37,1)','%ENDOFPROGRAM','.'])issue(m,s);
 assert.equal(issue(m,null,'READ')[1],'DENIED');
 assert.equal(issue(m,'GRANT')[0],'GRANTED');
 assert.equal(issue(m,'GRANT')[0],'GRANTED');
 const v=new DataView(m.store[0].buffer),file=128+24*83;
 assert.equal(v.getUint32(8),223);assert.equal(v.getUint16(file+20),3200);
 assert.equal(v.getUint32(3200)>>>16,4096+129);
 assert.deepEqual(issue(m,'READ','READ','READ'),['CONNECTED','CONNECTED','DENIED']);
 assert.ok(m.get(63348)>0);assert.equal(v.getUint8(file+12),2);
 assert.deepEqual(issue(m,'TYPE','TYPE','TYPE'),['%BEGIN','%BEGIN','DISCONNECTED']);
 issue(m,'CLOSE');
 assert.equal(issue(m,'UPDATE')[0],'BUSY');
 issue(m,null,'CLOSE');
 assert.deepEqual(issue(m,'UPDATE',null,'UPDATE'),['CONNECTED','','DENIED']);
 assert.equal(issue(m,null,'READ')[1],'BUSY');
 issue(m,'LOGOUT','LOGOUT','LOGOUT');
 assert.equal(v.getUint8(file+12),0);
 for(let a=64000;a<64036;a+=4)assert.equal(m.get(a),0);
 const next=new Scale(3,structuredClone({store:m.store,files:m.files}));
 open(next,[1,2]);assert.equal(issue(next,null,'READ')[1],'CONNECTED');
 assert.equal(issue(next,null,'TYPE')[1],'%BEGIN');
 issue(next,null,'LOGOUT');issue(next,'IMP(S)');
 assert.deepEqual(execute([next.tasks[0].finish(next.meters[0].instructions)]),[37]);
});
test('Missing and empty files give distinct replies and no dangling locks',()=>{
 const m=new Scale(2);m.store[0][128+24*83]=0;open(m,[1,2]);
 assert.deepEqual(issue(m,'OWN','IMP(S)'),['MISSING','EMPTY']);
 assert.equal(issue(m,'GRANT')[0],'NO CELL');
 issue(m,'LOGOUT','LOGOUT');
 assert.equal(m.get(41000),0);
});
