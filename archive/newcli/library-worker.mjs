// One 4/75 per page. Host events supply input records, never a choice of job.
import {DiscMachine} from 'disc';
import {volume} from 'terminal-volume.js';
import {timePage,frameMap} from 'core.js';
import {size} from 'index78.mjs';

const accounts=['GUEST1','GUEST2'], users=[];
const encode=new TextEncoder();
let machine,view,pumping=false,observed;
function reply(i,r) {
  const u=users[i];
  u.busy=false;
  if(!r.waiting) {
    machine.close(accounts[i]);
    users[i]=null;
  }
  postMessage({i,message:r.message,prompt:r.prompt,waiting:r.waiting});
  if(users.length===2 && !users.some(Boolean)) {
    const image=machine.image();
    postMessage({image},[image.buffer]);
  }
}

async function boot(pack) {
  if(pack.length!==size) throw Error('Unexpected disc length');
  machine=new DiscMachine(pack,{libraries:true});
  view=new DataView(machine.cpu.memory.buffer);
  for(const [i,id] of accounts.entries()) {
    const {director,first}=await machine.login(id);
    users.push({d:director,job:director.process,busy:false,first});
  }
  users.forEach((u,i)=>reply(i,u.first));
  postMessage({ready:true});
}

// Observe only. Sample the active PTE and both private frame records.
// We never translate a guest address by faulting in a page for the monitor.
let reportedDirector=false;
function traceDirector(i) {
  if(reportedDirector || !users.every(u=>u?.busy))return;
  const read=at=>view.getUint32(at);
  const mp=read(timePage(0x20)),cp=read(timePage(0x34)),dp=read(timePage(0x24));
  if(!(mp>>>31) || !(cp>>>31) || !(dp>>>31))return;
  const master=(mp&4095)<<12, code=cp&4095, data=dp&4095;
  const generation=machine.systemPageReads;
  const record=f=>frameMap+32*(f-9);
  if(read(record(code))!==0x4100 || read(record(code)+4)!==0x34000)return;
  users[i].directorSample={master,code,data,generation};
  if(!users.every(u=>{
    const sample=u.directorSample;
    return sample?.generation===generation && sample.code===code &&
      read(sample.master+44)===read(u.job.record+4) &&
      read(record(sample.data))===u.job.record && read(record(sample.data)+4)===0x24000;
  }))return;
  reportedDirector=true;
  postMessage({director:{code:code<<12,masters:users.map(u=>u.directorSample.master),data:users.map(u=>u.directorSample.data<<12)}});
}
function trace(i,pc) {
  if(machine.residentExtensions && pc>=0x34000 && pc<0x35000)traceDirector(i);
  const segment=pc>>>16;
  if(observed || segment<222 || segment>228) return;
  const gla=machine.cpu.regs[13]>>>0;
  if((gla>>>16)<132 || (gla>>>16)>=144) return;
  const pte=view.getUint32(timePage(pc>>>12));
  if(!(pte>>>31)) return;
  const code=(pte&4095)<<12;
  // Match both the backing page and the frame, which can be recycled.
  const reader=machine.reader(users[i].job);
  const offset=machine.residentExtensions ? 0x34000+4096*reader+512+4*segment :
    0x31000+3856+32*reader+4*(segment-222);
  const extent=view.getUint32(offset);
  if(!extent) return;
  const block=extent+(pc&0xf000);
  users[i].sample={code,gla,block,offset,extent,page:pc&0xfff000};
  if(!users.every(u=>u?.busy && u.sample?.code===code && u.sample.block===block &&
    view.getUint32(u.sample.offset)===u.sample.extent)) return;
  const frames=users.map(u=>machine.frames.findIndex(f=>
    f?.job.id===u.job.id && f.page===(u.sample.gla>>>12)));
  if(frames.some(n=>n<0) || frames[0]===frames[1]) return;
  const data=frames.map(n=>view.getUint32(frameMap+32*n+8));
  observed=true;
  postMessage({sharing:{code,data,pages:users.map(u=>u.sample.page)}});
}

function queue(lines) {
  for(const [i,line] of lines.entries()) {
    if(line===null) continue;
    const u=users[i];
    if(!u || u.busy || !u.d.awaitingLine || !/^[\t -~]{0,767}$/.test(line))
      throw Error('Terminal cannot accept this record');
  }
  for(const [i,line] of lines.entries()) {
    if(line===null) continue;
    const u=users[i];
    u.sample=null;
    u.busy=true;
    u.d.put(volume.symbols.LINE,encode.encode(line+'\n'));
    u.job.trace=pc=>trace(i,pc);
    machine.resumeTerminal(u.job);
  }
  if(users.every(u=>u?.busy)) {
    observed=false;
    reportedDirector=false;
    for(const u of users)u.directorSample=null;
    for(const u of users) u.sample=null;
  }
  if(!pumping) pump();
}
function pump() {
  try {
    pumping=true;
    const until=performance.now()+15;
    do {
      if(!machine.runSlice()) throw Error('Supervisor stopped');
      for(const [i,u] of users.entries()) {
        if(!u?.busy || u.job.status==='ready') continue;
        if(u.job.status!=='input') throw Error(u.job.error || 'Terminal stopped');
        if(u.d.get(volume.symbols.RESPONSE+3,1)[0]===16) {
          const chunk=u.d.response().message;
          postMessage({terminal:i,chunk});
          machine.resumeTerminal(u.job);
          continue;
        }
        u.job.trace=undefined;
        reply(i,u.d.response());
      }
      if(!users.some(u=>u?.busy)) { pumping=false; return; }
    } while(performance.now()<until);
    setTimeout(pump,0);
  } catch(e) { postMessage({error:e.message}); }
}
self.onmessage=async ({data})=>{
  try {
    if(data.pack) await boot(data.pack);
    else queue(data.lines);
  } catch(e) { postMessage({error:e.message}); }
};
