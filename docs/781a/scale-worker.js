import {Scale,execute,name} from './scale.js';
let m,ids,mode=[],answers=[];
function sample(phase,lines,done=false){
 const states=ids.map(i=>m.get(m.proc(i)));
 const frames=Array.from({length:201},(_,i)=>{
  const a=m.get(43012+i*4);
  return a===0?'free':a>=63300&&a<=63324?'locked':'used';
 });
 postMessage({phase,frames,states,lines,done,mode,answers,locked:m.get(63340),used:m.get(41000),
  peak:m.peak,turns:m.turns,chains:m.drums.decisions});
}
let phase;
function batch(label,lines){
 phase=label;
 m.send(lines);
 const replies=m.replies();
 const output=ids.map((i,j)=>{
  if(lines[j]==null)return '';
  const result=replies[j],exit=m.get(m.proc(i)+96);
  const echo=mode[j]==='password'?'':lines[j];
  mode[j]=exit===2?'object':!m.port(i)?'off':result==='PASSWORD:'?'password':result==='>'?'edit':'ready';
  return ' '+echo+'\n'+(result||(mode[j]==='object'?'Compilation ended':'Session ended'));
 });
 sample(label,output);
}
onmessage=({data})=>{
 try{
  if(data.count){
   phase='Starting stations';
   m=new Scale(data.count);
   ids=m.tasks.map((_,i)=>i+1);
   mode=ids.map(()=>'name');
   const audit=m.audit.bind(m);
   m.audit=()=>{audit();if(m.dispatches.length%50===0)sample(phase)};
   m.open(ids);
   sample('Ready',m.replies(),true);return;
  }
  if(data.login){
   batch('System names',ids.map(name));batch('Passwords',ids.map(()=>'DEMO'));
  }else if(data.demo){
   for(const text of ['IMP','%BEGIN','WRITE(@,1)','%ENDOFPROGRAM','.']){
    batch(text==='.'?'Compiling':'Entering source',ids.map(i=>text.replace('@',i)));
    if(text!=='.'&&!mode.every(x=>x==='edit'))throw Error('Source entry failed. Check open connections.');
   }
  }else batch('Station '+(data.id+1),ids.map((_,j)=>j===data.id?data.text:null));
  const pending=ids.filter(i=>mode[i-1]==='object'&&answers[i-1]==null);
  if(pending.length){
   sample('Running objects on a second 4/75');
   const objects=pending.map(i=>m.tasks[i-1].finish(m.meters[i-1].instructions));
   const output=execute(objects,true);
   pending.forEach((i,k)=>{answers[i-1]=output[k]});
   if(data.demo&&!ids.every(i=>Number(answers[i-1])===i))throw Error('Unexpected program result');
   sample(data.demo?'Verified '+ids.length+' results':'Execution complete',ids.map(i=>pending.includes(i)?'\n'+answers[i-1]:''),true);
  }else sample('Waiting for input',null,true);
 }catch(e){postMessage({error:e.message})}
};
