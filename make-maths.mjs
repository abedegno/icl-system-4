import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

// Later ERCC07 port. Select the common routines and the IBM hex branches.
// Line numbers refer to the pinned original, including its comments.
export function mathsSource() {
  const bytes = readFileSync('archive/late-emas/portenv03_maths.txt');
  assert.equal(createHash('sha256').update(bytes).digest('hex'),
    'd81121f0cbc1a96ad267b9c6123a7f323a2035e3b1eeee77eda02595bbb754c5');
  const lines = bytes.toString('latin1').split('\n');
  const ranges = [[19,25],[46,167],[185,201],[203,237],[274,282],
    [284,285],[287,298],[321,328],[330,401]];
  const body = ranges.flatMap(([first,last])=>lines.slice(first-1,last))
    .map(line=>line.trim().toUpperCase().replace(/(^|;)\s*!.*/, '')
      .replace(/\{.*?\}/g,'').replace(/ %ALIAS "[^"]+"/,''))
    .filter(Boolean);
  // Release 9 requires literal initialisers for scalar constants.
  const value = name => body.find(x=>x.startsWith("%CONSTLONGREAL "+name+"=")).split("=")[1];
  const half = value("SQRTHALF"), max = "R'7FFFFFFFFFFFFFFF'";
  for (const [i,line] of body.entries()) {
    body[i] = line.replace("7.2370055773322608@ 75","R'7FFFFFFFFFFFFFFF'").replace("=-DEFALLT","=-"+half).replace("=SQRTHALF","="+half)
      .replace("=-GREATEST","=-"+max).replace("=1/GREATEST","=R'0210000000000000'");
  }
  return ['%ROUTINE MLIBERR(%INTEGER N)','PRINTSTRING("MATH ERROR")',
    'WRITE(N,1)','NEWLINE','%STOP','%END', ...body,
    '%RESULT=RESULT','%END','%ENDOFFILE',''].join('\n');
}
