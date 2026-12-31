// Independent IMP 9/18 experiment. No changes to the guest volume.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

import {coverageGaps} from './lput-coverage.mjs';
const html=readFileSync('docs/toal78.html','utf8');
const image=JSON.parse(html.split('id="volume">')[1].split('</script>')[0]);
function unwritten(source,codeLength,tableLength) {
  const bytes=Buffer.from(new Map(image.files).get(source).slice(1),'ascii');
  return coverageGaps(bytes,codeLength,tableLength);
}

const gaps=unwritten('SRC6',29704,688);
const bcisGaps=unwritten('BCIS',6464,776);
assert.deepEqual(bcisGaps,[7193,7194,7195,7205,7206,7207,7252,7253,7254,7255]);
assert.deepEqual(gaps,[30012,30013,30014,30015,30262,30263,30401,30402,30403]);
console.log('LPUT leaves exactly nine unwritten MOD6 and ten unwritten BCIS symbol table bytes.');
export {gaps,bcisGaps};
