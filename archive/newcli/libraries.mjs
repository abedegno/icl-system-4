// Build only the late BCIS variant. All command and loader decisions run in IMP.
import {readFileSync} from 'node:fs';
const body=readFileSync(new URL('libraries.imp',import.meta.url),'ascii');
export const verbs=['USERLIB','APPENDLI','REMOVELI','INSERTFI','REMOVEFI'];
function edit(deck,from,to,replacement=''){
  const start=deck.indexOf(from);
  const end=deck.indexOf(to,start+from.length);
  if(start<0 || end<0)throw Error('Missing source boundary '+from);
  return deck.slice(0,start)+replacement+deck.slice(end);
}
export function libraryFiles(s){
  // Omit unused stock BCI exports from this one-segment build.
  for(const [first,next] of [['FILES','! DIRECTOR RETURNS'],['RUN','%EXTERNALROUTINE LOADOBJ'],
    ['EDIT','%EXTERNALROUTINE NEW'],['RENAME','%EXTERNALROUTINE PUTINDEX']])
    s=edit(s,'%EXTERNALROUTINE '+first+'\n',next);
  // Read the actual object again. UNPACK leaves its exported names in
  // the same buffer used by automatic insertion after compilation.
  s=edit(s,' %IF K=16 %START\n  P=INTEGER(1068)',' N=INTEGER(LIB+8)',` %IF K=16 %START
  BYTEINTEGER(1024)=5
  FETCH(79)
  BYTEINTEGER(1024)=2
  %RETURN %UNLESS INTEGER(STATUS)=3
  INTEGER(STATUS)=0
  INDEX475(1,KEY)
  PUTINDEX %IF INTEGER(STATUS)=0
  %RETURN
 %FINISH
`);
  return s.replace('FAIL("Bad")','FAIL("Not a library")')
    .replace('  STRING(P)=KEY\n  INTEGER(LIB+8)=N+1',`  RESTORE
  INTEGER(PARM+16)=(33<<16)+2
  SERVICE(169)
  %IF INTEGER(PARM)#0 %THEN FAIL("Cannot read library") %AND %RETURN
  I=BYTEINTEGER(PARM+9)
  RESTORE
  SERVICE(170)
  %IF I#76 %OR INTEGER((33<<16)+4)#X'4C483735' %THEN %C
   FAIL("Not a library") %AND %RETURN
  STRING(P)=KEY
  INTEGER(LIB+8)=N+1`);
}
export function libraryLoader(s){
  const entries=verbs.map(n=>' I=ENTER(3,"'+n+'",V,GP,VECTOR475("'+n+'",12))').join('\n');
  return s.replace('%EXTERNALROUTINE NEW475(',body+'%EXTERNALROUTINE NEW475(')
    .replace(' I=ENTER(3,"RUN",',entries+'\n I=ENTER(3,"RUN",')
    .replace('  FILEOP(170,0,STRING(H+12))',`  NEXTIMAGE=INTEGER(H+28) %IF INTEGER(H+28)>=180<<16
  FILEOP(170,0,STRING(H+12))`)
    // Printed p.58 limits depth, not the total number of visits.
    // Repeated links are legal. Don't treat a loop as a clean miss.
    .replace('%OWNINTEGER NEXTIMAGE','%OWNINTEGER NEXTIMAGE,TOODEEP')
    .replace(' %RESULT="" %IF DEPTH>=16 %OR LIB=""',` %RESULT="" %IF LIB=""
 %IF DEPTH>=16 %THEN TOODEEP=1 %AND %RESULT=""`)
    .replace(/ ! Bound repeated walks[^]*? B=INTEGER\(H\+28\)/,' B=INTEGER(H+28)')
    .replace(' INTEGER(H+8)=1\n I=0',' I=0')
    .replace(' INTEGER(H+8)=0\n %RESULT=KEY',' %RESULT=KEY')
    .replace('  %EXIT %IF KEY#""','  %EXIT %IF KEY#"" %OR TOODEEP#0')
    .replace('KEY=LOOK(STRING(LIB+32+16*I),S,0)',`KEY=LOOK(STRING(LIB+32+16*I),S,1)
    %RESULT=-1 %IF TOODEEP#0`)
    .replace('  KEY=LOOK("BASELIB",S,0) %IF KEY=""',`  %RESULT=-1 %IF TOODEEP#0
  KEY=LOOK("BASELIB",S,0) %IF KEY=""
  %RESULT=-1 %IF TOODEEP#0`)
    .replace(' U=0\n L=TOP',' U=0\n TOODEEP=0\n L=TOP')
    .replace('BAD: UNLOAD(Q)','BAD: F=2 %IF TOODEEP#0\n UNLOAD(Q)')
    .replace('%EXTERNALSTRINGFN MSG475(%INTEGER F)',`%EXTERNALSTRINGFN MSG475(%INTEGER F)
 %RESULT="Too many library index searches" %IF F=2`);
}
