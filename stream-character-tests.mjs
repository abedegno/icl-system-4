import assert from 'node:assert/strict';
import {test} from 'node:test';
import {runCharacterStreams} from './docs/emas-stream.js';

function probe(body, input = '') {
  const source = `%BEGIN
%EXTERNALROUTINESPEC DEFINE(%STRING(63) S)
%INTEGER I
DEFINE("STREAM01,INPUT")
DEFINE("STREAM02,OUTPUT")
SELECT INPUT(1)
SELECT OUTPUT(2)
${body}
%ENDOFPROGRAM
`;
  const r = runCharacterStreams(Buffer.from(source), Buffer.from(input));
  return [Buffer.from(r.output).toString(),Buffer.from(r.terminal).toString()];
}

test('IMP 9/18 READCH and NEXTCH preserve marked characters and padding', () => {
  const r = probe(`PRINT CH(NEXT CH)
READ CH(I)
PRINT CH(I)
READ CH(I)
PRINT CH(I)
READ CH(I)
PRINT CH(I)`, '\0 \n');
  assert.equal(r[0],'\0\0 \n');
});

test('Reselection loses a partial input line, CLOSE STREAM rewinds the file', () => {
  const r = probe(`PRINT SYMBOL(NEXT SYMBOL)
READ SYMBOL(I)
PRINT SYMBOL(I)
SELECT INPUT(0)
SELECT INPUT(1)
READ SYMBOL(I)
PRINT SYMBOL(I)
SELECT INPUT(0)
CLOSE STREAM(1)
SELECT INPUT(1)
READ SYMBOL(I)
PRINT SYMBOL(I)`, 'ABC\nXYZ\n');
  assert.equal(r[0],'AAXA');
  assert.throws(() => probe('CLOSE STREAM(1)'),/selected stream/);
  assert.throws(() => probe('CLOSE STREAM(2)'),/selected stream/);
  assert.throws(() => probe('READ SYMBOL(I)'),/9 INPUT ENDED/);
});

test('Both margins apply and SELECT OUTPUT flushes a partial line', () => {
  const r = probe(`SET MARGINS(1,2,4)
SET MARGINS(2,3,4)
READ SYMBOL(I)
PRINT SYMBOL(I)
READ SYMBOL(I)
PRINT SYMBOL(I)
READ SYMBOL(I)
PRINT SYMBOL(I)
READ SYMBOL(I)
PRINT SYMBOL(I)
SELECT OUTPUT(0)
PRINT SYMBOL('T')
SELECT OUTPUT(2)
PRINT SYMBOL('Z')`,'ABCDE\n');
  assert.deepEqual(r,['  BC\n  D\nZ','T\n']);
});

test('Closing and reselecting an output stream replaces the previous contents', () => {
  const r = probe(`WRITE(123,1)
SELECT OUTPUT(0)
CLOSE STREAM(2)
SELECT OUTPUT(2)
WRITE(45,1)`);
  assert.equal(r[0],' 45');
});
