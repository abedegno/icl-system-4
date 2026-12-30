import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {DiscMachine} from '../toal78/disc.mjs';
import {createInterface} from 'node:readline/promises';
const dir='build/toal78/dcap';
const job=process.argv[2]||'demo';
const site=new DiscMachine(readFileSync(dir+'/installed.disc'),{libraries:true,accounts:['ECSC04','GUEST2']});
const u=await site.login('GUEST2');
const d=u.director;
const expected={demo:['LISTING','TAPE','DATA'],imc:['MICLIST','MICLIST2','RAM'],lay:['DOC','SRCOUT'],tty:[]};
assert.ok(Object.hasOwn(expected,job));
let r=u.first;
function enter(line){
 console.log(r.prompt,line);
 r=u.enter(line);
 if(r.message)console.log(r.message);
 if(job!=='tty')assert.equal(r.message,'',line);
}
enter('APPENDLIB(ECSC04.DESIGN)');
enter('.CPULIMIT(5,0)');
if(job==='tty'){
 const tty=createInterface({input:process.stdin,output:process.stdout});
 try{while(r.waiting)enter(await tty.question(r.prompt+' '));}finally{tty.close()}
}else{
 enter({demo:'DCAPA(DEMULT,LISTING,DATA,TAPE)',imc:'ASSEMBLE(IMCS,RAM,MICLIST)',lay:'LAY(DOCTEST/DOC,SRCOUT)'}[job]);
 if(r.waiting&&r.prompt.trim()==='COMMAND:')enter('QUIT');
}
assert.equal(r.waiting,false);
for(const k of expected[job])assert.equal(d.call(172,k),0,'Missing guest file '+k);
for(const k of ['LISTING','DOC','SRCOUT','MICLIST','MICLIST2']){
 if(d.call(172,k))continue;
 const text=d.read(k);
 if(text?.startsWith('S')){
  console.log(k,text.length-1);writeFileSync(dir+'/'+k,text.slice(1),'latin1');
 }
}
for(const k of ['TAPE','DATA','RAM']){
 if(d.call(172,k))continue;
 d.connect(k,2);
 const a=site.windowFor(d.process);
 const b=Buffer.from(d.get(a,65536));
 console.log(k,b.readUInt32BE(0));writeFileSync(dir+'/'+k,b);
 assert.equal(d.call(170,k),0);
}
site.close('GUEST2');
writeFileSync(dir+'/'+job+'.disc',site.image());
