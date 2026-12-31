// Check the reconstructed probe sequence independently of the guest.
// These are test vectors for the 2900-derived trial, not Edinburgh 4/75 vectors.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {boot,command,save,source} from './archive/newcli/test-disc.mjs';
import {indexPage,descriptor,name} from './archive/toal78/index78.mjs';

function home(id) {
  const text=id+'<>12ABXY89*';
  const words=Buffer.from(String.fromCharCode(text.length)+text,'ascii');
  return (words.readUInt32BE()^(words.readUInt32BE(4)>>>4)^words.readUInt32BE(8))%238;
}
function check(raw,entries) {
  const page=indexPage(raw,0), p=descriptor(page,'COLLIDE');
  assert.ok(p);
  const base=new DataView(page.buffer,page.byteOffset).getUint16(p+22)*4096-8;
  for(const [i,id] of entries){
    const cell=base+288+i*16;
    if(id===null)assert.equal(raw[cell],255);
    else {
      assert.equal(raw[cell],69);
      assert.equal(name(raw,cell+1),id);
    }
  }
}
let s=boot(),u=await s.login('GUEST1');
command(u,'USERLIB(COLLIDE)','USERLIB COLLIDE\n');
function insert(id,file) {
  assert.equal(home(id),237);
  source(u,'S'+file,['%EXTERNALROUTINE '+id+'(%STRING(63) S)',
    'PRINTSTRING("'+file+'")','NEWLINE','%END','%ENDOFFILE']);
  command(u,'IMP(S'+file+','+file+')','Compiled '+file+'\n');
  command(u,id,file+'\n');
}
insert('ITEM31','FIRST');
insert('ITEM1508','SECOND');
command(u,'REMOVEFILE(FIRST)');
command(u,'ITEM1508','SECOND\n');
const disc=save(s,u);
check(disc,[[237,null],[0,'ITEM1508']]);
s=boot(disc);
u=await s.login('GUEST1');
command(u,'USERLIB(COLLIDE)','USERLIB COLLIDE\n');
command(u,'ITEM1508','SECOND\n');
insert('ITEM1518','THIRD');
command(u,'ITEM1508','SECOND\n');
check(save(s,u),[[237,'ITEM1518'],[0,'ITEM1508']]);
console.log('Cell 237 collision, wrap to zero, deletion, cold lookup and reuse passed');

// Independent later-system witness. TOTAL0302LS lines 15198–15204.
// Compile it separately so it cannot affect the guest's index code.
const oldhash=readFileSync('archive/newcli/oldhash.imp','ascii').trimEnd().split('\n');
const vectors=['A','AB','ABC','ABCD','ABCDE','ABCDEF','ABCDEFG','ABCDEFGH',
 'ITEM31','ITEM1508','ITEM1518','S#IMPMON','I#PERM','BLIST','BASEFILE'];
const trial=boot(),t=await trial.login('GUEST1');
source(t,'OLD',['%BEGIN',...oldhash,...vectors.map(id=>'WRITE(OLDHASH("'+id+'",238),3)'),'NEWLINE','%ENDOFPROGRAM']);
command(t,'IMP(OLD,HASHO)','Compiled HASHO\n');
const words=command(t,'R(HASHO)',/^[ 0-9]+\n$/).trim().split(/\s+/).map(Number);
assert.deepEqual(words,vectors.map(home));
console.log('Separately compiled TOTAL0302LS OLDHASH agrees on all',words.length,'vectors');
