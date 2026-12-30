// Exercise the packaged terminal through command input only.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {bootStudent} from './archive/toal78/machine.mjs';

const html=readFileSync(process.argv[2]??'docs/bcis-resident.html','utf8');
const image=JSON.parse(html.split('id="volume">')[1].split('</script>')[0]);
const guest=await bootStudent(image);
function check(line,expected=''){
  const result=guest.enter(line);
  assert.equal(result.message,expected,line);
  assert.equal(result.waiting,true,line);
}
function use(lib){check('USERLIB('+lib+')');}
const order=['ROOTLIB','LIB1','LIBA','LIBB','LIBC','LIB2'];
for(const id of order){
  use(id);
  check('IMP(S'+id+',O'+id+')','Compiled O'+id+'\n');
  check('WHICH',id+'\n');
}
// Guide printed p.57. LIBC is a child of LIBB.
use('LIBB');
check('APPENDLIB(LIBC)');
use('LIB1');
check('APPENDLIB(LIBA,LIBB)');
use('ROOTLIB');
check('APPENDLIB(LIB1,LIB2)');
check('APPENDLIB(LIB1)','Append failed\n');
check('APPENDLIB(ROOTLIB)','Loop\n');
check('APPENDLIB(HELLO)','Not a library\n');
check('APPENDLIB(ABSENT)','Cannot read library\n');
check('INSERTFILE(HELLO)','An object file is required\n');
check('INSERTFILE(OROOTLIB)','Already inserted\n');
check('INSERTFILE(OLIB1)','Library full or duplicate entry\n');
for(const id of order){
  use('ROOTLIB');
  check('WHICH',id+'\n');
  use(id);
  check('REMOVEFILE(O'+id+')');
}
console.log('WHICH followed',order.join(' → '));
use('ROOTLIB');
check('WHICH','Cannot load\n');
check('REMOVEFILE(OROOTLIB)','Not inserted\n');
check('INSERTFILE(OLIBC,PROBEO)');
check('WHICH','LIBC\n');
check('ECHO(FOUND)','[FOUND]\n');
check('REMOVEFILE(OLIBC,PROBEO)');
check('ECHO(FOUND)','Cannot load\n');
check('WHICH','Cannot load\n');
check('REMOVELIB(LIB1,LIB2)');
check('REMOVELIB(LIB1)','No such link\n');
check('USERLIB');
check('INSERTFILE(PROBEO)');
use('ROOTLIB');
check('ECHO(FOUND)','Cannot load\n');
use('SS#LIB');
check('ECHO(DEFAULT)','[DEFAULT]\n');
console.log('Default library, multiple operands, re-insertion and rejected updates passed.');
// Keep recovery commands available even when normal search fails.
check('$QUICK');
const ids=Array.from({length:17},(_,i)=>'L'+i);
for(const id of ids)use(id);
use('ROOTLIB');
check('APPENDLIB('+ids.slice(0,16).join(',')+')');
check('APPENDLIB(L16)','Append failed\n');
check('WHICH','Cannot load\n');
check('REMOVELIB(L0)');
check('APPENDLIB(L16)');
// A chain of sixteen indexes is valid. Seventeen exceeds the search limit.
for(let i=0;i<15;i++){
  use(ids[i]);
  check('APPENDLIB('+ids[i+1]+')');
}
use('L15');
check('INSERTFILE(OLIB2)');
use('L0');
check('WHICH','LIB2\n');
use('L15');
check('REMOVEFILE(OLIB2)');
check('APPENDLIB(L16)');
use('L0');
check('WHICH','Too many library index searches\n');
use('L1');
check('REMOVELIB(L2)');
check('APPENDLIB(L0)');
use('L0');
check('WHICH','Too many library index searches\n');
check('REMOVELIB(L1)');
check('INSERTFILE(OLIB1)');
check('WHICH','LIB1\n');
assert.equal(guest.enter('QUIT').waiting,false);
console.log('Sixteen siblings, sixteen levels, depth failure, indirect cycle and recovery passed.');
