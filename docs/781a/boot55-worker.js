import {Boot55} from './boot55.js';
import {format} from './cold.js';

import {replacement} from './boot55-pack.js';
import {checkpoint,recover} from './recovery.js';
let m,media,mode,tape,ready=false;
const ids=Array.from({length:55},(_,i)=>i);
function sample(phase,lines,done=false){
 const states=Array.from({length:56},(_,i)=>m.get(65536+128*i));
 const frames=Array.from({length:201},(_,i)=>{
  const a=m.get(43012+i*4);
  return a===0?'free':a>=63300&&a<=63324?'locked':'used';
 });
 let turns=0;
 for(let i=0;i<56;i++)turns+=m.get(65536+128*i+84);
 postMessage({phase,ready,tape:!!tape,fast:m.drums.decisions,frames,states,lines,done,mode,locked:m.get(63340),used:m.get(41000),
  peak:m.peak,turns,chains:m.shared});
}
function submit(phase,lines){
 m.input(lines);
 for(const steps of m.slices(250000))sample(phase+' · '+steps.toLocaleString()+' instructions');
 sample(phase,ids.map(i=>{
  if(i===0&&lines[0]?.toUpperCase()==='SYSGEN')ready=m.output[0]==='PACK READY\nCOMMAND:';
  if(lines[i]==null)return '';
  const echo=mode[i]==='password'?'':lines[i];
  const reply=m.output[i],state=m.get(m.port(i)+20);
  mode[i]=state>2?'off':state===0?'name':state===1?'password':reply.endsWith('COMMAND:')?'ready':
   reply.endsWith('>')?'edit':m.get(65632+128*i)===1?'input':'off';
  return ' '+echo+'\n'+reply;
 }));
}
onmessage=async({data})=>{
 try{
  if(data.night){
   m.operator('NIGHT');
   mode=mode.map((x,i)=>m.get(m.port(i)+20)===0?'name':x);
   sample('Night queue processed',m.output,true);
   return;
  }
  if(data.dump){
   tape=checkpoint(m);
   sample('Tape written in this tab',null,true);
   return;
  }
  if(data.restore){
   const response=await fetch(new URL('./recovery.tap',import.meta.url));
   if(!response.ok)throw Error('Recovery reel '+response.status);
   media=recover(new Uint8Array(await response.arrayBuffer()),tape).media;
   ready=false;
  }
  if(data.spare&&ready){media=replacement(media);ready=false}
  if(data.count||data.reboot||data.restore||data.spare){
   if(!media){
    const response=await fetch(new URL('./boot55.bin',import.meta.url));
    if(!response.ok)throw Error('System disc '+response.status);
    media=format(new Uint8Array(await response.arrayBuffer()));
   }
   m=new Boot55(media);
   mode=ids.map(()=>'name');
   sample('IPL complete',m.output.map(t=>!data.count?'\n— IPL —\n'+t:t),true);
   return;
  }
  if(data.login){
   submit('System names',ids.map(i=>'USER'+String(i+1).padStart(2,'0')));
   submit('Passwords',ids.map(()=>'DEMO'));
  }else if(data.demo){
   for(const text of ['EDIT(S)','%BEGIN','WRITE(@,1)','%ENDOFPROGRAM','.','IMP(S,O)','RUN(O)']){
    submit(text,ids.map(i=>text.replace('@',i+1)));
    const expected=['.','IMP(S,O)','RUN(O)'].includes(text)?'ready':'edit';
    if(mode.some(x=>x!==expected))throw Error('Unexpected response to '+text);
   }
  }else submit('Station '+(data.id+1),ids.map(i=>i===data.id?data.text:null));
  sample('Ready',null,true);
 }catch(error){postMessage({error:error.message})}
};
