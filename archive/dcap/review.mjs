import {compileArchive} from '../../docs/imp-self.js';
import {group,single} from './sources.mjs';
import assert from 'node:assert/strict';
const failures={};
for(const [name,b] of group('ERCS07.IMPTESTS')){
 try{console.log(name,'compiled',compileArchive(b,0x810000).count)}
 catch(e){
 if(!e.log)throw e;
 failures[name.slice(9,-4)]=Array.from(e.log.matchAll(/FAULT (\d+) /g),m=>Number(m[1]));
 console.log(name,e.log.split('\n').filter(l=>l.includes('FAULT ')).join(' '));
 }
}
assert.deepEqual(failures,{recmap1:[84,16,216],recmap2:[84,16,216],cnstiarr:[22],algimp3:[29]});
const bm=group('ERCC07.ALGOLBM');
assert.equal(bm.length,33);
assert.ok(bm.every(([,b])=>b.includes('//ALGOL')));
console.log(bm.length,'files',bm.filter(([,b])=>b.includes('//ALGOL')).length,'with //ALGOL');
for(const name of ['S4ALGPS','ALGOLPS5','JALG01S']){
 const [[,b]]=group('ERCC07.'+name);
 console.log(name,b.length,b.toString().match(/^D\(/gm)?.length,b.toString().match(/^P\(/gm)?.length);
}
import {Terminal} from '../../docs/terminal.js';
const t=new Terminal();
await t.line('GUEST1');await t.line('DEMO');
for(const [name,bytes] of group('ERCS07.IMPTESTS')){
 const id=name.slice(9,-4).toUpperCase();
 if(!['CYCLE','PARMTEST','LENCHAR','RTSPECP1','RTSPECP3'].includes(id))continue;
 t.director.saveSource(id,bytes.toString('latin1'));
 const obj=id.slice(-7)+'O';
 console.log(id,await t.line('IMP '+id+','+obj));
 if(!id.startsWith('RTSPEC')){
   const output=await t.line('RUN '+obj);
   assert.equal(output,{CYCLE:'',LENCHAR:'FIRST LINE\nFIRST LINE SECOND LINE\n',PARMTEST:'    4\n A STRING \n'}[id]);
   console.log(id,JSON.stringify(output));
 }
}
for(const cmd of ['USERLIB(TESTLIB)','INSERTFILE(TSPECP3O)','RUN TSPECP1O','LOGOFF']){
 const text=await t.line(cmd);
 if(cmd.startsWith('RUN '))assert.equal(text.trim(),'19');
 console.log(cmd,text);
}
const chapters=['ZERO','ONE','TWO','THREE','FOUR','APP','FIGS','BIB'].map(k=>single('ECSC04.'+k));
assert.match(chapters[2],/ONE INSTANCE OF A DIRECTOR PROCESS FOR EVERY\s+USER PROCESS/);
assert.match(chapters[7],/\[@RE75\] @REES/);
assert.match(chapters[7],/\[@WH73\] @WHITFIELD/);
