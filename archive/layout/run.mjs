import {readFileSync,writeFileSync} from 'node:fs';
import {createInterface} from 'node:readline/promises';
import assert from 'node:assert/strict';
import {DiscMachine} from '../toal78/disc.mjs';
import {dir} from './decks.mjs';

const commands={
  h:['HLIB','HLAYDCLS','HDOC'],
  j:['LAYOLIB','JLAYDCLS','JDOC'],
  first:['LAYOLIB','FIRST','PART1'],
  rest:['LAYOLIB','REST','PART2']
};
const job=process.argv[2];
const site=new DiscMachine(readFileSync(dir+'/installed.disc'),{accounts:['CSDEPT','GUEST2'],libraries:true});
const u=await site.login('GUEST2');
let reply=u.first;
function enter(line){
  console.log(reply.prompt.trim(),line);
  reply=u.enter(line);
  if(reply.message)console.log(reply.message);
  return reply.message;
}
function check(line){
  assert.equal(enter(line),'');
  assert.equal(reply.prompt.trim(),'COMMAND:');
}
const names=[];
if(!job){
  const tty=createInterface({input:process.stdin,output:process.stdout});
  try {
    while(reply.waiting){
      const line=await tty.question(reply.prompt+' ');
      reply=u.enter(line);
      process.stdout.write(reply.message);
    }
  } finally {tty.close();}
} else {
  if(commands[job]){
    const [lib,src,out]=commands[job];
    check('APPENDLIB(CSDEPT.'+lib+')');
    check('.CPULIMIT(5,0)');
    check('LAYOUT('+src+'/'+out+')');
    names.push(out);
  } else {
    check(job==='reduce'?'APPENDLIB(CSDEPT.REDLIB)':'APPENDLIB(CSDEPT.ISKMPLIB)');
    if(job==='reduce'){
      check('REDUCE(ARTHPS/ATBL,ARPT)');
      check('REDUCE(SIMPS/STBL,SRPT)');
      check('REDUCE(ARTHALT/ALTBL,ALRPT)');
      names.push('ALTBL','ALRPT','ATBL','ARPT','STBL','SRPT');
    } else if(job==='iskimp'){
      assert.match(enter('ISKIMP(TINY,ICODE,ILIST)'),/^ 0 FAULTS IN PROGRAM\n$/);
      names.push('ILIST');
    } else throw Error('Unknown trial');
  }
  if(reply.waiting)assert.equal(enter('QUIT'),'');
}
assert.equal(reply.waiting,false);
for(const key of names){
  const data=u.director.read(key);
  assert.equal(data[0],'S');
  assert.ok(!data.includes('\uFFFD'));
  writeFileSync(dir+'/'+key+'.txt',data.slice(1),'latin1');
  console.log(key,data.length-1);
}
if(job==='iskimp'){
  const d=u.director;
  d.connect('ICODE',2);
  let object;
  try {
    const at=site.windowFor(d.process);
    const n=Buffer.from(d.get(at,4)).readUInt32BE();
    assert.ok(n>=20 && n<=65536,n);
    object=Buffer.from(d.get(at,n));
  } finally {assert.equal(d.call(170,'ICODE'),0);}
  assert.equal(object.readUInt32BE(4),16);
  assert.equal(object.readInt16BE(16),-1);
  assert.equal(object.readUInt16BE(18),object.length-20);
  writeFileSync(dir+'/ICODE.bin',object);
  console.log('Interdata object',object.length);
}
site.close('GUEST2');
if(!job)writeFileSync(dir+'/session.disc',site.image());
