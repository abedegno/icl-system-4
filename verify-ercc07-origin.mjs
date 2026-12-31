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
