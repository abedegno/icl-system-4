// Later IBM-target ALGOL front end. Materialise an isolated IMP 9/18 trial.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {compileArchive,start} from '../../docs/imp-self.js';
import {assemble} from '../../docs/usercode.js';
import {base} from '../../docs/imp-object.js';
import {single} from '../dcap/sources.mjs';
import {decode} from '../fidelity/oldps.mjs';
import assert from 'node:assert/strict';
const dir='build/continuity/';
mkdirSync(dir,{recursive:true});
const input=readFileSync('build/fidelity/parent_alg00s.txt','latin1');
assert.equal(createHash('sha256').update(input).digest('hex'),'ff4e5d2ace1f0feff73e2e7d24251e612404d29c3391deb4be7dbfd120235789');
const lines=input.split('\n');
const source=(a,b)=>lines.slice(a-1,b).join('\n');
const tables=readFileSync('build/fidelity/impalgs-LATER','latin1');
assert.deepEqual(decode(tables),decode(input));
for(const edition of ['EARLY','LATER']){
 const read=prefix=>decode(readFileSync('build/fidelity/'+prefix+edition,'latin1'));
 assert.deepEqual(read(''),read('impalgs-'));
 console.log(edition,'both OLDPS generators agree');
}
const adapted=source(855,1132).replace(/! .*/g,'').replace(/ +$/gm,'')
 .toUpperCase().replace(/^ +/gm,"").replace(" %AND CC(J+2)", " %AND %C\n CC(J+2)").replace(' %AND ->SUCC\nUP:', ' %AND %C\n ->SUCC\nUP:')
 .replace(/%IF CC\(I\)=':' %AND CC\(I\+1\)#'=' %AND \(CC[^]+?%THEN ->SUCC/,`->FAIL %UNLESS CC(I)=':' %AND CC(I+1)#'='
 ->SUCC %IF CC(I+1)#'C'+128 %OR CC(I+2)#'O'+128
 ->SUCC %IF CC(I+3)#'M'+128`)
 .replaceAll('%THENSTART','%THEN %START').replaceAll('%FINISHELSESTART','%FINISH %ELSE %START')
 .replace('NTYPE(I)<-','NTYPE(I)=')
 .replace(/<-([^\n;]*)/g,'=$1&255').replace(/%IF WORD\(I\)#0 %AND NTYPE\(I\)&31=LEVEL %START/,'%IF WORD(I)#0 %AND NTYPE(I)&31=LEVEL %THEN %START')
 .replace(/%WHILE (.*) %CYCLE/g,'%CYCLE\n%EXIT %UNLESS $1').replace(/^ +(.*) %WHILE (.*)$/gm,'%CYCLE\n%EXIT %UNLESS $2\n$1\n%REPEAT')
 .replace('%EXITIF','%EXIT %IF')
 .replace("QMAX=Q-T %AND ->LABEL5 %UNLESS TYPE=J>>8&255 %AND (TYPE>=128 %OR TYPE=38)","->OK18 %IF TYPE=J>>8&255 %AND TYPE>=128\n->OK18 %IF TYPE=J>>8&255 %AND TYPE=38\nQMAX=Q-T\n->LABEL5\nOK18:");
const fail=['PUSH(%INTEGERNAME T,%INTEGER X,Y)','PUSH123(%INTEGERNAME T,%INTEGER X,Y,Z)','POP(%INTEGERNAME T,X,Y)','INSERTATEND(%INTEGERNAME T,%INTEGER X,Y,Z)','FAULT(%INTEGER X,Y)','WARN(%INTEGER X,Y)','TOAR8(%INTEGER X,%LONGREAL Y)','TEXTTEXT'];
const text=`%BEGIN
${tables.replaceAll(';','')}
${source(125,126)}
%INTEGER I,J,K,P,Q,R,S,T,U,V,ITEM,TYPE,LASTAT,LASTNAME,LASTEND,LINE
%INTEGER QMAX,LEVEL
%INTEGER NUM,NEXT,FPHEAD,CONSTL1,CONSTL4,CONSTL8,HIT,CTYPE,LENGTH,RR
%LONGREAL CVALUE,IMAX
%CONSTINTEGER NNAMES=511,DSIZE=3066
%INTEGERARRAY SET,STACKBASE,RAL,FLAG,L,M,NMDECS,JROUND(0:31)
%INTEGERARRAY WORD,TAGS,NTYPE(0:511)
%BYTEINTEGERARRAY A(0:4095),CC(-8:1023),LETT(0:DSIZE+20)
%ROUTINESPEC COMPARE
%ROUTINESPEC PNAME(%INTEGER MODE)
%ROUTINESPEC CONST(%INTEGER MODE)
%ROUTINESPEC TOAR4(%INTEGER PTR,VALUE)
%ROUTINESPEC TOAR2(%INTEGER PTR,VALUE)
${fail.map(n=>'%ROUTINESPEC '+n).join('\n')}
LENGTH=INTEGER(16000)
%CYCLE I=1,1,LENGTH
 CC(I)=BYTEINTEGER(16003+I)
%REPEAT
%CYCLE I=0,1,NNAMES
 WORD(I)=0
 TAGS(I)=0
 NTYPE(I)=0
%REPEAT
IMAX=(-1)>>1
LASTAT=-2; NEXT=1; FPHEAD=0
Q=1; QMAX=1; LINE=0; R=32; LEVEL=1; STACKBASE(1)=20
JROUND(1)=0
AGAIN:P=SS
LINE=LINE+1
RR=R; TOAR2(R+2,LINE)
R=R+4
COMPARE
->DONE %IF HIT=0
TOAR2(RR,R-RR)
->AGAIN %IF Q<=LENGTH
DONE:INTEGER(18000)=HIT
INTEGER(18004)=Q
INTEGER(18008)=QMAX
INTEGER(18012)=R
INTEGER(18016)=LEVEL
INTEGER(18020)=LINE
%CYCLE I=32,1,R-1
 BYTEINTEGER(19000+I)=A(I)
%REPEAT
%STOP
${adapted}
%ROUTINE TOAR2(%INTEGER PTR,VALUE)
 A(PTR)=VALUE>>8; A(PTR+1)=VALUE&255
%END
%ROUTINE TOAR4(%INTEGER PTR,VALUE)
 INTEGER(ADDR(A(PTR)))=VALUE
%END
${source(1133,1174).replace(/! .*/g,'').replace(/^ +/gm,'').replace('%LONGLONGREAL','%LONGREAL').replaceAll("M'","'").replace("%WHILE '0'<=I<='9' %CYCLE", "%CYCLE\n%EXIT %UNLESS '0'<=I<='9'")}
${fail.map((n,i)=>'%ROUTINE '+n+'\n INTEGER(18024)='+(i+1)+'\n %STOP\n%END').join('\n')}
%ENDOFPROGRAM
`;
writeFileSync(dir+'compare.imp',text);
let obj;
try{obj=compileArchive(Buffer.from(text),0x810000)}
catch(e){writeFileSync(dir+'errors',e.log??e.message);console.log(e.message);process.exit(1)}
console.log(obj.count,obj.links.map(l=>l.name).filter(Boolean));
const int=assemble(readFileSync('src/imp8.ts','utf8').split('const integral = assemble(`')[1].split('`')[0]);
function run(card){
 const {cpu,v}=start(obj,6010000,new Map([['S#INT',3200]]));
 cpu.memory.set(int.bytes,base+3200);
 const bytes=Buffer.from(card.replace(/%([A-Z]+)/g,(_,w)=>[...w].map(c=>String.fromCharCode(128+c.charCodeAt())).join('')).replaceAll(' ',''),'latin1');
 v.setUint32(16000,bytes.length);
 cpu.memory.set(bytes,16004);
 while(!cpu.done&&cpu.steps<3000000&&cpu.pc!==1751500)cpu.step();
 const vals=Array.from({length:7},(_,i)=>v.getInt32(18000+4*i));
 assert.ok(cpu.done);
 const [hit,q,furthest,r,level,lines,guard]=vals;
 console.log(card,{hit,q,furthest,r,level,lines,guard});
 if(guard||!hit)return {vals};
 assert.equal(q,bytes.length+1);
 assert.equal(level,1);
 const ar=Buffer.from(cpu.memory.slice(19032,19000+r));
 const alternatives=[];
 for(let off=0;off<ar.length;){
   const length=ar.readUInt16BE(off);
   assert.ok(length>=5&&off+length<=ar.length);
   assert.equal(ar.readUInt16BE(off+2),alternatives.length+1);
   alternatives.push(ar[off+4]);
   off+=length;
 }
 assert.equal(alternatives.length,lines);
 console.log(alternatives,ar.toString('hex'));
 return {ar,alternatives};
}
assert.deepEqual(run(';').alternatives,[14]);
assert.deepEqual(run('%BEGIN %END;').alternatives,[6,2]);
for(const expr of ['2','2+3*4'])
 assert.deepEqual(run('%BEGIN %INTEGER I;I:='+expr+';%END;').alternatives,[6,5,1,2]);
const square=run('%BEGIN %INTEGER %ARRAY A[1:2];%END;');
assert.deepEqual(square.alternatives,[6,4,2]);
assert.deepEqual(run('%BEGIN %INTEGER %ARRAY A(/1:2/);%END;'),square);
assert.deepEqual(run('%BEGIN %INTEGER %ARRAY A[1:2);%END;').vals,[0,6,23,69,2,2,0]);
assert.equal(run('%BEGIN %REAL I;I:=2.0;%END;').vals[6],7);
// Compiling the compiler is independent of the target of the generated code.
for(const name of ['nralg06s','nralg07s','algol60s','nralg08s','nralg09s','JALG01S','ALG00S']){
 const listing=name==='JALG01S'?single('ERCC07.JALG01S'):name==='ALG00S'?input:readFileSync('build/fidelity/'+name+'.txt','latin1');
 let object;
 try{object=compileArchive(Buffer.from(listing,'latin1'),0x810000)}
 catch(e){
  if(!e.log||name==='JALG01S')throw e;
  assert.match(e.log,name==='ALG00S'?/OPOUTS/:/ICL9CEZALGOL/);
  console.log(name,e.log.split('\n').find(l=>l.startsWith('*'))?.replace(/[^ -~]/g,'?'));
  continue;
 }
 assert.equal(name,'JALG01S');
 assert.equal(object.count,5604);
 console.log(name,object.count,object.sizes.join(','),object.links.map(l=>l.name).filter(Boolean).join(' '));
}
