import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {DiscMachine} from './archive/toal78/disc.mjs';
import {sources} from './archive/pdp16/sources.mjs';
import {descriptor,indexPage} from './archive/toal78/index78.mjs';

const appendix=sources('build/fep78/archweb/ecslib/emas-2900').pdp16pd_appendix;
const dir=process.argv.includes('--regenerate')?'build/toal78/regenerated/':'build/toal78/pdp16/';
const site=new DiscMachine(readFileSync(dir+'installed.disc'),{accounts:['CSDEPT','GUEST2'],libraries:true});
const u=await site.login('GUEST2');
const cli='\r\nCOMMAND:';
function cmd(line,pattern=/^$/,prompt=cli) {
  const r=u.enter(line);
  assert.equal(r.prompt,prompt,line+' '+r.message);
  assert.match(r.message,pattern,line+' '+r.message);
  assert.doesNotMatch(r.message,/Unsatisfied reference|Stream error/);
  return r.message;
}
cmd('APPENDLIB (CSDEPT.PDP16LIB)');
const listing=cmd('ARTHUR(APENDIX2/OBJECT,.TT)',/ARTHUR : VERSION 4.1/);
const reference=appendix.match(/ARTHUR : VERSION 4\.0[\s\S]*?24 STATEMENTS COMPILED/)[0];
const tidy=s=>s.trim().replace(/[ \t]+/g,' ');
assert.equal(tidy(listing),tidy(reference.replace('VERSION 4.0','VERSION 4.1')));
console.log('ARTHUR matched the published listing after version and horizontal spacing normalisation.');
cmd('WOMBLE(OBJECT/WIRE)',/END OF WOMBLE/);
cmd('FLO(WIRE/CHART)');
cmd('PDPDUMP(OBJECT/DUMP)');
for(const [flag,value] of [[false,'A'],[true,'3F']]) {
  cmd('SAM(OBJECT)',/SAM : VERSION 4\.1/,' :');
  cmd('%BREAK 11,2A',/^$/,' :');
  cmd('%GO',/BREAKPOINT LINE 11/,' :');
  if(flag) cmd('%SET FF1',/^$/,' :');
  cmd('%CONTINUE',/WAITING UNTIL INFLAG/,'GPI:');
  cmd('3,',new RegExp('GPI= +'+value+'\\nBREAKPOINT LINE 2A'),' :');
  cmd('%ENDOFSIM',/#CLOSE/);
  console.log('SAM with FF1='+Number(flag)+' returned hexadecimal '+value);
}
cmd('QUIT',/^$/,'');
const wire=u.director.read('WIRE').slice(1);
const chart=u.director.read('CHART').slice(1);
assert.match(chart,/FLO : VERSION 2\.0[\s\S]*?<START>[\s\S]*?1BV1\s+LSI\s+1AV1\s+RSI[\s\S]*END OF FLO/);
assert.match(u.director.read('DUMP'),/DUMP OF ARTHUR OBJECT FILE: OBJECT41525448/);
assert.match(wire,/WOMBLE : VERSION 3\.1/);
function connections(text) {
  const rows=[];
  for(const m of text.matchAll(/^ *(?:\d+ +)?(\d+) +((?:\S+ <=> )+\S+|\*{4}) *$/gm)){
    assert.equal(+m[1],rows.length+1);
    rows.push(m[2]);
  }
  return rows;
}
const expected=connections(appendix);
assert.equal(expected.length,33);
assert.equal(expected[25],'****');
assert.equal(expected[26],'*HI* <=> 1BV1');
expected[18]=expected[18].replace('4CM2 <=> ','');
expected[23]=expected[23].replace('4CL2 <=> 5CL1 <=> ','');
expected.splice(28,0,...['4CE2','4CD2','4CS1','5CE2'].map(pin=>'*LO* <=> '+pin));
assert.deepEqual(connections(wire),expected);
site.close('GUEST2');
const disc=site.image();
for(const id of ['WIRE','CHART','OBJECT','DUMP']) assert.ok(descriptor(indexPage(disc,1),id),id);
assert.equal(descriptor(indexPage(disc,1),'SS#WORK'),0);
writeFileSync(dir+'result.disc',disc);
console.log('Checked 37 numbered WOMBLE rows, FLO chart, object dump and guest index.');
