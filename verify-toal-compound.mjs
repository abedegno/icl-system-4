import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {bootStudent} from './archive/toal78/machine.mjs';

const html=readFileSync('docs/toal78.html','utf8');
const image=JSON.parse(html.split('id="volume">')[1].split('</script>')[0]);
const s=await bootStudent(image);

function compile(source,object,lines) {
  for (const line of ['NEW('+source+')',...lines]) assert.equal(s.enter(line).prompt,'Source:');
  s.enter('.END');
  assert.equal(s.enter('IMP('+source+','+object+')').message,'Compiled '+object+'\n');
}
function link(inputs,output) {
  for(const line of ['LINK',...inputs]) assert.equal(s.enter(line).prompt,'LINK:');
  assert.equal(s.enter('.END').prompt,'OBJECT:');
  return s.enter(output).message;
}
function modify(input,output,changes) {
  assert.equal(s.enter('MODIFY('+input+','+output+')').prompt,'Operation:');
  for(const [op,prompt,pair] of changes) {
    for(const line of [op,pair]) assert.equal(s.enter(line).prompt,prompt);
    assert.equal(s.enter('.END').prompt,'Operation:');
  }
  assert.equal(s.enter('CLOSE').message,'Linked '+output+'\n');
}
compile('CALLS','OBJ',['%BEGIN','%EXTERNALROUTINESPEC ECHO(%STRING(63) S)',
  'ECHO("A")','ECHO("B")','%ENDOFPROGRAM']);
assert.equal(link(['OBJ','PROBEO'],'PAIR'),'Linked PAIR\n');
modify('PAIR','NEWOBJ',[['RENAME','Proc ent pair:','ECHO,REPLY'],
  ['REDIRECT','Proc ref pair:','ECHO,REPLY']]);
modify('OBJ','DYN',[['MAKEDYNAMIC','Proc ref list:','ECHO']]);
modify('DYN','STAT',[['MAKESTATIC','Proc ref list:','ECHO']]);
for(const id of ['PAIR','NEWOBJ','DYN','STAT'])
  assert.equal(s.enter('R('+id+')').message.trim(),'[A]\n[B]');
compile('DEFS','DEFO',['%EXTERNALINTEGER SHARED=42','%ENDOFFILE']);
compile('GETS','GETO',['%BEGIN','%EXTRINSICINTEGER SHARED','WRITE(SHARED,1)','%ENDOFPROGRAM']);
s.enter('PARM(MAP)');
assert.equal(link(['GETO','DEFO'],'BOTH'),
  'FILE     CODE GLA (HEX)\nGETO     0000 0000\nDEFO     0038 0070\nLinked BOTH\n');
s.enter('PARM');
modify('BOTH','OTHER',[['RENAMEDATA','Data ent pair:','SHARED,VAL'],
  ['REDIRECTDATA','Data ref pair:','SHARED,VAL']]);
for(const id of ['BOTH','OTHER']) assert.equal(s.enter('R('+id+')').message.trim(),'42');
assert.equal(link(['DEFO','GETO'],'WRONG'),'Link failed\n');
s.enter('QUIT');
assert.ok(!s.director.files().includes('WRONG'));

// Check the actual lists too. The library can satisfy an unchanged ECHO.
function names(id,list) {
  const b=Buffer.from(s.director.read(id,true).slice(1),'base64');
  const l=b.readUInt32BE(12);
  const base=[2,3,5].includes(list)?b.readUInt32BE(8):l;
  const result=[];
  for(let p=b.readInt32BE(l+list*4);p>0;p=b.readInt32BE(base+p)) {
    assert.ok(result.length<112);
    const a=base+p+20;
    result.push(b.toString('ascii',a+1,a+1+b[a]));
  }
  return result;
}
for(const [id,list,symbol] of [['PAIR',1,'ECHO'],['PAIR',2,'ECHO'],['NEWOBJ',1,'REPLY'],
  ['NEWOBJ',2,'REPLY'],['DYN',3,'ECHO'],['STAT',2,'ECHO'],['OTHER',4,'VAL'],['OTHER',5,'VAL']])
  assert.ok(names(id,list).includes(symbol),id+' list '+list);
assert.ok(!names('DYN',2).includes('ECHO'));
assert.ok(!names('STAT',3).includes('ECHO'));
console.log('Compound procedures, data, MAP and six MODIFY operations passed.');
