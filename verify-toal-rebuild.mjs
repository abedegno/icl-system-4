// Start with a running system, its compiler and sources. Remove even
// the test library and probe objects before starting the private login.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gaps} from './verify-toal-padding.mjs';
import {bootStudent,nextLogin} from './archive/toal78/machine.mjs';

const html=readFileSync('docs/toal78.html','utf8');
const volume=JSON.parse(html.split('id="volume">')[1].split('</script>')[0]);
const inputs=volume.files.filter(([,content])=>content.startsWith('S'));
const original=new Map(volume.files);
const base=volume.catalogue[0][1];
const modules=Array.from({length:7},(_,i)=>['SRC'+i,'MOD'+i]);
modules.push(['JOIN','JOINO'],['PACK','PACKO'],['BCIS','BCIO']);
// Keep both compiler outputs intact. Compare every byte, including the
// observed contents of alignment gaps in this particular stock image.
const decode=record=>Buffer.from(record.slice(1),'base64');
const stock=decode(original.get('MOD6'));
const offset=decode(base).indexOf(stock.subarray(29988,30056))-29988;
assert.ok(offset>0);
const firstBuild=new Map();
const differences=[];
function compare(id,record,reference,start) {
  const a=decode(reference), b=decode(record);
  assert.equal(a.length,b.length);
  const changes=[];
  for(let i=0;i<a.length;i++) if(a[i]!==b[i]) changes.push([i-start,a[i],b[i]]);
  if(changes.length) console.log(id,changes.slice(0,20));
  if(changes.length) differences.push([id,changes]);
}
let s=await bootStudent({...volume,files:inputs});
for(const [recipe,output] of [['RELINK','NEXTBASE'],['AGAIN','LASTBASE']]){
  const previous=s;
  assert.equal(s.enter('.CPULIMIT(5,0)').message,'');
  for(const [source,object] of modules){
    const result=s.enter('IMP('+source+','+object+')');
    console.log(output,source,result.message.trim());
    assert.equal(result.message,'Compiled '+object+'\n');
  }
  assert.equal(s.enter('LINK('+recipe+')').message,'Linked '+output+'\n');
  assert.equal(s.enter('#SETBASE('+output+')').message,'BASEFILE SET TO '+output+'\n');
  assert.equal(s.enter('QUIT').waiting,false);
  const files=s.director.files();
  assert.ok(!files.some(id=>id.endsWith('BOOT')));
  for(const [,id] of modules) {
    const bytes=s.director.read(id,true);
    if(firstBuild.has(id)) assert.ok(bytes===firstBuild.get(id),'Second build differs for '+id);
    else {
      firstBuild.set(id,bytes);
      if(original.has(id)) compare(id,bytes,original.get(id),0);
    }
  }
  const built=s.director.read(output,true);
  if(firstBuild.has('BASE')) assert.ok(built===firstBuild.get('BASE'),'Second BASEFILE differs');
  else {
    firstBuild.set('BASE',built);
    compare('BASE',built,base,offset);
  }
  s=await nextLogin(s);
  assert.equal(previous.site,s.site);
  assert.notEqual(previous.director.process,s.director.process);
  assert.ok(s.enter('#LISTSFI').message.includes('BASE FILE: '+output+'\n'));
  assert.equal(s.enter('IMP(HELLO,OBJ)').message,'Compiled OBJ\n');
  assert.equal(s.enter('R(OBJ)').message,' 55\n');
  console.log(output,'booted, HELLO printed 55');
}
const changes=gaps.map(i=>[i,stock[i],0]);
assert.deepEqual(differences,[['MOD6',changes],['BASE',changes]]);
console.log('Both private generations identical. Nine MOD6 bytes differ from the stock build.');
