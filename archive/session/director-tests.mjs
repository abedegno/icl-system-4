import {Session,clock} from './target.mjs';
import {fixture} from './fixture.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
function open(rights){
 const file=fixture(17,rights);
 const m=new Session(file.disc,clock);
 m.lines('GUEST1','GUEST4');m.lines('DEMO','DEMO');
 return {...file,m};
}
test('Read grant does not confer update or unshared read',()=>{
 const {m,expected}=open(8);
 for(const kind of ['UR','SW'])assert.match(m.lines(null,'PAGECHECK(GUEST1.F,'+kind+',190)')[1],/FILE NOT FOUND/);
 assert.equal(m.lines(null,'PAGECHECK(GUEST1.F,,190)')[1],expected);
});
test('UR excludes a second reader. Both can reconnect after release',()=>{
 const {m,expected}=open(10);
 const r=m.lines('PAGECHECK(F,UR,128)','PAGECHECK(GUEST1.F,UR,189)');
 assert.equal(r.filter(x=>x===expected).length,1);
 assert.equal(r.filter(x=>x.includes('FILE NOT FOUND')).length,1);
 assert.deepEqual(m.lines('PAGECHECK(F,,189)','PAGECHECK(GUEST1.F,,128)'),[expected,expected]);
});
test('Bad segment syntax, lower limit and file overrun leave no live grant',()=>{
 const {m,expected,disc}=open(8);
 for(const arg of ['1','12X','127','199'])assert.match(m.lines('PAGECHECK(F,,'+arg+')')[0],/INVALID/);
 assert.match(m.lines('PAGECHECK(F,,191)')[0],/FILE NOT FOUND/);
 assert.equal(disc.files.get(2)[128+70*24+12],0);
 assert.equal(m.lines('PAGECHECK(F,,190)')[0],expected);
});
