// Generate the late reconstruction on a disposable engineering pack.
// Preserve every old kit. The four IP slots hold Usercode in this trial.
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {DiscMachine} from './archive/toal78/disc.mjs';
import {directorDeck} from './archive/toal78/disc-director.mjs';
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
const expected=[];
for(let i=0;i<4;i++){
 const src=directorDeck(service,i>>1,i&1,32,true,'',true);
 expected.push(assemble(src).bytes);
 const deck=` PRINT OFF
PORT START
${short(src)}
 ORG HERE+2600
 L 15,${jump+6}(10)
 BCR 15,15
 DS 2C
 DC F'303104'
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
 END\n`;
 stage(raw,'IP'+i,()=>deck);
}
stage(raw,'SUPERS',s=>s.slice(0,s.indexOf('DSTART0 EQU *'))+short(commandFaultSource)+'\n END\n');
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
for(let i=0;i<4;i++){
 const page=result.subarray(origin+i*4096,origin+(i+1)*4096);
 assert.ok(same('Director '+i,expected[i],page));
 assert.equal(page.readUInt32BE(2608),0x4a000);
 assert.equal(page.readUInt32BE(2612),0x47fa0f86);
 assert.equal(page.readUInt32BE(2616),0x47fa0bf0);
}
const t=cold(result,{resident:true});
for(const [at,len] of [[13056,252],[15888,4],[15034,16],[14908,4],[13720,4],[13784,2],[13642,2],[15478,2],[15486,2],[13712,4],[13568,4]])
 assert.ok(same('Supervisor '+at,m.cpu.memory.subarray(at,at+len),t.cpu.memory.subarray(at)));
writeFileSync(dir+'resident.disc',result);
