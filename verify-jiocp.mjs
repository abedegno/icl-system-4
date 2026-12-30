import {tables,body} from './archive/toal78/jiocp-test.mjs';
import {compileArchive,start} from './docs/imp-self.js';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';

// ERCC07.JIOCP01S. See TTY77.md for provenance and machine dependencies.
const archive=readFileSync('archive/toal78/jiocp01s.imp');
assert.equal(createHash('sha256').update(archive).digest('hex'),'6e1959101e6dfb97978500b15e473d2cad23d4d4df5d7d9279cbc75353e445f5');
assert.throws(()=>compileArchive(archive,0x810000),e=>e.log?.includes('CURRSTRM') && e.log.includes('SYNTAX'));
// Run the source's own all-IMP alternatives inside a test block.
// SIM2 is a record fixture. SIGNAL and JTIDY must never be needed.
const src=`%BEGIN
%INTEGER V
%INTEGERFNSPEC IOCP(%INTEGER EP,N)
%ROUTINE SIGNAL(%INTEGER EP,WT,EXTRA,%INTEGERNAME FLAG)
 INTEGER(5300000)=WT
 %STOP
%END
%ROUTINE JTIDY
 %STOP
%END
%ROUTINE SIM2(%INTEGER EP,A,B,%INTEGERNAME F)
 %INTEGER I
 %IF EP=0 %START
  BYTEINTEGER(A)=65
  BYTEINTEGER(A+1)=32
  BYTEINTEGER(A+2)=10
  F=3
  %RETURN
 %FINISH
 %STOP %UNLESS EP=1
 INTEGER(5300004)=B
 %CYCLE I=0,1,B-1
  BYTEINTEGER(5300010+I)=BYTEINTEGER(A+I)
 %REPEAT
 F=0
%END
`+tables+`
 V=IOCP(2,0)
 INTEGER(5300020)=V
 INTEGER(5300024)=IOCP(1,0)
 INTEGER(5300028)=IOCP(1,0)
 V=IOCP(3,65)
 V=IOCP(3,10)
 INTEGER(5300032)=1
`+body;
const o=compileArchive(Buffer.from(src),0x810000);
const {cpu,v}=start(o,7000000);
while(!cpu.done && cpu.steps<100000) cpu.step();
assert.ok(cpu.done);
assert.equal(v.getUint32(5300000),0);
assert.equal(v.getUint32(5300032),1);
assert.deepEqual([20,24,28].map(i=>v.getUint32(5300000+i)),[65,65,10]);
assert.equal(v.getUint32(5300004),3);
assert.deepEqual([...cpu.memory.slice(5300010,5300013)],[10,65,10]);
console.log('JIOCP01S experiment passed. Input A, space, LF and output LF, A, LF.');
