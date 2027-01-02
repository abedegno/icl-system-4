import {Boot55} from './boot55.js';
import {format} from './cold.js';
import {replacement} from './boot55-pack.js';
import {checkpoint,recover} from './recovery.js';
import {Lines} from './boot55-lines.js';
import {start,finish,replay} from './boot55-backup.js';
let live,series=[];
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
  phase,lines,done,mode,frames,states,waiting,ready,turns,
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
  const echo=text==null?'':' '+(mode[i]==='password'?'':text)+'\n';
  mode[i]=state>2?'off':state===0?'name':state===1?'password':reply.endsWith('COMMAND:')?'ready':
   reply.endsWith('>')?'edit':m.get(65632+128*i)===1?'input':'off';
  live.outstanding.delete(i);
  return echo+reply;
 });
 sample(idle?'Ready':steps.toLocaleString()+' instructions',lines);
}
let automatic=false;
async function batch(lines){
 lines.forEach((s,i)=>live.receive(i,s));
 await live.run();
}
onmessage=async({data})=>{
 try{
  if(data.weekly||data.daily||data.night||data.id!=null){
   if(data.night)live.night=true;
   else if(data.weekly||data.daily)live.mount=()=>start(m,!!data.weekly);
   else live.receive(data.id,data.text);
   if(live.running)return;
   await live.run();
   if(!m.drives){
    sample('Ready',null,true);
    return;
   }
   try{
    series=finish(m);
    sample('Read back and verified · '+series.length+' tape pairs',null,true);
   }catch(error){
    sample(error.message,null,true);
   }
   return;
  }
  if(data.dump){
   tape=checkpoint(m);
   sample('Tape written in this tab',null,true);
   return;
  }
  if(data.restore){
   series=[];
   const response=await fetch(new URL('./recovery.tap',import.meta.url));
   if(!response.ok)throw Error('Recovery reel '+response.status);
   media=recover(new Uint8Array(await response.arrayBuffer()),tape).media;
   ready=false;
  }
  if(data.spare&&ready){media=replacement(media);ready=false}
  if(data.count||data.reboot||data.restore||data.spare||data.replay){
   if(!media||data.replay){
    const response=await fetch(new URL('./boot55.bin',import.meta.url));
    if(!response.ok)throw Error('System disc '+response.status);
    media=format(new Uint8Array(await response.arrayBuffer()));
   }
   const weeklyRequired=m?.weeklyRequired;
   m=new Boot55(media);
   m.weeklyRequired=weeklyRequired;
   const prompts=m.output;
   if(data.replay){
    replay(m,series);
    ready=false;
   }
   m.series=series;
   live=new Lines(m,update);
   mode=ids.map(()=>'name');
   sample(data.replay?'Protected files recovered':'IPL complete',prompts.map(t=>!data.count?'\n— IPL —\n'+t:t),true);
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
  sample('Ready',null,true);
 }catch(error){postMessage({error:error.message})}
};
