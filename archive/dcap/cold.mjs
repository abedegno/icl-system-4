import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DiscMachine} from '../toal78/disc.mjs';
const dir='build/toal78/dcap/';
const site=new DiscMachine(readFileSync(dir+'demo.disc'),{libraries:true,accounts:['ECSC04','GUEST2']});
const u=await site.login('GUEST2');
assert.equal(u.enter('QUIT').waiting,false);
const d=u.director;
assert.equal(d.read('LISTING'),'S'+readFileSync(dir+'LISTING','latin1'));
for(const key of ['TAPE','DATA']){
 d.connect(key,2);
 const a=site.windowFor(d.process);
 const b=Buffer.from(d.get(a,65536));
 assert.ok(b.equals(readFileSync(dir+key)),key+' changed across boots');
 assert.equal(d.call(170,key),0);
}
site.close('GUEST2');
console.log('Cold login retained the schedule, circuit data and tape');
