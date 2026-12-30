// Independent comparison with the July 1977 LAYOUT in the larger late-A terminal.
import {Terminal} from '../../docs/terminal.js';
import {decks,dir} from './decks.mjs';
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const inputs=decks();
// The older terminal explicitly requires a final $E. JLAYDCLS uses @E.
const input='ARTHMANS';
const term=new Terminal();
await term.line('GUEST1');
await term.line('DEMO');
term.director.saveSource(input,inputs.pdp16pd_arthmans);
assert.equal(await term.line('LAYOUT '+input+'/OUT'),'OUT saved');
const text=term.director.read('OUT');
assert.equal(text[0],'S');
writeFileSync(dir+'/'+input+'.jul',text.slice(1),'latin1');
console.log(input,text.length-1,text.split('\f').length-1);
await term.line('LOGOFF');
