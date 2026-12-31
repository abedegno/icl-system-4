// Read the counted provenance fields, without executing any of TESTSUBSYS.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
const dir=process.argv[2]??'build/late-sysgen/ercc07';
const file=readFileSync(dir+'/testsubsys.dat');
assert.equal(createHash('sha256').update(file).digest('hex'),'dda069d929d6dd64c21bff89c2290b3ca823ef4ffcaceea47a43e9e8a25bbc59');
const take=readFileSync(dir+'/takeout','ascii').toUpperCase();
const names=Array.from(take.matchAll(/^COPY SUBARC:(S\d\d)\.OPTY,/gm),m=>m[1]);
assert.equal(names.length,22);
let p=file.indexOf('Link version 40 (fused)')-2;
assert.ok(p>0);
const records=[];
while(p+2<=file.length){
 const tag=file[p++],length=file[p++];
 if(tag===7 && length===0)break;
 assert.ok(p+length<=file.length);
 records.push({tag,text:file.toString('latin1',p,p+length)});
 p+=length;
}
const fields=tag=>records.filter(r=>r.tag===tag).map(r=>r.text);
assert.equal(file[p-2],7);
assert.deepEqual(fields(4),names.map(n=>'SUBARC:'+n+'.OPTY'));
assert.deepEqual(fields(1),names.map(n=>'EMAS-A::SUBARC:'+n+'.S'));
assert.deepEqual(fields(9),['Link version 40 (fused)',...names.map(()=>' ERCC IBMImp80 Compiler Release 4 Version 14 Sep 87')]);
console.log(names.length,'ordered pairs, all IBMImp80. SSOWNF3 inclusions',fields(8).filter(s=>/SSOWNF3/i.test(s)).length);
// TAKEOUT copies three families into LASTSS. Link metadata only names two.
for(const ext of ['S','L','OPTY']){
 const pairs=Array.from(take.matchAll(/^COPY SUBARC:(S\d\d)\.(\w+),LASTSS\.(\w+)/gm))
  .filter(m=>m[2]===ext).map(m=>[m[1],m[3]]);
 assert.deepEqual(pairs,names.map(n=>[n,n+ext]));
}
assert.match(take,/^COPY SUBARC:OPT402L,LASTSS\.FIXLISTING$/m);
const starts=records.flatMap((r,i)=>r.tag===4?[i]:[]);
const missing=[];
// ICOM8S describes the epoch. Tag 6's unit is inferred independently.
const stamp=r=>{
 assert.equal(r.text.length,4);
 const seconds=Buffer.from(r.text,'latin1').readUInt32BE();
 return new Date(Date.UTC(1900,0,1)+1000*seconds).toISOString().slice(0,19);
};
for(const [i,start] of starts.entries()){
 const group=records.slice(start,starts[i+1]);
 const includes=group.filter(r=>r.tag===8);
 if(!includes.length)missing.push(names[i]);
 else assert.match(includes[0].text,/^Included +: "SUBARC:SSOWNF3"$/i);
 assert.deepEqual(group.map(r=>r.tag),[4,6,9,...includes.map(()=>8),1,6,2]);
 const [object,source]=group.filter(r=>r.tag===6).map(stamp);
 console.log(names[i],source,object,includes.length?'SSOWNF3':'-');
}
assert.deepEqual(missing,['S24','S25']);
