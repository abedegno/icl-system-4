// Run applications on the two-terminal disc, then feed the observed master
// bitmaps to the separate 201-page P2 guest. No reconstructed page order.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {DiscMachine} from './archive/toal78/disc.mjs';
import {command} from './archive/newcli/test-disc.mjs';
import {MPS} from './archive/mps74/machine.mjs';

const html=readFileSync('docs/wide.html','utf8');
const pack=gunzipSync(Buffer.from(html.match(/atob\('([A-Za-z0-9+/=]+)'\)/)[1],'base64'));
const machine=new DiscMachine(pack,{libraries:true,wide:true,resident:true});
const users=[await machine.login('GUEST1'),await machine.login('GUEST2')];
const master=i=>Buffer.from(machine.disc.slice(0xa000+i*4096,0xb000+i*4096));
const traces=[[],[]];
for(const [request,result] of [['#LISTSFI',/LASTBASE/],['IMP(HELLO,TEST)',/Compiled TEST/],
                               ['R(TEST)',/ 55/],['#LISTSFI',/LASTBASE/]]){
  for(const [i,user] of users.entries()){
    const before=master(i).readUInt32BE(64);
    command(user,request,result);
    const page=master(i),at=page.readUInt32BE(68);
    assert.equal(page.readUInt32BE(64),before+1,request);
    const seen=[];
    for(let n=0;n<4096;n++)if(page[at+(n>>3)]&(128>>(n&7)))seen.push(n);
    traces[i].push(seen);
    console.log('GUEST'+(i+1),request,seen.length,'ordinary pages');
  }
}
// A command can touch more than 128 distinct pages. It would be wrong to
// treat its unordered bitmap as simultaneous residence or infer fault order.
const m=new MPS([{},{}]);
for(const pressure of [1,2,3]){
  m.pressure(pressure);
  for(const [i,history] of traces.entries()){
    const all=new Set(history.flat());
    const wanted=[...all].filter(n=>pressure===1 || (pressure===2 &&
      (history[3].includes(n) || history.slice(0,3).every(set=>set.includes(n)))));
    const result=m.workingSet(master(i));
    assert.deepEqual(result,new Set(wanted));
    console.log('Level',pressure,'GUEST'+(i+1),result.size,'of',all.size,'pages selected');
  }
}
