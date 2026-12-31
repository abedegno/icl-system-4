// Generate the late reconstruction on a disposable engineering pack.
// Preserve every old kit. IP0 holds the common Director deck.
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {DiscMachine} from './archive/toal78/disc.mjs';
import {sharedDirectorDeck} from './archive/toal78/disc-director.mjs';
import {stage} from './archive/newcli/stage.mjs';
import {command,save} from './archive/newcli/test-disc.mjs';
import {commandFaultSource} from './docs/shared-program.js';
import {assemble} from './docs/usercode.js';
import {q} from './docs/runq.js';
const dir='build/late-sysgen/';
const raw=readFileSync(dir+'rdu2.disc');
const cold=(pack,opt={})=>new DiscMachine(pack,{libraries:true,wide:true,...opt});
const m=cold(raw,{maintenance:true,outputRdu:true});
const service=m.serviceImage;
const origin=7*65536-16384;
const short=s=>s.split('\n').filter(l=>l.trim()&&!l.startsWith('*')).join('\n').replaceAll('ONEPAGESET','ONEPAGE');
const login=assemble(commandFaultSource).symbols.get('LOGIN');
const jump=service.symbols.get('METEREND')-service.symbols.get('SUPERV');
// Check the fixed displacements in page-dir.uc against this queue deck.
for(const [label,offset] of Object.entries({REQUEST:690,STATOFF:642,BUFFER:646,
 READFAIL:282,IOFAIL:288,MAPNEXT:326,TOCORE:166,FROMCORE:552}))
 assert.equal(q(label)-q('COREBASE'),offset,label);
// Cross-check the second page and the absolute P2 branches independently.
const hooks=assemble("HERE EQU *\n"+['mapdir','page-dir','master'].map(name=>
 readFileSync('archive/newcli/'+name+'.uc','ascii')).join('\n').replace('@IOFAIL@',q('IOFAIL')),undefined,8192);
for(const [key,value] of Object.entries({MPPTR:3312,MPLOAD:4096,MPSAVE:4480,MSBASE:4482,MPEVICT:4864}))
 assert.equal(hooks.symbols.get(key),value,key);
assert.equal(q('COREBASE'),14978);
assert.equal(q('IOFAIL'),15266);
const {code:src,templates}=sharedDirectorDeck(service);
const expected=assemble(src).bytes;
assert.ok(expected.length<=2600);
const table=templates.map((row,i)=>' ORG HERE+'+(3840+64*i)+'\n'+row.map(n=>" DC F'"+n+"'").join('\n')).join('\n');
{
 const deck=` PRINT OFF
PORT START
${short(src)}
 ORG HERE+2600
 L 15,${jump+6}(10)
 BCR 15,15
 DS 2C
 DC F'212992'
 BC 15,3974(10)
 BC 15,3056(10)
 ORG HERE+2624
 SDV 296,0
 BC 8,${q('RETRYPG')-q('COREBASE')}(12)
 BC 1,${q('IOFAIL')-q('COREBASE')}(12)
 BC 15,${q('INSTALL')-q('COREBASE')}(12)
 B ${0x3300+login-0x2802}(11)
 DC F'0'
 DC F'0'
 DC F'0'
 DROP 15
${readFileSync('archive/newcli/mapdir.uc','ascii').replace('@IOFAIL@',q('IOFAIL'))}
${readFileSync('archive/newcli/page-dir.uc','ascii')}
${table}
${readFileSync('archive/newcli/master.uc','ascii')}
 ORG HERE+8188
 DC F'0'
 END\n`;
 stage(raw,'IP0',()=>deck);
}
// Read only the gate, pager and initial values. Instructions stay on disc.
// MVC copies towards lower addresses, leaving room for nine CCWs.
stage(raw,'BOOTS',s=>s.replace('ACHAIN(56)','ACHAIN(72)').replace('ACHAIN DS 7D','ACHAIN DS 5D')
 .replace('2000247848010000','2000248848010000')
 .replace("A500900000003000'", "A500900040003000'\n DC X'A5032A28400015D8'\n DC X'A504E00000002000'"));
