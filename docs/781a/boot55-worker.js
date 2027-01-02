import {Boot55} from './boot55.js';
import {format} from './cold.js';
import {replacement} from './boot55-pack.js';
import {checkpoint,recover} from './recovery.js';
import {Lines} from './boot55-lines.js';
import {start,finish,replay,mountArchive} from './boot55-backup.js';
import {openPack} from './boot55-media.js';
let pack,saving=false,live,series=[],shelf=new Map(),archiveDone;
let compiler=false,runtime=false,halted=false;
setInterval(()=>{
 if(!live||live.running||automatic||saving||halted)return;
 try{
  m.waitUntil(m.drums.now+1e9);
  postMessage({clock:m.get(2016)});
 }catch(error){halted=true;postMessage({error:error.message})}
},1000);
async function commit(phase,lines=null){
 saving=true;
 try{
  const {rdu,files}=media;
  await pack.save({media:{rdu,files},series,shelf,tape,ready,compiler,runtime,weeklyRequired:!!m.weeklyRequired});
  sample(phase,lines,true);
 }finally{saving=false}
}
let m,media,mode,tape,ready=false;
const ids=Array.from({length:55},(_,i)=>i);
function sample(phase,lines,done=false){
 const states=Array.from({length:59},(_,i)=>m.get(65536+128*i));
 const frames=Array.from({length:201},(_,i)=>{
  const a=m.get(43012+i*4);
  return a===0?'free':a===55024||a>=63300&&a<=63324?'locked':'used';
 });
 let turns=0;
 for(let i=0;i<59;i++)turns+=m.get(65536+128*i+84);
 const waiting=[...live.outstanding.keys(),...live.pending.keys()];
 postMessage({
  request:m.get(55060),owner:m.get(55064)-127,pairs:shelf.size,compiler,runtime,
  revision:pack.revision,phase,lines,done,mode,frames,states,waiting,ready,turns,
  live:live.running&&!automatic,tape:!!tape,passes:series.length,
  weeklyRequired:!!m.weeklyRequired,mounted:!!(live.mount||m.drives),
  fast:m.drums.decisions,locked:m.get(63340),used:m.get(41000),
  peak:m.peak,chains:m.shared
 });
}
function update(steps,idle){
 const lines=ids.map(i=>{
  const text=live.outstanding.get(i);
  const b=m.port(i),state=m.get(b+20);
  if(text==null&&!(idle&&m.output[i]))return '';
  if(!idle&&(state!==2||m.get(b)||m.get(65632+128*i)!==1||!m.output[i]))return '';
  const reply=m.output[i];
  m.output[i]='';
  if(i===0&&text?.toUpperCase()==='SYSGEN')ready=reply==='PACK READY\nCOMMAND:';
  if(i===0&&text==='REBUILD'){compiler=reply.includes('COMPILER READY');runtime=false}
  if(i===0&&text==='RUNTIME')runtime=compiler&&reply.includes('TOOLS READY');
  const echo=text==null?'':' '+(mode[i]==='password'?'':text)+'\n';
  mode[i]=state>2?'off':state===0?'name':state===1?'password':reply.endsWith('COMMAND:')?'ready':
   reply.endsWith('>')?'edit':m.get(65632+128*i)===1?'input':'off';
  live.outstanding.delete(i);
  return echo+reply;
 });
 sample(idle?'Saving media…':steps.toLocaleString()+' instructions',lines);
}
let automatic=false;
async function batch(lines){
 lines.forEach((s,i)=>live.receive(i,s));
 await live.run();
}
onmessage=async({data})=>{
 try{
  if(saving)throw Error('Disc commit in progress');
  if(data.count){
   pack=await openPack();
   const saved=await pack.load();
   if(saved&&!data.blank){
    ({media,series,shelf,tape,ready,compiler,runtime}=saved);
    data.weeklyRequired=saved.weeklyRequired;
   }
  }
  if(data.order){
   const answer=m.operator(data.order);
   sample(answer,null,true);
   return;
  }
  if(data.migrate||data.mountA||data.mountB||data.weekly||data.daily||data.night||data.id!=null){
   if(data.night)live.night=true;
   else if(data.migrate||data.mountA||data.mountB){
    live.mount=()=>{archiveDone=mountArchive(m,shelf,data.migrate?null:data.mountA?0:1)};
   }
   else if(data.weekly||data.daily)live.mount=()=>start(m,!!data.weekly);
   else live.receive(data.id,data.text);
   if(live.running)return;
   await live.run();
   if(!m.drives){
    await commit('Ready');
    return;
   }
   if(archiveDone){
    const message=archiveDone();
    archiveDone=null;
    await commit(message);
    return;
   }
   let phase;
   try{
    series=finish(m);
    phase='Read back and verified · '+series.length+' tape pairs';
   }catch(error){phase=error.message}
   await commit(phase);
   return;
  }
  if(data.dump){
   tape=checkpoint(m);
   await commit('Tape saved');
   return;
  }
  if(data.restore){
   series=[];compiler=runtime=false;
   const response=await fetch(new URL('./recovery.tap',import.meta.url));
   if(!response.ok)throw Error('Recovery reel '+response.status);
   media=recover(new Uint8Array(await response.arrayBuffer()),tape).media;
   ready=false;
  }
  if(data.spare&&ready){media=replacement(media,runtime);ready=false}
  if(data.count||data.reboot||data.restore||data.spare||data.replay){
   if(!media||data.replay){
    const response=await fetch(new URL('./boot55.bin',import.meta.url));
    if(!response.ok)throw Error('System disc '+response.status);
    media=format(new Uint8Array(await response.arrayBuffer()));
   }
   const weeklyRequired=data.weeklyRequired??m?.weeklyRequired;
   m=new Boot55(media);
   m.weeklyRequired=weeklyRequired;
   const prompts=m.output;
   if(data.replay){
    replay(m,series);compiler=runtime=false;
    ready=false;
   }
   m.series=series;
   live=new Lines(m,update);
   mode=ids.map(()=>'name');
   const announce=data.count&&pack.revision&&!data.blank?sample:commit;
   await announce(data.replay?'Protected files recovered':'IPL complete',prompts.map(t=>!data.count?'\n— IPL —\n'+t:t),true);
   return;
  }
  automatic=true;
  if(data.login){
   await batch(ids.map(i=>'USER'+String(i+1).padStart(2,'0')));
   await batch(ids.map(()=>'DEMO'));
  }else if(data.demo){
   for(const text of ['EDIT(S)','%BEGIN','WRITE(@,1)','%ENDOFPROGRAM','.','IMP(S,O)','RUN(O)']){
    await batch(ids.map(i=>text.replace('@',i+1)));
    const expected=['.','IMP(S,O)','RUN(O)'].includes(text)?'ready':'edit';
    if(mode.some(x=>x!==expected))throw Error('Unexpected response to '+text);
   }
  }
  automatic=false;
  await commit('Ready');
 }catch(error){halted=true;postMessage({error:error.message})}
};
