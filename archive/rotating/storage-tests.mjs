import {mkdtempSync,statSync} from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {Tracks,DiscMachine} from './storage.mjs';
import {media,clock,Rotating} from './machine.mjs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {rmSync} from 'node:fs';
function temporary(t){
 const dir=mkdtempSync(join(tmpdir(),'s475-'));
 t.after(()=>rmSync(dir,{recursive:true,force:true}));
 return dir;
}
test('Track boundary, presence, last cylinder and incompatible media',t=>{
 const dir=temporary(t);
 const d=new Tracks(dir,[],1023);
 const b=new Uint8Array(4096);
 b.fill(10,0,2048);b.fill(99,2048);
 d.set(2,b);
 d.set(40959,new Uint8Array(4096));
 assert.throws(()=>d.set(81919,b),/Beyond cylinder/);
 d.close();
 assert.throws(()=>new Tracks(dir,undefined,1024),/Wrong track/);
 const again=new Tracks(dir,undefined,1023);
 assert.deepEqual(again.get(2),b);
 assert.ok(again.has(40959)&&!again.has(40958));
 again.close();
});
test('Two cold IPLs from track files, preserved directory and permissions',t=>{
 const dir=temporary(t);
 let m=new DiscMachine(dir,clock,media());
 m.lines('GUEST1');m.lines('DEMO');
 for(const line of ['EDIT(F)','RESTART','.','PERMIT(F,GUEST4)','PERMIT(F,GUEST6)','LOGOUT'])m.lines(line);
 assert.equal(m.operator('CLOSE'),'SYSTEM CLOSED');
 m.close();
 for(let n=0;n<3;n++)assert.equal(statSync(join(dir,'drum'+n)).size,2097152);
 m=new DiscMachine(dir,clock);
 m.lines('GUEST4','GUEST6');m.lines('DEMO','DEMO');
 assert.deepEqual(m.lines('LIST(GUEST1.F)','LIST(GUEST1.F)'),Array(2).fill('RESTART\nCOMMAND:'));
 m.lines('LOGOUT','LOGOUT');
 assert.equal(m.operator('CLOSE'),'SYSTEM CLOSED');
 m.close();
});
test('Boot rejects a cyclic permission list before login',()=>{
 const blank=media(),index=blank.files.get(2),v=new DataView(index.buffer,index.byteOffset);
 const file=128+24*70;
 index.set([1,70],file);
 v.setUint32(16,1);
 v.setUint16(file+18,1);
 v.setUint16(file+20,3200);
 v.setUint16(file+22,720);
 v.setUint16(3200,0xa004);
 v.setUint16(3202,3200);
 assert.throws(()=>new Rotating(blank,clock),/Guest stop|fault|stopped|Supervisor stop/i);
});
