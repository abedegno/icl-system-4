// Local experiment only. No selector, SVC or mailbox is attributed to ERCC.
// P1 copies a private IMP array through the saved register bank. Only P3
// issues SDV/TDV. The device sees physical memory, never a guest file.
import {assemble} from '../../docs/usercode.js';
import {supervisor} from '../../docs/paged-imp.js';
import {volume} from '../../docs/terminal-volume.js';
import {queue,queueBase,records} from '../../docs/runq.js';
import assert from 'node:assert/strict';

const selector=304, at=0x4000, {k}=supervisor;
export function install(site){
 const cpu=site.cpu;
 const m=cpu.memory;
 const prior=new DataView(m.buffer).getUint32(k('TERMSVC'));
 assert.equal(prior>>>16,0x47fb);
 const next=0x2802+(prior&4095);
 assert.ok(next>=0x3300 && next<0x3400);
 site.stationGate=` CLI 1038,117
 BNE NOLINK
 CLI 1037,0
 BNE FAIL
 CLI 1051,2
 BE COLLECT
 CLI 1051,1
 BNE FAIL
 L 3,1052
 C 3,LINKMIN
 BL FAIL
 C 3,LINKMAX
 BH FAIL
 LR 11,10
 LM 2,10,0(3)
 SVC 250
 LR 10,11
 B LINKRET
COLLECT SVC 249
LINKRET LR 4,2
 BC 15,${site.serviceImage.symbols.get('REPLY')-site.serviceImage.symbols.get('REL')}(10)
LINKMIN DC X'00900000'
LINKMAX DC X'0090FFDC'
NOLINK EQU *`;
 // The existing base in R12 points two bytes beyond SWITCH3. Keep
 // assembler word alignment identical to physical scratch transfers.
 const src=` ORG 2
HERE EQU *
 USING HERE,12
 ORG ${at-k('HERE')+2}
PORT LA 15,249
 CR 13,15
 BE CHECK
 LA 15,250
 CR 13,15
 BNE ${next-0x2802}(11)
CHECK CLI ${k('ACTIVE')-k('HERE')}(12),1
 BNE ERROR
 C 14,OWNER
 BNE ERROR
 LA 15,249
 CR 13,15
 BE POLL
 SSP 98(9),DATA
 SDV ${selector},0
 BNE ERROR
 B BUSY
POLL TDV ${selector},0
 BE DONE
 BC 2,BUSY
ERROR LSP 98(1),BAD
 B RESUME
BUSY LSP 98(1),ZERO
 B RESUME
DONE LSP 98(1),REPLY
RESUME PC 3582(11),6
 DS 2C
ZERO DC F'0'
BAD DC F'255'
OWNER DS F
REPLY DS F
DATA DS 9F`;
 const gate=assemble(src);
 const addr=name=>k('HERE')+gate.symbols.get(name)-2;
 const bytes=gate.bytes.slice(at-k('HERE')+2);
 assert.ok(queueBase+queue.bytes.length<=at && at+bytes.length<=records);
 assert.ok(!m.subarray(at,at+bytes.length).some(Boolean));
 m.set(bytes,at);
 m.set(assemble(` B ${at-k('HERE')}(12)`).bytes,k('TERMSVC'));
 const start=cpu.startDevice,test=cpu.testDevice;
 for(const label of ['DATA','OWNER','REPLY'])assert.equal(addr(label)%4,0);
 const line={started:0,completed:0,busy:0};
 cpu.startDevice=n=>{
   if(n!==selector)return start(n);
   if(cpu.state!==3||line.packet)return 2;
   const address=addr('DATA'),length=m[address+1];
   if(!length||length>32)return 3;
   const data=new Uint8Array(length+2);
   if(cpu.store.transfer({selector,address,data,direction:'out'}).error)return 3;
   line.started++;
   line.packet=data;
   return 0;
 };
 cpu.testDevice=n=>{
   if(n!==selector)return test?.(n)??3;
   if(cpu.state!==3||!line.packet)return 3;
   if(!line.reply){line.busy++;return 2;}
   const data=Uint8Array.of(0,0,0,line.reply);
   if(cpu.store.transfer({selector,address:addr('REPLY'),data,direction:'in'}).error)return 3;
   line.completed++;
   line.reply=line.packet=undefined;
   return 0;
 };
 line.bind=d=>new DataView(m.buffer).setUint32(addr('OWNER'),d.process.record);
 return line;
}

// Enter the command once. Let both logins run on the ordinary guest queue
// while a transfer is in progress. Only the device can complete a request.
export async function run(site,d,line,send,client){
 assert.equal(site.sessions.get('ECSC04'),d);
 line.bind(d);
 d.put(volume.symbols.LINE,new TextEncoder().encode('PPLINK\n'));
 site.resumeTerminal(d.process);
 let count=0;
 while(d.process.status==='ready'){
   if(!site.runSlice())throw Error('Station stalled');
   if(line.packet && !line.reply){
     if(++count>29)throw Error('Unexpected extra frame');
     const result=send(line.packet);
     if(count===1){
       const listing=client.enter('LIST(DEMULT)');
       assert.match(listing.message,/A\(5\)<-A0/);
       assert.equal(listing.prompt.trim(),'COMMAND:');
     }
     line.reply=await result;
   }
 }
 assert.equal(d.process.status,'input',d.process.error);
 const r=d.response();
 assert.equal(r.message,'COMPLETE\n');
 assert.equal(count,29);
 assert.equal(line.started,count);
 assert.equal(line.completed,count);
 assert.ok(line.busy>0);
 assert.ok(!line.packet);
}
