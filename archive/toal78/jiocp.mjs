// Source slices shared by the isolated fixture and the paged guest test.
// Keep the archived IMP and its original machine-specific alternatives intact.
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
const archive=readFileSync('archive/toal78/jiocp01s.imp');
if(createHash('sha256').update(archive).digest('hex')!==
   '6e1959101e6dfb97978500b15e473d2cad23d4d4df5d7d9279cbc75353e445f5')
  throw Error('Check JIOCP01S line numbers against the archived listing');
const lines=archive.toString('ascii').split('\n');
const part=(a,b)=>lines.slice(a-1,b).join('\n')+'\n';
export const tables=part(1,18);
export const body=part(1790,1867).replace('%SYSTEMINTEGERFN','%INTEGERFN')+
  part(1868,1872).replace(/^!/gm,' ')+part(1884,1907)+
  part(1908,1911).replace(/^!/gm,' ')+part(1917,1925)+
  part(1947,2048)+'%ENDOFPROGRAM\n';

// JTIDY closes the Algol J descriptors. Every assignment of the 2900
// OWN RECORD NAME selects one JCNTL element. IMP 9/18 can keep the
// same index and address the array directly. Leave other fields alone.
const control=(part(65,87)+part(102,135)+part(196,209)+part(808,820)+part(1780,1789))
  .replace(/^%OWNRECORDNAME CURRSTRM.*$/m,'%OWNINTEGER JX')
  .replace(/CURRSTRM==JCNTL\((\w+)\)/g,'JX=$1')
  .replaceAll('CURRSTRM','JCNTL(JX)');
export const systemSource=tables+`%SYSTEMROUTINESPEC SIGNAL(%INTEGER E,W,A,%INTEGERNAME F)
%SYSTEMROUTINESPEC SIM2(%INTEGER E,A,B,%INTEGERNAME F)
${control}
`+body.replace('%INTEGERFN IOCP','%SYSTEMINTEGERFN IOCP').replace('%ENDOFPROGRAM','%ENDOFFILE');

// IMPI 8.5 has a System 4 numeric reader inside I8IOCP. Its SYMBOL and
// BACK operate on a second line buffer, also used by the interpreter's
// other entries. In compiled programs leave one byte pending in JIOCP.
const intsys=readFileSync('archive/impi85/impis_intsys.txt');
if(createHash('sha256').update(intsys).digest('hex')!==
   'f7723b2230095cd2734162abca8d7fa857ecefae4fef14e043282bcab0fd3dcd')
  throw Error('Check IMPI 8.5 INTSYS line numbers');
const source=intsys.toString('ascii').split(/\r?\n/);
const i8=(a,b)=>source.slice(a-1,b).join('\n')+'\n';
export const readerSource=`%EXTERNALINTEGERFNSPEC JSTREAM(%INTEGER EP,X)
%EXTERNALROUTINE JREAD(%INTEGER DEST)
`+i8(63,66)+`%INTEGER IP1,HELD
%LONGREAL RP1
HELD=0
VAL=0
->BEGINREAD
%INTEGERFN SYMBOL
 %INTEGER X
 X=JSTREAM(1,0) %IF HELD#0
 HELD=1
 %RESULT=JSTREAM(2,0)
%END
%ROUTINE BACK
 HELD=0
%END
%ROUTINE MONITOR(%INTEGER EP,EXTRA)
 %STOP
%END
`+i8(99,111)+'BEGINREAD:\n'+i8(116,151)+`
 %IF DEST>>24=2 %START
  REAL(DEST&X'FFFFFF')=VAL
  %RETURN
 %FINISH
 %STOP %UNLESS DEST>>24=1
`+i8(155,157)+` INTEGER(DEST&X'FFFFFF')=IP1
%END
`;