stage(raw,'SUPERS',s=>s.slice(0,s.indexOf('DSTART0 EQU *'))
 .replace(' L 12,BMEMBASE\n L 8,BSTATOFF\n L 7,44(8,1)'," L 15,BMSAVE\n BCR 15,15\nBMSAVE DC X'00033180'\n DS 2C")
 .replace("ADIRE8 DC F'65536'", "ADIRE8 DC X'00032C00'")
 .replace(' L 2,ADIRE8\n PC 3582(11),6',' L 14,ADIRE8\n B 4(14)')
 .replace(' L 2,ASAVED\n PC 3582(11),6',' L 14,ADIRE8\n B 0(14)')
 .replace(' C 1,0(2)\n BC 7,BOTHE56\n L 4,12(2)\n SR 5,5\n ST 5,0(4)'," L 15,BEVADR\n BALR 13,15\n B BOTHE56\nBEVADR DC X'00032EA0'\n DS 4C")
 .replace(' ST 2,BREQUEST\n SDV 289,0\n BC 7,BREAD60'," L 15,BRADDR\n BCR 15,15\nBRADDR DC X'00032D00'\n DS 2C")
 .replace(' ST 2,BREQUEST\n SDV 290,0\n BC 7,BIOFAIL'," L 15,BWADDR\n BCR 15,15\nBWADDR DC X'00032DC0'\n DS 2C")
 .replace(' L 4,12(2)\n L 5,16(2)\n ST 5,0(4)'," L 15,BMADDR\n BCR 15,15\n DS 2C\nBMADDR DC X'00032E40'")
 .replace('CEXPOSE ST 5,0(4)\n BCR 15,13','CEXPOSE L 15,CENTER\n BCR 15,15')
 .replace('CENDDIR EQU *',"CENTER DC X'00032A80'\nCENDDIR EQU *")+short(commandFaultSource)+'\n END\n');
stage(raw,'RDUJOB',s=>s.replace('copy(q,p+4672,156)','copy(q,p+4672,252)').replace('PRINTSTRING("Output RDU ready")',()=>readFileSync('archive/newcli/extend-rdu.imp','ascii')+'PRINTSTRING("Output RDU ready")'));
const sys=cold(raw,{maintenance:true,outputRdu:true}),u=await sys.login('GUEST1');
command(u,'.CPULIMIT(10,0)');
command(u,'PARM(NODIAG)');
command(u,'IMP(RDUJOB,RDUO)','Compiled RDUO\n');
console.log('Assembler ready');
const r=u.enter('R(RDUO)');
console.log(r.message.slice(-1000));
assert.match(r.message,/Output RDU ready/);
save(sys,u);
const result=Buffer.from(sys.mountOutput());

function same(name,a,b){
 const diff=[];
 for(let i=0;i<a.length;i++)if(a[i]!==b[i])diff.push([i,a[i],b[i]]);
 console.log(name,diff.length,diff.slice(0,6));
 return diff.length===0;
}
const page=result.subarray(origin,origin+4096);
assert.ok(same('Director',expected,page));
for(const [lo,hi] of [[2688,3840],[4096,hooks.bytes.length]])
 assert.ok(same('Supervisor extension '+lo,hooks.bytes.subarray(lo,hi),result.subarray(origin+lo,origin+hi)));
assert.equal(page.readUInt32BE(2608),0x34000);
assert.equal(page.readUInt32BE(2612),0x47fa0f86);
assert.equal(page.readUInt32BE(2616),0x47fa0bf0);
for(const [i,row] of templates.entries())
 assert.deepEqual(row,row.map((_,j)=>page.readInt32BE(3840+i*64+j*4)));
assert.ok(result.subarray(origin+8192,origin+16384).every(x=>x===0));
const t=cold(result,{resident:true});
for(const [at,len] of [[13056,252],[15888,4],[15034,16],[14908,4],[13720,4],[13784,2],[13642,2],[15478,2],[15486,2],[13712,4],[13568,4]])
 assert.ok(same('Supervisor '+at,m.cpu.memory.subarray(at,at+len),t.cpu.memory.subarray(at)));
writeFileSync(dir+'resident.disc',result);
